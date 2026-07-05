"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requirementSchema, reorderSchema } from "@/lib/validation/requirements";
import { orgSettingsSchema } from "@/lib/validation/settings";
import type { Json, UserRole } from "@/lib/supabase/types";

export interface ActionResult {
  ok: boolean;
  message?: string;
}

async function adminContext() {
  const { profile } = await requireRole("admin");
  const supabase = await createClient();
  return { profile, supabase };
}

// ------------------------------------------------------------------
// Contacts
// ------------------------------------------------------------------
export async function bulkApproveReferrals(profileIds: string[]): Promise<ActionResult> {
  const ids = z.array(z.string().uuid()).safeParse(profileIds);
  if (!ids.success || ids.data.length === 0) {
    return { ok: false, message: "Select at least one contact" };
  }

  const { supabase } = await adminContext();
  const { error } = await supabase
    .from("profiles")
    .update({ is_approved: true })
    .in("id", ids.data)
    .eq("role", "referral");

  if (error) return { ok: false, message: "Bulk approve failed" };
  revalidatePath("/admin/contacts");
  revalidatePath("/admin/team");
  return { ok: true, message: `Approved ${ids.data.length} partner(s)` };
}

export async function updateContactRole(payload: {
  profileId: string;
  role: UserRole;
}): Promise<ActionResult> {
  const schema = z.object({
    profileId: z.string().uuid(),
    role: z.enum(["admin", "agent", "client", "referral"]),
  });
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return { ok: false, message: "Invalid request" };

  const { supabase } = await adminContext();
  const { error } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role })
    .eq("id", parsed.data.profileId);

  if (error) return { ok: false, message: "Could not update role" };
  revalidatePath("/admin/contacts");
  revalidatePath("/admin/team");
  return { ok: true, message: "Role updated" };
}

// ------------------------------------------------------------------
// Documents (org-wide review queue)
// ------------------------------------------------------------------
export async function adminReviewDocument(payload: {
  documentId: string;
  reviewStatus: "approved" | "flagged" | "pending";
}): Promise<ActionResult> {
  const schema = z.object({
    documentId: z.string().uuid(),
    reviewStatus: z.enum(["approved", "flagged", "pending"]),
  });
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return { ok: false, message: "Invalid request" };

  const { supabase } = await adminContext();
  const { error } = await supabase
    .from("documents")
    .update({ review_status: parsed.data.reviewStatus })
    .eq("id", parsed.data.documentId);

  if (error) return { ok: false, message: "Review update failed" };
  revalidatePath("/admin/documents");
  return { ok: true, message: `Document ${parsed.data.reviewStatus}` };
}

