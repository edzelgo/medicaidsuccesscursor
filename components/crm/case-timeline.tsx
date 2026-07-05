// Unified chronological activity timeline — the "Bolt feel": nothing
// hidden, every event a timeline entry. Used by the agent case detail
// (Phase 6) and the admin case record (Phase 7).

import {
  CheckCircle2,
  CircleAlert,
  FileUp,
  ListChecks,
  Mail,
  StickyNote,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type TimelineKind = "check" | "email" | "note" | "document";

export interface TimelineEvent {
  id: string;
  at: string; // ISO timestamp
  kind: TimelineKind;
  title: string;
  detail?: string;
  items?: string[]; // e.g. missing-item labels for a check snapshot
  badge?: { label: string; variant: "approved" | "incomplete" | "stale" | "secondary" };
}

const KIND_META: Record<TimelineKind, { icon: typeof Mail; tone: string }> = {
  check: { icon: ListChecks, tone: "bg-blue-100 text-blue-700" },
  email: { icon: Mail, tone: "bg-violet-100 text-violet-700" },
  note: { icon: StickyNote, tone: "bg-amber-100 text-amber-700" },
  document: { icon: FileUp, tone: "bg-teal-100 text-teal-700" },
};

export function CaseTimeline({ events }: { events: TimelineEvent[] }) {
  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">
        No activity yet — events appear here as the case moves.
      </div>
    );
  }

  const sorted = [...events].sort((a, b) => (a.at < b.at ? 1 : -1));

  return (
    <ol className="relative space-y-6 border-l pl-6">
      {sorted.map((event) => {
        const meta = KIND_META[event.kind];
        const Icon = meta.icon;
        return (
          <li key={`${event.kind}-${event.id}`} className="relative">
            <span
              className={cn(
                "absolute -left-[35px] flex h-7 w-7 items-center justify-center rounded-full",
                meta.tone,
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden />
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-medium">{event.title}</p>
              {event.badge && (
                <Badge variant={event.badge.variant} className="text-[10px]">
                  {event.badge.label}
                </Badge>
              )}
            </div>
            <time className="text-xs text-muted-foreground" dateTime={event.at}>
              {new Date(event.at).toLocaleString()}
            </time>
            {event.detail && (
              <p className="mt-1 text-sm text-muted-foreground">{event.detail}</p>
            )}
            {event.items && event.items.length > 0 && (
              <ul className="mt-2 space-y-1 rounded-md border border-amber-200 bg-amber-50 p-3">
                {event.items.map((item) => (
                  <li key={item} className="flex items-center gap-2 text-xs text-amber-900">
                    <CircleAlert className="h-3 w-3 shrink-0" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function checklistBadge(satisfied: boolean) {
  return satisfied ? (
    <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" aria-hidden />
  ) : (
    <CircleAlert className="h-4 w-4 shrink-0 text-amber-500" aria-hidden />
  );
}
