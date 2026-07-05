"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { evaluateChecklist, missingItems } from "@/lib/crm/completeness";
import type { CasePriority, CaseStatus, Json } from "@/lib/supabase/types";

export interface ActionResult {
  ok: boolean;
  message?: string;
}

const STATUSES: [CaseStatus, ...CaseStatus[]] = [
  "new",
  "incomplete",
  "in_review",
  "approved",
  "submitted",
  "won",
  "lost",
  "stale",
];

const GUARDED: CaseStatus[] = ["in_review", "approved", "submitted", "won"];

function metadataRecord(metadata: Json): Record<string, Json> {
  return typeof metadata === "object" && metadata !== null && !Array.isArray(metadata)
    ? (metadata as Record<string, Json>)
    : {};
}

async function checkGuard(
  supabase: Awaited<ReturnType<typeof createClient>>,
  caseRow: { id: string; status: CaseStatus; metadata: Json },
  target: CaseStatus,
): Promise<string | null> {
  if (!GUARDED.includes(target)) return null;
  if (!["new", "incomplete", "stale"].includes(caseRow.status)) return null;
  // Admin exceptions bypass the guard (logged via markException).
  if (metadataRecord(caseRow.metadata)["completeness_exception"]) return null;

  const [{ data: requirements }, { data: documents }] = await Promise.all([
    supabase
      .from("application_requirements")
      .select("*")
      .eq("applies_to_role", "client")
      .order("sort_order"),
    supabase.from("documents").select("doc_type, review_status").eq("case_id", caseRow.id),
  ]);
  const missing = missingItems(
    evaluateChecklist(requirements ?? [], caseRow.metadata, documents ?? []),
  );
  if (missing.length === 0) return null;
  return `Still missing: ${missing.map((m) => m.field_label).join(", ")}`;
}

// ------------------------------------------------------------------
// Stage change (kanban drag / selector) with completeness guard
// ------------------------------------------------------------------
const stageSchema = z.object({
  caseId: z.string().uuid(),
  status: z.enum(STATUSES),
});

export async function updateCaseStage(payload: {
  caseId: string;
  status: CaseStatus;
}): Promise<ActionResult> {
  const parsed = stageSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, message: "Invalid request" };

  await requireRole("admin");
  const supabase = await createClient();

  const { data: caseRow } = await supabase
    .from("cases")
    .select("id, status, metadata")
    .eq("id", parsed.data.caseId)
    .single();
  if (!caseRow) return { ok: false, message: "Case not found" };

  const blocked = await checkGuard(supabase, caseRow, parsed.data.status);
  if (blocked) return { ok: false, message: blocked };

  const { error } = await supabase
    .from("cases")
    .update({ status: parsed.data.status })
    .eq("id", caseRow.id);
  if (error) return { ok: false, message: "Update failed" };

  revalidatePath("/admin/pipeline");
  revalidatePath(`/admin/cases/${caseRow.id}`);
  return { ok: true, message: `Moved to ${parsed.data.status.replace("_", " ")}` };
}

// ------------------------------------------------------------------
// Bulk actions (table view)
// ------------------------------------------------------------------
const bulkSchema = z.object({
  caseIds: z.array(z.string().uuid()).min(1).max(200),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
});

export async function bulkUpdateCases(payload: {
  caseIds: string[];
  status?: CaseStatus;
  priority?: CasePriority;
}): Promise<ActionResult> {
  const parsed = bulkSchema.safeParse(payload);
  if (!parsed.success || (!parsed.data.status && !parsed.data.priority)) {
    return { ok: false, message: "Nothing to update" };
  }

  await requireRole("admin");
  const supabase = await createClient();

  let skipped = 0;
  let updated = 0;

  for (const caseId of parsed.data.caseIds) {
    if (parsed.data.status) {
      const { data: caseRow } = await supabase
        .from("cases")
        .select("id, status, metadata")
        .eq("id", caseId)
        .single();
      if (!caseRow) continue;
      const blocked = await checkGuard(supabase, caseRow, parsed.data.status);
      if (blocked) {
        skipped++;
        continue;
      }
    }
    const { error } = await supabase
      .from("cases")
      .update({
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(parsed.data.priority ? { priority: parsed.data.priority } : {}),
      })
      .eq("id", caseId);
    if (!error) updated++;
  }

  revalidatePath("/admin/pipeline");
  return {
    ok: true,
    message: `Updated ${updated} case(s)${skipped > 0 ? `, skipped ${skipped} blocked by completeness` : ""}`,
  };
}

// ------------------------------------------------------------------
// Case record: reassign, tags
// ------------------------------------------------------------------
const reassignSchema = z.object({
  caseId: z.string().uuid(),
  agentId: z.string().uuid().nullable(),
});

export async function reassignAgent(payload: {
  caseId: string;
  agentId: string | null;
}): Promise<ActionResult> {
  const parsed = reassignSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, message: "Invalid request" };

  await requireRole("admin");
  const supabase = await createClient();

  const { error } = await supabase
    .from("cases")
    .update({ assigned_agent_id: parsed.data.agentId })
    .eq("id", parsed.data.caseId);
  if (error) return { ok: false, message: "Reassign failed" };

  revalidatePath(`/admin/cases/${parsed.data.caseId}`);
  return { ok: true, message: parsed.data.agentId ? "Agent reassigned" : "Agent unassigned" };
}

