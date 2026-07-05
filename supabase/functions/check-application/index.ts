// check-application — the completeness engine.
//
// Called with { case_id, trigger } (from Make.com consuming
// automation_events, the escalation cron, or a manual re-check
// from the CRM).
//
// 1. Loads the org's requirements for the submitter role.
// 2. Evaluates cases.metadata (form fields + signatures) and
//    documents (doc_type present AND review_status != 'flagged').
// 3. Snapshots the result into application_checks.
// 4. Incomplete → dedupes (24h per recipient+template), emails
//    client/agent/referral with role-specific templates + magic
//    links, sets status=incomplete, writes metadata.completeness.
// 5. Complete → advances to in_review, sends confirmations, fires
//    an application.completed automation event.

import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { z } from "npm:zod@3.24.1";
import { sendEmail } from "../_shared/email.ts";
import {
  completeConfirmation,
  incompleteAgent,
  incompleteClient,
  incompleteReferral,
  type EmailMessage,
  type MissingItem,
} from "../_shared/templates.ts";

const payloadSchema = z.object({
  case_id: z.string().uuid(),
  trigger: z.enum(["submission", "update", "manual", "cron"]).default("update"),
});

const APP_URL = Deno.env.get("APP_URL") ?? "http://localhost:3000";

type Db = SupabaseClient;

interface CaseRow {
  id: string;
  organization_id: string;
  case_ref: string;
  status: string;
  metadata: Record<string, unknown>;
  customer_id: string | null;
  assigned_agent_id: string | null;
  referral_source_id: string | null;
}

interface Recipient {
  profileId: string;
  role: "client" | "agent" | "referral";
  email: string;
  fullName: string;
  emailsEnabled: boolean;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("method not allowed", { status: 405 });
  }

  const parsed = payloadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "invalid payload" }, { status: 400 });
  }
  const { case_id, trigger } = parsed.data;

  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: caseRow, error: caseError } = await db
    .from("cases")
    .select(
      "id, organization_id, case_ref, status, metadata, customer_id, assigned_agent_id, referral_source_id",
    )
    .eq("id", case_id)
    .single<CaseRow>();

  if (caseError || !caseRow) {
    return Response.json({ error: "case not found" }, { status: 404 });
  }

  // Terminal cases are never re-checked.
  if (["won", "lost"].includes(caseRow.status)) {
    return Response.json({ skipped: true, reason: "terminal status" });
  }

  const missing = await evaluateCompleteness(db, caseRow);

  await db.from("application_checks").insert({
    case_id: caseRow.id,
    organization_id: caseRow.organization_id,
    is_complete: missing.length === 0,
    missing_items: missing,
    triggered_by: trigger,
  });

  if (missing.length > 0) {
    await onIncomplete(db, caseRow, missing);
  } else {
    await onComplete(db, caseRow);
  }

  return Response.json({ ok: true, is_complete: missing.length === 0, missing_count: missing.length });
});

// ------------------------------------------------------------------
// Evaluation
// ------------------------------------------------------------------
async function evaluateCompleteness(db: Db, caseRow: CaseRow): Promise<MissingItem[]> {
  // v1: applications are submitted by clients, so client requirements
  // define completeness. (agent/referral requirement sets exist in the
  // config for other workflows.)
  const { data: requirements } = await db
    .from("application_requirements")
    .select("field_key, field_label, field_type, is_required, sort_order")
    .eq("organization_id", caseRow.organization_id)
    .eq("applies_to_role", "client")
    .eq("is_required", true)
    .order("sort_order");

  const { data: documents } = await db
    .from("documents")
    .select("doc_type, review_status")
    .eq("case_id", caseRow.id);

  const metadata = caseRow.metadata ?? {};
  const missing: MissingItem[] = [];

  for (const req of requirements ?? []) {
    let satisfied: boolean;
    if (req.field_type === "document") {
      satisfied = (documents ?? []).some(
        (d) => d.doc_type === req.field_key && d.review_status !== "flagged",
      );
    } else {
      // form_field and signature both live in metadata
      const value = (metadata as Record<string, unknown>)[req.field_key];
      satisfied = value !== undefined && value !== null && value !== "" && value !== false;
    }
    if (!satisfied) {
      missing.push({
        field_key: req.field_key,
        field_label: req.field_label,
        field_type: req.field_type,
      });
    }
  }
  return missing;
}