// ------------------------------------------------------------------
// Emails — retry failed (completeness-related via engine)
// ------------------------------------------------------------------
export async function retryEmailNotification(emailId: string): Promise<ActionResult> {
  const parsed = z.string().uuid().safeParse(emailId);
  if (!parsed.success) return { ok: false, message: "Invalid request" };

  const { supabase } = await adminContext();
  const { data: row } = await supabase
    .from("email_notifications")
    .select("*")
    .eq("id", parsed.data)
    .single();

  if (!row) return { ok: false, message: "Email not found" };
  if (row.status !== "failed" && row.status !== "bounced") {
    return { ok: false, message: "Only failed or bounced emails can be retried" };
  }
  if (!row.case_id) {
    return { ok: false, message: "No case linked — retry manually from the provider" };
  }

  const res = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/check-application`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ case_id: row.case_id, trigger: "manual" }),
    },
  ).catch(() => null);

  if (!res?.ok) {
    return { ok: false, message: "Retry failed — engine unreachable" };
  }

  revalidatePath("/admin/emails");
  return { ok: true, message: "Retry triggered — check the outbox for new rows" };
}

// ------------------------------------------------------------------
// Automations — retry failed events
// ------------------------------------------------------------------
export async function retryAutomationEvent(eventId: string): Promise<ActionResult> {
  const parsed = z.string().uuid().safeParse(eventId);
  if (!parsed.success) return { ok: false, message: "Invalid request" };

  const { supabase } = await adminContext();
  const { data: event } = await supabase
    .from("automation_events")
    .select("*")
    .eq("id", parsed.data)
    .single();

  if (!event) return { ok: false, message: "Event not found" };
  if (event.status !== "failed") {
    return { ok: false, message: "Only failed events can be retried" };
  }

  const payload = event.payload as Record<string, unknown>;
  const caseId = typeof payload["case_id"] === "string" ? payload["case_id"] : null;

  if (event.event_type === "application.check_completeness" && caseId) {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/check-application`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ case_id: caseId, trigger: "manual" }),
      },
    ).catch(() => null);

    if (!res?.ok) {
      return { ok: false, message: "Engine unreachable" };
    }

    await supabase
      .from("automation_events")
      .update({ status: "sent", last_error: null })
      .eq("id", event.id);
  } else if (event.event_type === "document.extract") {
    const documentId =
      typeof payload["document_id"] === "string" ? payload["document_id"] : null;
    if (!documentId) return { ok: false, message: "Missing document_id in payload" };

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/extract-document`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ document_id: documentId }),
      },
    ).catch(() => null);

    if (!res?.ok) {
      return { ok: false, message: "Extract function unreachable" };
    }

    await supabase
      .from("automation_events")
      .update({ status: "sent", last_error: null })
      .eq("id", event.id);
  } else {
    await supabase
      .from("automation_events")
      .update({ status: "pending", attempts: 0, last_error: null })
      .eq("id", event.id);
  }

  revalidatePath("/admin/automations");
  return { ok: true, message: "Event re-queued" };
}

// ------------------------------------------------------------------
// Requirements CRUD + reorder
// ------------------------------------------------------------------
export async function createRequirement(input: {
  appliesToRole: "client" | "agent" | "referral";
  fieldKey: string;
  fieldLabel: string;
  fieldType: "form_field" | "document" | "signature";
  isRequired: boolean;
}): Promise<ActionResult> {
  const parsed = requirementSchema.safeParse({
    appliesToRole: input.appliesToRole,
    fieldKey: input.fieldKey,
    fieldLabel: input.fieldLabel,
    fieldType: input.fieldType,
    isRequired: input.isRequired,
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const { profile, supabase } = await adminContext();

  const { data: maxRow } = await supabase
    .from("application_requirements")
    .select("sort_order")
    .eq("organization_id", profile.organization_id)
    .eq("applies_to_role", parsed.data.appliesToRole)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("application_requirements").insert({
    organization_id: profile.organization_id,
    applies_to_role: parsed.data.appliesToRole,
    field_key: parsed.data.fieldKey,
    field_label: parsed.data.fieldLabel,
    field_type: parsed.data.fieldType,
    is_required: parsed.data.isRequired,
    sort_order: (maxRow?.sort_order ?? 0) + 1,
  });

  if (error?.code === "23505") {
    return { ok: false, message: "That field key already exists for this role" };
  }
  if (error) return { ok: false, message: "Could not create requirement" };

  revalidatePath("/admin/requirements");
  return { ok: true, message: "Requirement added" };
}

export async function deleteRequirement(id: string): Promise<ActionResult> {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return { ok: false, message: "Invalid request" };

  const { supabase } = await adminContext();
  const { error } = await supabase.from("application_requirements").delete().eq("id", parsed.data);
  if (error) return { ok: false, message: "Could not delete" };

  revalidatePath("/admin/requirements");
  return { ok: true, message: "Requirement removed" };
}

export async function reorderRequirements(ids: string[]): Promise<ActionResult> {
  const parsed = reorderSchema.safeParse({ ids });
  if (!parsed.success) return { ok: false, message: "Invalid order" };

  const { supabase } = await adminContext();
  for (let i = 0; i < parsed.data.ids.length; i++) {
    await supabase
      .from("application_requirements")
      .update({ sort_order: i + 1 })
      .eq("id", parsed.data.ids[i]!);
  }

  revalidatePath("/admin/requirements");
  return { ok: true, message: "Order saved" };
}

// ------------------------------------------------------------------
// Team — invite agent, approve partner
// ------------------------------------------------------------------
const inviteSchema = z.object({
  email: z.string().email(),
  fullName: z.string().trim().min(2).max(120),
  role: z.enum(["agent", "admin"]),
});

export async function inviteTeamMember(payload: {
  email: string;
  fullName: string;
  role: "agent" | "admin";
}): Promise<ActionResult> {
  const parsed = inviteSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const { profile } = await adminContext();
  const admin = createAdminClient();

  const { data: created, error } = await admin.auth.admin.inviteUserByEmail(parsed.data.email, {
    data: { full_name: parsed.data.fullName, role: parsed.data.role },
    redirectTo: `${process.env.APP_URL ?? "http://localhost:3000"}/auth/callback`,
  });

  if (error) return { ok: false, message: error.message };

  if (created.user) {
    await admin.from("profiles").upsert({
      id: created.user.id,
      organization_id: profile.organization_id,
      role: parsed.data.role,
      full_name: parsed.data.fullName,
      is_approved: true,
    });
  }

  revalidatePath("/admin/team");
  return { ok: true, message: `Invite sent to ${parsed.data.email}` };
}

export async function approvePartner(profileId: string): Promise<ActionResult> {
  return bulkApproveReferrals([profileId]);
}

// ------------------------------------------------------------------
// Settings — org branding + chatbot + email sender + stage labels
// ------------------------------------------------------------------
export async function saveOrgSettings(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = orgSettingsSchema.safeParse({
    primaryColor: formData.get("primaryColor"),
    accentColor: formData.get("accentColor"),
    chatbotSystemPrompt: formData.get("chatbotSystemPrompt"),
    emailSenderName: formData.get("emailSenderName"),
    emailSenderEmail: formData.get("emailSenderEmail"),
    caseRefPrefix: formData.get("caseRefPrefix"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const { profile, supabase } = await adminContext();
  const { data: org } = await supabase
    .from("organizations")
    .select("settings")
    .eq("id", profile.organization_id)
    .single();

  const current =
    typeof org?.settings === "object" && org.settings !== null && !Array.isArray(org.settings)
      ? (org.settings as Record<string, Json>)
      : {};

  const nextSettings: Record<string, Json> = {
    ...current,
    case_ref_prefix: parsed.data.caseRefPrefix,
    branding: {
      primary_color: parsed.data.primaryColor,
      accent_color: parsed.data.accentColor,
      tone: "professional-warm",
    },
    email_sender: {
      name: parsed.data.emailSenderName,
      email: parsed.data.emailSenderEmail,
    },
    chatbot_system_prompt: parsed.data.chatbotSystemPrompt,
  };

  const { error } = await supabase
    .from("organizations")
    .update({ settings: nextSettings })
    .eq("id", profile.organization_id);

  if (error) return { ok: false, message: "Could not save settings" };
  revalidatePath("/admin/settings");
  return { ok: true, message: "Settings saved" };
}
