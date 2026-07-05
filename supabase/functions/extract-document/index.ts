// Document intelligence — extract structured fields per doc_type.
// Writes ai_extraction JSON; review_status stays pending (never auto-approves).

import { createClient } from "jsr:@supabase/supabase-js@2";
import { z } from "npm:zod@3.24.1";
import { bytesToBase64, callClaude, type ClaudeContentBlock } from "../_shared/claude.ts";
import { extractionPrompt } from "../_shared/doc-schemas.ts";

const payloadSchema = z.object({
  document_id: z.string().uuid(),
});

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
  heic: "image/heic",
};

function parseJsonObject(text: string): Record<string, unknown> {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("No JSON object in model response");
  return JSON.parse(match[0]) as Record<string, unknown>;
}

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

  const { data: doc, error: docError } = await db
    .from("documents")
    .select("id, case_id, organization_id, storage_path, doc_type, ai_extraction, review_status")
    .eq("id", parsed.data.document_id)
    .single();

  if (docError || !doc) {
    return Response.json({ error: "document not found" }, { status: 404 });
  }

  if (doc.ai_extraction !== null) {
    return Response.json({ ok: true, skipped: true, reason: "already extracted" });
  }

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    const stub = {
      doc_type: doc.doc_type,
      status: "pending_review",
      anomalies: ["AI extraction skipped — ANTHROPIC_API_KEY not configured"],
      extracted_at: new Date().toISOString(),
    };
    await db.from("documents").update({ ai_extraction: stub }).eq("id", doc.id);
    return Response.json({ ok: true, stub: true });
  }

  const { data: file, error: downloadError } = await db.storage
    .from("documents")
    .download(doc.storage_path);

  if (downloadError || !file) {
    const stub = {
      doc_type: doc.doc_type,
      status: "pending_review",
      anomalies: ["Could not download file for extraction"],
      extracted_at: new Date().toISOString(),
    };
    await db.from("documents").update({ ai_extraction: stub }).eq("id", doc.id);
    return Response.json({ ok: true, stub: true, reason: "download failed" });
  }

  const ext = doc.storage_path.split(".").pop()?.toLowerCase() ?? "";
  const mediaType = MIME[ext] ?? "application/octet-stream";
  const bytes = new Uint8Array(await file.arrayBuffer());

  const contentBlocks: ClaudeContentBlock[] = [
    {
      type: "text",
      text: extractionPrompt(doc.doc_type),
    },
  ];

  if (mediaType.startsWith("image/") || mediaType === "application/pdf") {
    contentBlocks.push({
      type: mediaType === "application/pdf" ? "document" : "image",
      source: {
        type: "base64",
        media_type: mediaType,
        data: bytesToBase64(bytes),
      },
    });
  } else {
    contentBlocks.push({
      type: "text",
      text: `File type ${mediaType} — extract what you can from filename: ${doc.storage_path.split("/").pop()}`,
    });
  }

  let extraction: Record<string, unknown>;
  try {
    const raw = await callClaude(
      "You extract structured data from Medicaid application documents. Respond with JSON only.",
      [{ role: "user", content: contentBlocks }],
      800,
    );
    extraction = parseJsonObject(raw);
    if (!Array.isArray(extraction["anomalies"])) {
      extraction["anomalies"] = [];
    }
    extraction["extracted_at"] = new Date().toISOString();
    extraction["doc_type"] = doc.doc_type;
  } catch (err) {
    extraction = {
      doc_type: doc.doc_type,
      status: "pending_review",
      anomalies: [
        `Extraction failed: ${err instanceof Error ? err.message.slice(0, 120) : "unknown error"}`,
      ],
      extracted_at: new Date().toISOString(),
    };
  }

  await db
    .from("documents")
    .update({ ai_extraction: extraction, review_status: "pending" })
    .eq("id", doc.id);

  return Response.json({ ok: true, document_id: doc.id, extraction });
});
