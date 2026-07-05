import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

// Resend delivery webhooks → email_notifications status updates.
// Configure the endpoint in Resend as {APP_URL}/api/webhooks/email
// and put the signing secret in RESEND_WEBHOOK_SECRET.

const eventSchema = z.object({
  type: z.string(),
  data: z.object({ email_id: z.string() }).passthrough(),
});

// Only ever move status "forward": queued < sent < opened; bounced and
// failed are terminal. Prevents an out-of-order `delivered` webhook
// from clobbering an `opened` we already recorded.
const STATUS_FOR_EVENT: Record<string, "sent" | "opened" | "bounced" | "failed"> = {
  "email.sent": "sent",
  "email.delivered": "sent",
  "email.opened": "opened",
  "email.bounced": "bounced",
  "email.complained": "bounced",
  "email.delivery_delayed": "failed",
};

const RANK: Record<string, number> = { queued: 0, sent: 1, opened: 2, failed: 3, bounced: 3 };

async function verifySvixSignature(request: Request, payload: string): Promise<boolean> {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) return true; // verification disabled (local dev)

  const id = request.headers.get("svix-id");
  const timestamp = request.headers.get("svix-timestamp");
  const signatures = request.headers.get("svix-signature");
  if (!id || !timestamp || !signatures) return false;

  // Reject stale timestamps (>5 min) to prevent replays.
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;

  const secretBytes = Uint8Array.from(atob(secret.replace(/^whsec_/, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey(
    "raw",
    secretBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${id}.${timestamp}.${payload}`),
  );
  const expected = btoa(String.fromCharCode(...new Uint8Array(signed)));

  return signatures.split(" ").some((part) => {
    const sig = part.split(",")[1];
    return sig === expected;
  });
}

export async function POST(request: Request) {
  const payload = await request.text();

  if (!(await verifySvixSignature(request, payload))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  const parsed = eventSchema.safeParse(JSON.parse(payload));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid payload" }, { status: 400 });
  }

  const newStatus = STATUS_FOR_EVENT[parsed.data.type];
  if (!newStatus) {
    return NextResponse.json({ ignored: parsed.data.type });
  }

  const db = createAdminClient();
  const { data: row } = await db
    .from("email_notifications")
    .select("id, status")
    .eq("provider_message_id", parsed.data.data.email_id)
    .maybeSingle();

  if (!row) return NextResponse.json({ ignored: "unknown message id" });

  if ((RANK[newStatus] ?? 0) > (RANK[row.status] ?? 0)) {
    await db.from("email_notifications").update({ status: newStatus }).eq("id", row.id);
  }

  return NextResponse.json({ ok: true });
}
