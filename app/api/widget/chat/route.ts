import { NextResponse } from "next/server";
import { z } from "zod";
import { invokeEdgeFunction } from "@/lib/supabase/edge-functions";

const bodySchema = z.object({
  message: z.string().trim().min(1).max(2000),
  visitor_id: z.string().trim().min(8).max(120),
  conversation_id: z.string().uuid().optional(),
});

interface ChatResponse {
  conversation_id: string;
  reply: string;
  needs_human?: boolean;
  lead_captured?: boolean;
  error?: string;
}

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid message" }, { status: 400 });
  }

  const result = await invokeEdgeFunction<ChatResponse>("chatbot", parsed.data);
  if (!result.ok) {
    if (result.status === 429) {
      return NextResponse.json(
        {
          reply:
            "You're sending messages quickly — please wait a few minutes or use our contact form.",
        },
        { status: 429 },
      );
    }
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(result.data);
}