// ------------------------------------------------------------------
// Recipients: client + assigned agent + referral source
// ------------------------------------------------------------------
async function resolveRecipients(db: Db, caseRow: CaseRow): Promise<Recipient[]> {
  const wanted: Array<{ id: string | null; role: Recipient["role"] }> = [
    { id: caseRow.customer_id, role: "client" },
    { id: caseRow.assigned_agent_id, role: "agent" },
    { id: caseRow.referral_source_id, role: "referral" },
  ];

  const recipients: Recipient[] = [];
  for (const w of wanted) {
    if (!w.id) continue;

    const { data: profile } = await db
      .from("profiles")
      .select("id, full_name, notification_prefs")
      .eq("id", w.id)
      .single();
    if (!profile) continue;

    // Email lives in auth.users — service role can look it up.
    const { data: authUser } = await db.auth.admin.getUserById(w.id);
    const email = authUser?.user?.email;
    if (!email) continue;

    const prefs = (profile.notification_prefs ?? {}) as Record<string, unknown>;
    recipients.push({
      profileId: profile.id,
      role: w.role,
      email,
      fullName: (profile.full_name as string) ?? "there",
      emailsEnabled: prefs.email !== false,
    });
  }
  return recipients;
}

async function recentlyEmailed(
  db: Db,
  caseId: string,
  profileId: string,
  templateKey: string,
): Promise<boolean> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  // Failed sends don't count toward the anti-nag window — otherwise a
  // provider outage would lock retries out for 24h.
  const { data } = await db
    .from("email_notifications")
    .select("id")
    .eq("case_id", caseId)
    .eq("recipient_profile_id", profileId)
    .eq("template_key", templateKey)
    .neq("status", "failed")
    .gte("created_at", since)
    .limit(1);
  return (data ?? []).length > 0;
}

// Magic link that drops the recipient onto their surface. For clients
// it deep-links into the form with missing fields highlighted.
async function magicLink(db: Db, email: string, redirectPath: string): Promise<string> {
  const { data, error } = await db.auth.admin.generateLink({
    type: "magiclink",
    email,
    options: { redirectTo: `${APP_URL}${redirectPath}` },
  });
  if (error || !data?.properties?.action_link) {
    // Fall back to a plain URL — recipient signs in normally.
    return `${APP_URL}${redirectPath}`;
  }
  return data.properties.action_link;
}

async function logAndSend(
  db: Db,
  caseRow: CaseRow,
  recipient: Recipient,
  templateKey: string,
  message: EmailMessage,
): Promise<void> {
  const result = await sendEmail({ to: recipient.email, ...message });

  await db.from("email_notifications").insert({
    organization_id: caseRow.organization_id,
    case_id: caseRow.id,
    recipient_profile_id: recipient.profileId,
    recipient_email: recipient.email,
    template_key: templateKey,
    subject: message.subject,
    status: result.ok ? "sent" : "failed",
    provider_message_id: result.providerMessageId ?? null,
    error_detail: result.error ?? null,
    sent_at: result.ok ? new Date().toISOString() : null,
  });
}

