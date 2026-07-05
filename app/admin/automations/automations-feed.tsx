"use client";

import { useMemo, useState, useTransition } from "react";
import { RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/components/shared/use-action-toast";
import type { Database } from "@/lib/supabase/types";
import { retryAutomationEvent } from "../crm-actions";

type EventRow = Database["public"]["Tables"]["automation_events"]["Row"];

const selectClass =
  "h-9 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function AutomationsFeed({ events }: { events: EventRow[] }) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [, startTransition] = useTransition();
  const { show, node } = useActionToast();

  const filtered = useMemo(() => {
    if (statusFilter === "all") return events;
    return events.filter((e) => e.status === statusFilter);
  }, [events, statusFilter]);

  return (
    <div className="space-y-4">
      {node}
      <select
        aria-label="Filter by status"
        className={selectClass}
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
      >
        <option value="all">All statuses</option>
        <option value="pending">Pending</option>
        <option value="sent">Sent</option>
        <option value="failed">Failed</option>
      </select>

      <div className="space-y-3">
        {filtered.map((event) => (
          <details key={event.id} className="rounded-lg border bg-card">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs">{event.event_type}</span>
                <Badge
                  variant={
                    event.status === "sent"
                      ? "approved"
                      : event.status === "failed"
                        ? "stale"
                        : "incomplete"
                  }
                >
                  {event.status}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  attempts: {event.attempts}
                </span>
              </div>
              <time className="text-xs text-muted-foreground">
                {new Date(event.created_at).toLocaleString()}
              </time>
            </summary>
            <div className="border-t px-4 py-3">
              {event.last_error && (
                <p className="mb-2 text-xs text-red-700">{event.last_error}</p>
              )}
              <pre className="max-h-48 overflow-auto rounded bg-slate-50 p-3 text-xs">
                {JSON.stringify(event.payload, null, 2)}
              </pre>
              {event.status === "failed" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={() =>
                    startTransition(async () => show(await retryAutomationEvent(event.id)))
                  }
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Retry
                </Button>
              )}
            </div>
          </details>
        ))}
        {filtered.length === 0 && (
          <p className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
            No automation events match this filter.
          </p>
        )}
      </div>
    </div>
  );
}