const tagsSchema = z.object({
  caseId: z.string().uuid(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20),
});

export async function setCaseTags(payload: {
  caseId: string;
  tags: string[];
}): Promise<ActionResult> {
  const parsed = tagsSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, message: "Invalid tags" };

  await requireRole("admin");
  const supabase = await createClient();

  const { error } = await supabase
    .from("cases")
    .update({ tags: [...new Set(parsed.data.tags.map((t) => t.toLowerCase()))] })
    .eq("id", parsed.data.caseId);
  if (error) return { ok: false, message: "Could not save tags" };

  revalidatePath(`/admin/cases/${parsed.data.caseId}`);
  return { ok: true, message: "Tags updated" };
}

// ------------------------------------------------------------------
// Resend reminder — respects the engine's 24h dedupe
// ------------------------------------------------------------------
export async function resendReminder(caseId: string): Promise<ActionResult> {
  const parsed = z.string().uuid().safeParse(caseId);
  if (!parsed.success) return { ok: false, message: "Invalid request" };

  await requireRole("admin");

  const res = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/check-application`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ case_id: parsed.data, trigger: "manual" }),
    },
  ).catch(() => null);

  if (!res || !res.ok) {
    return { ok: false, message: "The completeness engine is unreachable — try again shortly" };
  }
  const data = (await res.json()) as { is_complete: boolean; missing_count: number };
  revalidatePath(`/admin/cases/${parsed.data}`);

  if (data.is_complete) {
    return { ok: true, message: "Application is complete — confirmation flow ran instead" };
  }
  return {
    ok: true,
    message: `Reminder triggered for ${data.missing_count} missing item(s) — recipients emailed in the last 24h were skipped`,
  };
}

// ------------------------------------------------------------------
// Mark exception — admin override, always audit-logged with a reason
// ------------------------------------------------------------------
const exceptionSchema = z.object({
  caseId: z.string().uuid(),
  reason: z.string().trim().min(5, "A reason is required").max(1000),
});

export async function markException(payload: {
  caseId: string;
  reason: string;
}): Promise<ActionResult> {
  const parsed = exceptionSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.errors[0]?.message ?? "Invalid request" };
  }

  const { userId, profile } = await requireRole("admin");
  const supabase = await createClient();

  const { data: caseRow } = await supabase
    .from("cases")
    .select("id, status, metadata, organization_id")
    .eq("id", parsed.data.caseId)
    .single();
  if (!caseRow) return { ok: false, message: "Case not found" };

  const meta = metadataRecord(caseRow.metadata);
  const { error } = await supabase
    .from("cases")
    .update({
      status: ["new", "incomplete", "stale"].includes(caseRow.status)
        ? "in_review"
        : caseRow.status,
      metadata: {
        ...meta,
        completeness_exception: {
          by: userId,
          reason: parsed.data.reason,
          at: new Date().toISOString(),
        },
      },
    })
    .eq("id", caseRow.id);
  if (error) return { ok: false, message: "Could not mark the exception" };

  // audit_log writes go through the service role (no user insert policy
  // by design) — actor recorded explicitly.
  const admin = createAdminClient();
  await admin.from("audit_log").insert({
    organization_id: profile.organization_id,
    actor_id: userId,
    action: "completeness.mark_exception",
    entity_type: "cases",
    entity_id: caseRow.id,
    diff: { reason: parsed.data.reason, previous_status: caseRow.status },
  });

  revalidatePath(`/admin/cases/${caseRow.id}`);
  revalidatePath("/admin/pipeline");
  return { ok: true, message: "Exception recorded — case moved past the completeness guard" };
}

// ------------------------------------------------------------------
// Command palette search (cases + contacts)
// ------------------------------------------------------------------
export interface PaletteHit {
  kind: "case" | "contact";
  id: string;
  label: string;
  sublabel: string;
  href: string;
}

export async function paletteSearch(query: string): Promise<PaletteHit[]> {
  const q = z.string().trim().min(1).max(80).safeParse(query);
  if (!q.success) return [];

  await requireRole("admin");
  const supabase = await createClient();
  const term = `%${q.data}%`;

  const [{ data: cases }, { data: contacts }] = await Promise.all([
    supabase
      .from("cases")
      .select("id, case_ref, status")
      .ilike("case_ref", term)
      .limit(6),
    supabase
      .from("profiles")
      .select("id, full_name, role")
      .ilike("full_name", term)
      .limit(6),
  ]);

  const hits: PaletteHit[] = [];
  for (const c of cases ?? []) {
    hits.push({
      kind: "case",
      id: c.id,
      label: c.case_ref,
      sublabel: c.status.replace("_", " "),
      href: `/admin/cases/${c.id}`,
    });
  }
  for (const p of contacts ?? []) {
    hits.push({
      kind: "contact",
      id: p.id,
      label: p.full_name ?? "Unnamed",
      sublabel: p.role,
      href: `/admin/contacts?focus=${p.id}`,
    });
  }
  return hits;
}