// ------------------------------------------------------------------
// Incomplete path
// ------------------------------------------------------------------
async function onIncomplete(db: Db, caseRow: CaseRow, missing: MissingItem[]): Promise<void> {
  // Admin exception on file: the case is allowed to proceed despite
  // missing items. Record the check + snapshot, but no emails and no
  // demotion — the override was audit-logged when it was granted.
  if (caseRow.metadata?.completeness_exception) {
    await db
      .from("cases")
      .update({
        metadata: {
          ...caseRow.metadata,
          completeness: {
            checked_at: new Date().toISOString(),
            missing_items: missing,
          },
        },
      })
      .eq("id", caseRow.id);
    return;
  }

  const recipients = await resolveRecipients(db, caseRow);
  const caseIdLast4 = caseRow.case_ref.slice(-4);
  const missingParam = missing.map((m) => m.field_key).join(",");
  const clientFirstName =
    recipients.find((r) => r.role === "client")?.fullName.split(" ")[0] ?? "your client";
  const notifiedAt = new Date().toLocaleString("en-US", { timeZone: "America/New_York" });

  for (const r of recipients) {
    const templateKey = `incomplete_${r.role}`;
    if (!r.emailsEnabled) continue;
    if (await recentlyEmailed(db, caseRow.id, r.profileId, templateKey)) continue;

    let message: EmailMessage;
    if (r.role === "client") {
      const link = await magicLink(
        db,
        r.email,
        `/portal/application?missing=${encodeURIComponent(missingParam)}`,
      );
      message = incompleteClient({
        firstName: r.fullName.split(" ")[0] ?? "there",
        caseIdLast4,
        missing,
        link,
      });
    } else if (r.role === "agent") {
      // Agents sign in normally — direct link, no magic link needed.
      message = incompleteAgent({
        caseRef: caseRow.case_ref,
        clientName: clientFirstName,
        missing,
        notifiedAt,
        link: `${APP_URL}/agent/cases/${caseRow.id}`,
      });
    } else {
      const link = await magicLink(db, r.email, "/referrals");
      // Counts only — never item details — for referral partners.
      message = incompleteReferral({
        clientFirstName,
        missingCount: missing.length,
        link,
      });
    }

    await logAndSend(db, caseRow, r, templateKey, message);
  }

  // Move into the Incomplete pipeline stage (never demote a case the
  // team has already pushed past review).
  const newStatus = ["new", "incomplete", "in_review", "stale"].includes(caseRow.status)
    ? "incomplete"
    : caseRow.status;

  await db
    .from("cases")
    .update({
      status: newStatus,
      metadata: {
        ...caseRow.metadata,
        completeness: {
          checked_at: new Date().toISOString(),
          missing_items: missing,
        },
      },
    })
    .eq("id", caseRow.id);
}

// ------------------------------------------------------------------
// Complete path
// ------------------------------------------------------------------
async function onComplete(db: Db, caseRow: CaseRow): Promise<void> {
  const advance = ["new", "incomplete", "stale"].includes(caseRow.status);

  await db
    .from("cases")
    .update({
      status: advance ? "in_review" : caseRow.status,
      metadata: {
        ...caseRow.metadata,
        completeness: {
          checked_at: new Date().toISOString(),
          missing_items: [],
        },
      },
    })
    .eq("id", caseRow.id);

  // Confirmation goes to client + referral only when the case just
  // cleared (avoid re-sending on every later touch).
  if (advance) {
    const recipients = await resolveRecipients(db, caseRow);
    const caseIdLast4 = caseRow.case_ref.slice(-4);

    for (const r of recipients) {
      if (r.role === "agent") continue;
      if (!r.emailsEnabled) continue;
      if (await recentlyEmailed(db, caseRow.id, r.profileId, "complete_confirmation")) continue;

      const path = r.role === "client" ? "/portal" : "/referrals";
      const link = await magicLink(db, r.email, path);
      const message = completeConfirmation({
        firstName: r.fullName.split(" ")[0] ?? "there",
        caseIdLast4,
        link,
      });
      await logAndSend(db, caseRow, r, "complete_confirmation", message);
    }

    // Webhook-first: let Make.com react (CRM tasks, celebrations, etc.)
    await db.from("automation_events").insert({
      organization_id: caseRow.organization_id,
      event_type: "application.completed",
      payload: { case_id: caseRow.id, case_ref: caseRow.case_ref },
      status: "pending",
    });
  }
}
