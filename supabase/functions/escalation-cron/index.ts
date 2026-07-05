// escalation-cron — daily incomplete-application cadence.
//
// T+48h  → reminder #2 (re-run check-application) + follow-up tag
// T+5d   → urgent priority + call-required tag + internal note
// T+14d  → move to stale + soft referral partner email
//
// Schedule via Make.com (daily) or: curl POST /functions/v1/escalation-cron

import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { z } from "npm:zod@3.24.1";
import { sendEmail } from "../_shared/email.ts";
import { referralStaleNotice } from "../_shared/templates.ts";

const payloadSchema = z.object({
  organization_id: z.string().uuid().optional(),
  dry_run: z.boolean().optional().default(false),
});

const H48 = 48 * 60 * 60 * 1000;
const D5 = 5 * 24 * 60 * 60 * 1000;
const D14 = 14 * 24 * 60 * 60 * 1000;
const APP_URL = Deno.env.get("APP_URL") ?? "http://localhost:3000";

type Db = SupabaseClient;

interface EscalationState {
  reminder_2_at?: string;
  call_flagged_at?: string;
  stale_at?: string;
}

interface CaseRow {
  id: string;
  organization_id: string;
  case_ref: string;
  status: string;
  priority: string;
  metadata: Record<string, unknown>;
  tags: string[];
  customer_id: string | null;
  assigned_agent_id: string | null;
  referral_source_id: string | null;
  updated_at: string;
}

interface RunStats {
  scanned: number;
  reminder_48h: number;
  call_flagged: number;
  moved_stale: number;
  skipped: number;
  errors: string[];
}

function escalationState(metadata: Record<string, unknown>): EscalationState {
  const raw = metadata["escalation"];
  if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
    return raw as EscalationState;
  }
  return {};
}

function mergeTag(tags: string[], tag: string): string[] {
  const normalized = tag.toLowerCase();
  return tags.some((t) => t.toLowerCase() === normalized) ? tags : [...tags, normalized];
}

async function escalationAnchor(db: Db, caseRow: CaseRow): Promise<number> {
  const { data: firstEmail } = await db
    .from("email_notifications")
    .select("created_at")
    .eq("case_id", caseRow.id)
    .eq("template_key", "incomplete_client")
    .neq("status", "failed")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (firstEmail?.created_at) {
    return new Date(firstEmail.created_at).getTime();
  }

  const completeness = caseRow.metadata["completeness"];
  if (typeof completeness === "object" && completeness !== null && !Array.isArray(completeness)) {
    const checkedAt = (completeness as Record<string, unknown>)["checked_at"];
    if (typeof checkedAt === "string") return new Date(checkedAt).getTime();
  }

  return new Date(caseRow.updated_at).getTime();
}

async function invokeCheckApplication(caseId: string): Promise<boolean> {
  const res = await fetch(
    `${Deno.env.get("SUPABASE_URL")}/functions/v1/check-application`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ case_id: caseId, trigger: "cron" }),
    },
  ).catch(() => null);
  return Boolean(res?.ok);
}

async function sendReferralStaleEmail(
  db: Db,
  caseRow: CaseRow,
  clientFirstName: string,
): Promise<void> {
  if (!caseRow.referral_source_id) return;

  const { data: profile } = await db
    .from("profiles")
    .select("id, full_name, notification_prefs")
    .eq("id", caseRow.referral_source_id)
    .single();
  if (!profile) return;

  const prefs = (profile.notification_prefs ?? {}) as Record<string, unknown>;
  if (prefs.email === false) return;

  const { data: authUser } = await db.auth.admin.getUserById(caseRow.referral_source_id);
  const email = authUser?.user?.email;
  if (!email) return;

  const { data: linkData } = await db.auth.admin.generateLink({
    type: "magiclink",
    email,
    options: { redirectTo: `${APP_URL}/referrals` },
  });
  const link = linkData?.properties?.action_link ?? `${APP_URL}/referrals`;

  const message = referralStaleNotice({ clientFirstName, link });
  const result = await sendEmail({ to: email, ...message });

  await db.from("email_notifications").insert({
    organization_id: caseRow.organization_id,
    case_id: caseRow.id,
    recipient_profile_id: profile.id,
    recipient_email: email,
    template_key: "referral_stale",
    subject: message.subject,
    status: result.ok ? "sent" : "failed",
    provider_message_id: result.providerMessageId ?? null,
    error_detail: result.error ?? null,
    sent_at: result.ok ? new Date().toISOString() : null,
  });
}

async function clientFirstName(db: Db, customerId: string | null): Promise<string> {
  if (!customerId) return "your client";
  const { data } = await db.from("profiles").select("full_name").eq("id", customerId).maybeSingle();
  return data?.full_name?.split(" ")[0] ?? "your client";
}

