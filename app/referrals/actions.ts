"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { referralSettingsSchema, submitReferralSchema } from "@/lib/validation/referral";
import type { Json } from "@/lib/supabase/types";

export interface ReferralActionState {
  ok: boolean;
  message?: string;
  caseRef?: string;
}

const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

async function resolveClientUserId(
  admin: ReturnType<typeof createAdminClient>,
  organizationId: string,
  email: string,
  fullName: string,
): Promise<{ userId: string; invited: boolean } | { error: string }> {
  const { data: existingId, error: lookupError } = await admin.rpc("fn_user_id_by_email", {
    p_email: email,
  });

  if (lookupError) {
    return { error: "Could not look up the client email" };
  }

  if (existingId) {
    return { userId: existingId as string, invited: false };
  }

  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName, role: "client" },
    redirectTo: `${APP_URL}/auth/callback?next=/portal/application`,
  });

  if (inviteError || !invited.user) {
    return { error: inviteError?.message ?? "Could not send the client invitation" };
  }

  await admin.from("profiles").upsert({
    id: invited.user.id,
    organization_id: organizationId,
    role: "client",
    full_name: fullName,
    is_approved: true,
  });

  return { userId: invited.user.id, invited: true };
}

export async function submitReferral(
  _prev: ReferralActionState,
  formData: FormData,
): Promise<ReferralActionState> {
  const parsed = submitReferralSchema.safeParse({
    clientName: formData.get("clientName"),
    clientEmail: formData.get("clientEmail"),
    clientPhone: formData.get("clientPhone"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const { profile } = await requireRole("referral");
  if (!profile.is_approved) {
    return { ok: false, message: "Your partner account is still pending approval" };
  }

  const admin = createAdminClient();

  const client = await resolveClientUserId(
    admin,
    profile.organization_id,
    parsed.data.clientEmail,
    parsed.data.clientName,
  );
  if ("error" in client) {
    return { ok: false, message: client.error };
  }

  const metadata: Record<string, Json> = {
    applicant_full_name: parsed.data.clientName,
  };
  if (parsed.data.notes) metadata["referral_partner_notes"] = parsed.data.notes;

  const { data: caseRow, error: caseError } = await admin
    .from("cases")
    .insert({
      organization_id: profile.organization_id,
      customer_id: client.userId,
      referral_source_id: profile.id,
      status: "new",
      metadata,
    })
    .select("id, case_ref")
    .single();

  if (caseError || !caseRow) {
    return { ok: false, message: "Could not create the referral case" };
  }

  if (parsed.data.clientPhone) {
    await admin
      .from("profiles")
      .update({ phone: parsed.data.clientPhone })
      .eq("id", client.userId);
  }

  await admin.from("automation_events").insert({
    organization_id: profile.organization_id,
    event_type: "referral.submitted",
    payload: {
      case_id: caseRow.id,
      case_ref: caseRow.case_ref,
      referral_profile_id: profile.id,
      client_user_id: client.userId,
      client_invited: client.invited,
    },
    status: "pending",
  });

  revalidatePath("/referrals");
  revalidatePath("/referrals/list");

  return {
    ok: true,
    caseRef: caseRow.case_ref,
    message: client.invited
      ? `${parsed.data.clientName} was invited by email — they'll land in the application when they accept.`
      : `${parsed.data.clientName} already has an account — their new case is ready in the portal.`,
  };
}

export async function updateReferralSettings(
  _prev: ReferralActionState,
  formData: FormData,
): Promise<ReferralActionState> {
  const parsed = referralSettingsSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    emailNotifications: formData.get("emailNotifications") === "on",
    payoutContactPhone: formData.get("payoutContactPhone"),
    payoutMethod: formData.get("payoutMethod"),
    payoutNotes: formData.get("payoutNotes"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const { userId } = await requireRole("referral");
  const supabase = await createClient();

  const notification_prefs = {
    email: parsed.data.emailNotifications,
    payout_contact_phone: parsed.data.payoutContactPhone || null,
    payout_method: parsed.data.payoutMethod || null,
    payout_notes: parsed.data.payoutNotes || null,
  };

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
      notification_prefs,
    })
    .eq("id", userId);

  if (error) return { ok: false, message: "Could not save settings" };
  revalidatePath("/referrals", "layout");
  return { ok: true, message: "Settings saved" };
}
