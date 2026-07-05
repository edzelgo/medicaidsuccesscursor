// Public chatbot — FAQ assistant with lead capture and human handoff.
// Consumed by /api/widget/chat and Make.com automation_events.

import { createClient } from "jsr:@supabase/supabase-js@2";
import { z } from "npm:zod@3.24.1";
import { callClaude } from "../_shared/claude.ts";
import { faqKnowledgeBase } from "../_shared/faq.ts";

const payloadSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  visitor_id: z.string().trim().min(8).max(120),
  conversation_id: z.string().uuid().optional(),
  org_slug: z.string().trim().min(1).max(80).default("medicaid-success"),
});

const APP_URL = Deno.env.get("APP_URL") ?? "http://localhost:3000";
const RATE_LIMIT = 30; // user messages per visitor per hour

const HANDOFF_RE = /\[\[HANDOFF\]\]/g;
const LEAD_RE = /\[\[LEAD:([^|]*)\|([^|]*)\|([^|]*)\|([^\]]*)\]\]/;

function stripMarkers(text: string): string {
  return text.replace(HANDOFF_RE, "").replace(LEAD_RE, "").trim();
}

function buildSystemPrompt(orgPrompt: string): string {
  return `${orgPrompt}

Knowledge base (use for factual answers):
${faqKnowledgeBase()}

Rules:
- Professional, warm tone. Never give legal advice.
- Never ask for or accept full SSN, medical diagnoses, or document uploads in chat.
- Guide interested visitors to ${APP_URL}/apply to start the secure application.
- If they want to speak to a person, end your reply with [[HANDOFF]] on its own line.
- If they provide contact info and want follow-up, end with [[LEAD:Name|email@example.com|phone|short note]] on its own line.
- Keep replies concise (under 120 words unless listing steps).`;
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

  const { data: org } = await db
    .from("organizations")
    .select("id, settings")
    .eq("slug", parsed.data.org_slug)
    .maybeSingle();

  if (!org) {
    return Response.json({ error: "organization not found" }, { status: 404 });
  }

  const settings =
    typeof org.settings === "object" && org.settings !== null && !Array.isArray(org.settings)
      ? (org.settings as Record<string, unknown>)
      : {};
  const orgPrompt =
    typeof settings["chatbot_system_prompt"] === "string"
      ? settings["chatbot_system_prompt"]
      : "You are a friendly assistant for Medicaid Success.";

  // Rate limit by visitor_id
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { data: visitorConvs } = await db
    .from("chat_conversations")
    .select("id")
    .eq("visitor_id", parsed.data.visitor_id);
  const convIds = (visitorConvs ?? []).map((c) => c.id);

  let recentCount = 0;
  if (convIds.length > 0) {
    const { count } = await db
      .from("chat_messages")
      .select("id", { count: "exact", head: true })
      .eq("role", "user")
      .gte("created_at", oneHourAgo)
      .in("conversation_id", convIds);
    recentCount = count ?? 0;
  }

  if (recentCount >= RATE_LIMIT) {
    return Response.json(
      {
        error: "rate_limited",
        reply: "You're sending messages quickly — please wait a few minutes or call us directly.",
      },
      { status: 429 },
    );
  }

  let conversationId = parsed.data.conversation_id;

  if (conversationId) {
    const { data: existing } = await db
      .from("chat_conversations")
      .select("id, visitor_id")
      .eq("id", conversationId)
      .maybeSingle();
    if (!existing || existing.visitor_id !== parsed.data.visitor_id) {
      return Response.json({ error: "conversation not found" }, { status: 404 });
    }
  } else {
    const { data: created, error } = await db
      .from("chat_conversations")
      .insert({
        organization_id: org.id,
        visitor_id: parsed.data.visitor_id,
      })
      .select("id")
      .single();
    if (error || !created) {
      return Response.json({ error: "could not start conversation" }, { status: 500 });
    }
    conversationId = created.id;
  }

  await db.from("chat_messages").insert({
    conversation_id: conversationId,
    role: "user",
    content: parsed.data.message,
  });

  const { data: history } = await db
    .from("chat_messages")
    .select("role, content")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(20);

  const claudeMessages = (history ?? []).map((m) => ({
    role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
    content: m.content,
  }));

  let rawReply: string;
  try {
    rawReply = await callClaude(buildSystemPrompt(orgPrompt), claudeMessages);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "AI unavailable";
    if (msg.includes("ANTHROPIC_API_KEY")) {
      rawReply =
        "Our assistant is temporarily offline. Please visit /apply to start your application, or use our contact form — a team member will respond within one business day.";
    } else {
      return Response.json({ error: "assistant unavailable" }, { status: 503 });
    }
  }

  const needsHuman = HANDOFF_RE.test(rawReply);
  const leadMatch = rawReply.match(LEAD_RE);
  const reply = stripMarkers(rawReply);

  await db.from("chat_messages").insert({
    conversation_id: conversationId,
    role: "assistant",
    content: reply,
  });

  const convUpdates: Record<string, unknown> = {};
  if (needsHuman) convUpdates["needs_human"] = true;

  if (leadMatch) {
    const [, name, email, phone, note] = leadMatch;
    await db.from("leads").insert({
      organization_id: org.id,
      name: name?.trim() || null,
      email: email?.trim() || null,
      phone: phone?.trim() || null,
      source: "chatbot",
      message: note?.trim() || parsed.data.message.slice(0, 500),
    });
    convUpdates["metadata"] = {
      lead_captured: true,
      lead_name: name?.trim() || null,
      lead_email: email?.trim() || null,
    };
  }

  if (Object.keys(convUpdates).length > 0) {
    await db.from("chat_conversations").update(convUpdates).eq("id", conversationId);
  }

  return Response.json({
    conversation_id: conversationId,
    reply,
    needs_human: needsHuman,
    lead_captured: Boolean(leadMatch),
  });
});