async function processCase(
  db: Db,
  caseRow: CaseRow,
  dryRun: boolean,
  stats: RunStats,
): Promise<void> {
  if (caseRow.metadata?.completeness_exception) {
    stats.skipped++;
    return;
  }

  if (!["incomplete", "new"].includes(caseRow.status)) {
    stats.skipped++;
    return;
  }

  const anchor = await escalationAnchor(db, caseRow);
  const ageMs = Date.now() - anchor;
  const esc = escalationState(caseRow.metadata);
  const now = new Date().toISOString();
  let metadata = { ...caseRow.metadata };
  let tags = [...(caseRow.tags ?? [])];
  let status = caseRow.status;
  let priority = caseRow.priority;
  let changed = false;

  // T+48h — reminder #2 via completeness engine
  if (ageMs >= H48 && !esc.reminder_2_at) {
    if (dryRun) {
      stats.reminder_48h++;
    } else {
      tags = mergeTag(tags, "follow-up");
      esc.reminder_2_at = now;

      const ok = await invokeCheckApplication(caseRow.id);
      if (!ok) {
        stats.errors.push(`${caseRow.case_ref}: check-application unreachable`);
      }

      await db.from("automation_events").insert({
        organization_id: caseRow.organization_id,
        event_type: "escalation.reminder_48h",
        payload: { case_id: caseRow.id, case_ref: caseRow.case_ref },
        status: "pending",
      });

      changed = true;
      stats.reminder_48h++;
    }
  }

  // T+5d — call task + red flag
  if (ageMs >= D5 && !esc.call_flagged_at) {
    if (dryRun) {
      stats.call_flagged++;
    } else {
      priority = "urgent";
      tags = mergeTag(tags, "call-required");
      esc.call_flagged_at = now;

      await db.from("case_notes").insert({
        case_id: caseRow.id,
        author_id: null,
        body: "System escalation (T+5d): no response after repeated reminders — call the client today.",
        visibility: "internal",
      });

      await db.from("automation_events").insert({
        organization_id: caseRow.organization_id,
        event_type: "escalation.call_required",
        payload: { case_id: caseRow.id, case_ref: caseRow.case_ref },
        status: "pending",
      });

      changed = true;
      stats.call_flagged++;
    }
  }

  // T+14d — move to stale + soft referral note
  if (ageMs >= D14 && !esc.stale_at) {
    if (dryRun) {
      stats.moved_stale++;
    } else {
      status = "stale";
      tags = mergeTag(tags, "stale-auto");
      esc.stale_at = now;

      const firstName = await clientFirstName(db, caseRow.customer_id);
      await sendReferralStaleEmail(db, caseRow, firstName);

      await db.from("case_notes").insert({
        case_id: caseRow.id,
        author_id: null,
        body: "System escalation (T+14d): no client response — case moved to Stale. Referral partner notified (counts only).",
        visibility: "internal",
      });

      await db.from("audit_log").insert({
        organization_id: caseRow.organization_id,
        actor_id: null,
        action: "case.escalation_stale",
        entity_type: "case",
        entity_id: caseRow.id,
        diff: { from: caseRow.status, to: "stale", anchor_ms: ageMs },
      });

      await db.from("automation_events").insert({
        organization_id: caseRow.organization_id,
        event_type: "escalation.moved_stale",
        payload: { case_id: caseRow.id, case_ref: caseRow.case_ref },
        status: "pending",
      });

      changed = true;
      stats.moved_stale++;
    }
  }

  if (changed && !dryRun) {
    metadata = { ...metadata, escalation: esc };
    await db
      .from("cases")
      .update({ status, priority, tags, metadata })
      .eq("id", caseRow.id);
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("method not allowed", { status: 405 });
  }

  const parsed = payloadSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return Response.json({ error: "invalid payload" }, { status: 400 });
  }

  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  let query = db
    .from("cases")
    .select(
      "id, organization_id, case_ref, status, priority, metadata, tags, customer_id, assigned_agent_id, referral_source_id, updated_at",
    )
    .in("status", ["incomplete", "new"]);

  if (parsed.data.organization_id) {
    query = query.eq("organization_id", parsed.data.organization_id);
  }

  const { data: cases, error } = await query;
  if (error) {
    return Response.json({ error: "could not load cases" }, { status: 500 });
  }

  const stats: RunStats = {
    scanned: 0,
    reminder_48h: 0,
    call_flagged: 0,
    moved_stale: 0,
    skipped: 0,
    errors: [],
  };

  for (const row of (cases ?? []) as CaseRow[]) {
    stats.scanned++;
    try {
      await processCase(db, row, parsed.data.dry_run, stats);
    } catch (err) {
      stats.errors.push(
        `${row.case_ref}: ${err instanceof Error ? err.message : "unknown error"}`,
      );
    }
  }

  return Response.json({
    ok: true,
    dry_run: parsed.data.dry_run,
    ...stats,
  });
});
