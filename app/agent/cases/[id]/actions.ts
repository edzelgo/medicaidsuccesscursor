"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { evaluateChecklist, missingItems } from "@/lib/crm/completeness";
import type { CaseStatus } from "@/lib/supabase/types";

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

// Statuses that require the completeness check to pass before a case
// can move INTO them from Incomplete/New/Stale.
const GUARDED: CaseStatus[] = ["in_review", "approved", "submitted", "won"];

async function loadAssignedCase(caseId: string) {
  await requireRole("agent", "admin");
  const supabase = await createClient();
  // RLS already restricts to assigned/admin — the query just fails
  // closed if this agent shouldn't see the case.
  const { data } = await supabase.from("cases").select("*").eq("id", caseId).single();
  return { supabase, caseRow: data };
}

// ------------------------------------------------------------------
// Stage + priority
// ------------------------------------------------------------------
const updateCaseSchema = z.object({
  caseId: z.string().uuid(),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
});

export async function updateCase(payload: {
  caseId: string;
  status?: CaseStatus;
  priority?: "low" | "normal" | "high" | "urgent";
}): Promise<ActionResult> {
  const parsed = updateCaseSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, message: "Invalid request" };

  const { supabase, caseRow } = await loadAssignedCase(parsed.data.caseId);
  if (!caseRow) return { ok: false, message: "Case not found" };

  // Completeness guard: can't advance past Incomplete until checks pass.
  if (
    parsed.data.status &&
    GUARDED.includes(parsed.data.status) &&
    ["new", "incomplete", "stale"].includes(caseRow.status)
  ) {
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
    if (missing.length > 0) {
      return {
        ok: false,
        message: `Can't move this case yet — still missing: ${missing
          .map((m) => m.field_label)
          .join(", ")}`,
      };
    }
  }

  const { error } = await supabase
    .from("cases")
    .update({
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.priority ? { priority: parsed.data.priority } : {}),
    })
    .eq("id", caseRow.id);

  if (error) return { ok: false, message: "Update failed" };
  revalidatePath(`/agent/cases/${caseRow.id}`);
  return { ok: true, message: "Case updated" };
}

// ------------------------------------------------------------------
// Notes
// ------------------------------------------------------------------
const noteSchema = z.object({
  caseId: z.string().uuid(),
  body: z.string().trim().min(1).max(4000),
  visibility: z.enum(["internal", "shared"]),
});

export async function addNote(payload: {
  caseId: string;
  body: string;
  visibility: "internal" | "shared";
}): Promise<ActionResult> {
  const parsed = noteSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, message: "Note can't be empty" };

  const { userId } = await requireRole("agent", "admin");
  const supabase = await createClient();

  const { error } = await supabase.from("case_notes").insert({
    case_id: parsed.data.caseId,
    author_id: userId,
    body: parsed.data.body,
    visibility: parsed.data.visibility,
  });

  if (error) return { ok: false, message: "Could not save the note" };
  revalidatePath(`/agent/cases/${parsed.data.caseId}`);
  return { ok: true, message: "Note added" };
}

// ------------------------------------------------------------------
// Document review
// ------------------------------------------------------------------
const reviewSchema = z.object({
  caseId: z.string().uuid(),
  documentId: z.string().uuid(),
  reviewStatus: z.enum(["approved", "flagged", "pending"]),
});

export async function setDocumentReview(payload: {
  caseId: string;
  documentId: string;
  reviewStatus: "approved" | "flagged" | "pending";
}): Promise<ActionResult> {
  const parsed = reviewSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, message: "Invalid request" };

  await requireRole("agent", "admin");
  const supabase = await createClient();

  const { error } = await supabase
    .from("documents")
    .update({ review_status: parsed.data.reviewStatus })
    .eq("id", parsed.data.documentId)
    .eq("case_id", parsed.data.caseId);

  if (error) return { ok: false, message: "Could not update the document" };
  revalidatePath(`/agent/cases/${parsed.data.caseId}`);
  return { ok: true, message: `Document ${parsed.data.reviewStatus}` };
}

// ------------------------------------------------------------------
// One-click doc request: re-runs the completeness engine, which
// emails the client their missing checklist (24h dedupe applies).
// ------------------------------------------------------------------
export async function requestDocuments(caseId: string): Promise<ActionResult> {
  const parsed = z.string().uuid().safeParse(caseId);
  if (!parsed.success) return { ok: false, message: "Invalid request" };

  const { caseRow } = await loadAssignedCase(parsed.data);
  if (!caseRow) return { ok: false, message: "Case not found" };

  const res = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/check-application`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ case_id: caseRow.id, trigger: "manual" }),
    },
  ).catch(() => null);

  if (!res || !res.ok) {
    return { ok: false, message: "The completeness engine is unreachable — try again shortly" };
  }

  const data = (await res.json()) as { is_complete: boolean; missing_count: number };
  revalidatePath(`/agent/cases/${caseRow.id}`);

  if (data.is_complete) {
    return { ok: true, message: "Nothing to request — the application is complete" };
  }
  return {
    ok: true,
    message: `Reminder triggered for ${data.missing_count} missing item(s). If the client was already emailed in the last 24h, it was skipped to avoid nagging.`,
  };
}

// ------------------------------------------------------------------
// AI case summarizer (Phase 10)
// ------------------------------------------------------------------
export async function generateCaseSummary(
  caseId: string,
): Promise<{ ok: boolean; summary?: string; message?: string }> {
  const parsed = z.string().uuid().safeParse(caseId);
  if (!parsed.success) return { ok: false, message: "Invalid request" };

  const { caseRow } = await loadAssignedCase(parsed.data);
  if (!caseRow) return { ok: false, message: "Case not found" };

  const res = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/summarize-case`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ case_id: caseRow.id }),
    },
  ).catch(() => null);

  if (!res || !res.ok) {
    return { ok: false, message: "Summarizer is unreachable — try again shortly" };
  }

  const data = (await res.json()) as { summary?: string; error?: string };
  if (!data.summary) {
    return { ok: false, message: data.error ?? "No summary returned" };
  }
  return { ok: true, summary: data.summary };
}

const shareSummarySchema = z.object({
  caseId: z.string().uuid(),
  body: z.string().trim().min(10).max(4000),
});

export async function shareCaseSummary(payload: {
  caseId: string;
  body: string;
}): Promise<ActionResult> {
  const parsed = shareSummarySchema.safeParse(payload);
  if (!parsed.success) return { ok: false, message: "Summary is too short" };

  const { userId } = await requireRole("agent", "admin");
  const supabase = await createClient();

  const { error } = await supabase.from("case_notes").insert({
    case_id: parsed.data.caseId,
    author_id: userId,
    body: parsed.data.body,
    visibility: "shared",
  });

  if (error) return { ok: false, message: "Could not share the summary" };
  revalidatePath(`/agent/cases/${parsed.data.caseId}`);
  revalidatePath(`/admin/cases/${parsed.data.caseId}`);
  return { ok: true, message: "Summary shared with the client portal" };
}
