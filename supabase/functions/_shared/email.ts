// Provider-swappable email sending (Deno runtime).
// EMAIL_PROVIDER=resend (default) sends via the Resend API.
// EMAIL_PROVIDER=make_webhook posts the message to a Make.com
// webhook, which relays it via Gmail (or anything else).
// Callers never know which provider is behind sendEmail().

import type { EmailMessage } from "./templates.ts";

export interface SendEmailInput extends EmailMessage {
  to: string;
}

export interface SendEmailResult {
  ok: boolean;
  providerMessageId?: string;
  error?: string;
}

const FROM = Deno.env.get("EMAIL_FROM") ?? "Medicaid Success <no-reply@medicaidsuccess.com>";

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const provider = Deno.env.get("EMAIL_PROVIDER") ?? "resend";

  try {
    if (provider === "make_webhook") {
      return await sendViaMakeWebhook(input);
    }
    return await sendViaResend(input);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "send failed" };
  }
}

async function sendViaResend(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) return { ok: false, error: "RESEND_API_KEY is not set" };

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    return { ok: false, error: `Resend ${res.status}: ${body.slice(0, 300)}` };
  }
  const data = (await res.json()) as { id?: string };
  return { ok: true, providerMessageId: data.id };
}

async function sendViaMakeWebhook(input: SendEmailInput): Promise<SendEmailResult> {
  const url = Deno.env.get("MAKE_WEBHOOK_URL");
  if (!url) return { ok: false, error: "MAKE_WEBHOOK_URL is not set" };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      kind: "send_email",
      from: FROM,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    }),
  });

  if (!res.ok) {
    return { ok: false, error: `Make webhook ${res.status}` };
  }
  return { ok: true, providerMessageId: `make-${crypto.randomUUID()}` };
}
