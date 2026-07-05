"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export type MessageRow = Database["public"]["Tables"]["messages"]["Row"];

export function CaseMessageThread({
  caseId,
  currentUserId,
  counterpartyName,
  initialMessages,
  emptyHint,
}: {
  caseId: string;
  currentUserId: string;
  counterpartyName: string;
  initialMessages: MessageRow[];
  emptyHint?: string;
}) {
  const [messages, setMessages] = useState<MessageRow[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();
  const logRef = useRef<HTMLDivElement>(null);
  const supabase = useMemo(() => createClient(), []);

  const scrollToBottom = useCallback(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, []);

  const markRead = useCallback(async () => {
    await supabase
      .from("messages")
      .update({ read_at: new Date().toISOString() })
      .eq("case_id", caseId)
      .neq("sender_id", currentUserId)
      .is("read_at", null);
  }, [caseId, currentUserId, supabase]);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    scrollToBottom();
    void markRead();
  }, [messages, scrollToBottom, markRead]);

  useEffect(() => {
    const channel = supabase
      .channel(`case-messages:${caseId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `case_id=eq.${caseId}`,
        },
        (payload) => {
          const row = payload.new as MessageRow;
          setMessages((prev) => {
            if (prev.some((m) => m.id === row.id)) return prev;
            return [...prev, row];
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [caseId, supabase]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;

    setSending(true);
    setError(undefined);
    const { error: insertError } = await supabase.from("messages").insert({
      case_id: caseId,
      sender_id: currentUserId,
      body,
    });

    if (insertError) {
      setError("Could not send — check your connection and try again.");
      setSending(false);
      return;
    }

    setDraft("");
    setSending(false);
  }

  return (
    <div className="flex h-[min(520px,70vh)] flex-col rounded-lg border bg-card">
      <div className="border-b px-4 py-3">
        <p className="text-sm font-semibold">Conversation with {counterpartyName}</p>
        <p className="text-xs text-muted-foreground">Secure messaging — updates in real time.</p>
      </div>

      <div
        ref={logRef}
        className="flex-1 space-y-3 overflow-y-auto p-4"
        role="log"
        aria-live="polite"
        aria-relevant="additions"
      >
        {messages.length === 0 && (
          <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            {emptyHint ?? "No messages yet — say hello and your specialist will reply here."}
          </p>
        )}
        {messages.map((msg) => {
          const mine = msg.sender_id === currentUserId;
          return (
            <div
              key={msg.id}
              className={cn("flex flex-col gap-0.5", mine ? "items-end" : "items-start")}
            >
              <div
                className={cn(
                  "max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed",
                  mine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
                )}
              >
                {msg.body}
              </div>
              <time className="text-[10px] text-muted-foreground" dateTime={msg.created_at}>
                {new Date(msg.created_at).toLocaleString()}
                {!mine && !msg.read_at && " · unread"}
              </time>
            </div>
          );
        })}
      </div>

      <form onSubmit={send} className="border-t p-3">
        {error && (
          <p role="alert" className="mb-2 text-xs text-destructive">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <label htmlFor={`message-${caseId}`} className="sr-only">
            Message
          </label>
          <textarea
            id={`message-${caseId}`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={2}
            maxLength={4000}
            placeholder="Type your message…"
            disabled={sending}
            className="flex-1 resize-none rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Button type="submit" size="icon" disabled={sending || !draft.trim()} aria-label="Send message">
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Send className="h-4 w-4" aria-hidden />
            )}
          </Button>
        </div>
        <p className="mt-1 text-[10px] text-muted-foreground">
          Please don&apos;t include full SSN or medical record numbers here.
        </p>
      </form>
    </div>
  );
}
