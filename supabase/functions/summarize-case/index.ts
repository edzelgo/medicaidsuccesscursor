// Case summarizer — client-safe status summary for portal sharing.
// Agent/admin invokes from the case record; output is editable before sharing.

import { createClient } from "jsr:@supabase/supabase-js@2";
import { z } from "npm:zod@3.24.1";
import { callClaude } from "../_shared/claude.ts";

const payloadSchema = z.object({
  case_id: z.string().uuid(),
});

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("method not allowed", { status: 405 });
  }

  const parsed = payloadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "invalid payload" }, { status: 400 });
  }

  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: caseRow, error: caseError } = await db
    .from("cases")
    .select("id, case_ref, status, metadata, customer_id, organization_id")
    .eq("id", parsed.data.case_id)
    .single();

  if (caseError || !caseRow) {
    return Response.json({ error: "case not found" }, { status: 404 });
  }

  const [{ data: notes }, { data: checks }, { data: documents }] = await Promise.all([
    db
      .from("case_notes")
      .select("body, visibility, created_at")
      .eq("case_id", caseRow.id)
      .order("created_at", { ascending: false })
      .limit(15),
    db
      .from("application_checks")
      .select("is_complete, missing_items, checked_at")
      .eq("case_id", caseRow.id)
      .order("checked_at", { ascending: false })
      .limit(5),
    db
      .from("documents")
      .select("doc_type, review_status, ai_extraction")
      .eq("case_id", caseRow.id),
  ]);

  const meta =
    typeof caseRow.metadata === "object" && caseRow.metadata !== null && !Array.isArray(caseRow.metadata)
      ? (caseRow.metadata as Record<string, unknown>)
      : {};

  const completeness = meta["completeness"];
  const missingCount =
    typeof completeness === "object" &&
    completeness !== null &&
    Array.isArray((completeness as Record<string, unknown>)["missing_items"])
      ? ((completeness as Record<string, unknown>)["missing_items"] as unknown[]).length
      : null;

  const context = {
    case_ref: caseRow.case_ref,
    stage: caseRow.status,
    missing_item_count: missingCount,
    recent_checks: (checks ?? []).map((c) => ({
      at: c.checked_at,
      complete: c.is_complete,
      missing_count: Array.isArray(c.missing_items) ? c.missing_items.length : 0,
    })),
    documents: (documents ?? []).map((d) => ({
      type: d.doc_type,
      review: d.review_status,
      has_extraction: d.ai_extraction !== null,
    })),
    internal_notes: (notes ?? [])
      .filter((n) => n.visibility === "internal")
      .slice(0, 8)
      .map((n) => n.body.slice(0, 300)),
  };

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    const fallback = `Your application (${caseRow.case_ref}) is currently in the "${caseRow.status.replace("_", " ")}" stage.${
      missingCount ? ` ${missingCount} item(s) still need attention — check your portal checklist.` : " Our team is reviewing your file."
    } We'll update you as things move forward.`;
    return Response.json({ summary: fallback, stub: true });
  }

  const system = `You write client-safe case status summaries for a Medicaid eligibility service portal.
Rules:
- Warm, plain language. 3–5 short sentences max.
- Reference case_ref last segment only if needed (e.g. "...-0042").
- Never include SSN, full DOB, diagnoses, income amounts, or document contents.
- Say what's happening now and what the client should expect next.
- Do not mention internal agent notes verbatim — synthesize professionally.`;

  const userPrompt = `Write a status summary for the client based on this internal context (do not expose raw data):
${JSON.stringify(context, null, 2)}`;

  try {
    const summary = await callClaude(system, [{ role: "user", content: userPrompt }], 400);
    return Response.json({ summary });
  } catch (err) {
    return Response.json(
      {
        error: "summarizer unavailable",
        detail: err instanceof Error ? err.message : "unknown",
      },
      { status: 503 },
    );
  }
});
