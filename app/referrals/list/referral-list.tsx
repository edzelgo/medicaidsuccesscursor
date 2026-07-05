"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { CaseStatus } from "@/lib/supabase/types";

export interface ReferralRow {
  id: string;
  case_ref: string;
  stage: CaseStatus;
  missing_item_count: number;
  created_at: string;
  updated_at: string;
}

export interface ReferralTimelineRow {
  case_id: string;
  case_ref: string;
  event_type: "referred" | "check_complete" | "check_incomplete";
  event_at: string;
  missing_item_count: number | null;
}

const EVENT_LABEL: Record<ReferralTimelineRow["event_type"], string> = {
  referred: "Referral submitted",
  check_complete: "Application complete",
  check_incomplete: "Completeness check",
};

function eventDetail(event: ReferralTimelineRow): string | undefined {
  if (event.event_type === "check_incomplete" && event.missing_item_count != null) {
    const n = event.missing_item_count;
    return n === 0 ? "Waiting on client action" : `${n} item${n === 1 ? "" : "s"} still needed`;
  }
  if (event.event_type === "check_complete") {
    return "Ready for agency review";
  }
  return undefined;
}

export function ReferralList({
  referrals,
  timeline,
}: {
  referrals: ReferralRow[];
  timeline: ReferralTimelineRow[];
}) {
  const [openId, setOpenId] = useState<string | null>(null);

  const timelineByCase = useMemo(() => {
    const map = new Map<string, ReferralTimelineRow[]>();
    for (const row of timeline) {
      const list = map.get(row.case_id) ?? [];
      list.push(row);
      map.set(row.case_id, list);
    }
    for (const [id, rows] of map) {
      map.set(
        id,
        [...rows].sort((a, b) => (a.event_at < b.event_at ? 1 : -1)),
      );
    }
    return map;
  }, [timeline]);

  if (referrals.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No referrals yet</CardTitle>
          <CardDescription>
            Submit a client and track their stage here — counts only, no sensitive details.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {referrals.map((row) => {
        const expanded = openId === row.id;
        const events = timelineByCase.get(row.id) ?? [];
        return (
          <Card key={row.id}>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="font-mono text-base">{row.case_ref}</CardTitle>
                  <CardDescription>
                    Referred {new Date(row.created_at).toLocaleDateString()} · updated{" "}
                    {new Date(row.updated_at).toLocaleDateString()}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={row.stage}>{row.stage.replace("_", " ")}</Badge>
                  {row.missing_item_count > 0 && (
                    <Badge variant="incomplete" className="text-[10px]">
                      {row.missing_item_count} open
                    </Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 gap-1 px-2"
                onClick={() => setOpenId(expanded ? null : row.id)}
                aria-expanded={expanded}
              >
                {expanded ? (
                  <ChevronDown className="h-4 w-4" aria-hidden />
                ) : (
                  <ChevronRight className="h-4 w-4" aria-hidden />
                )}
                Status timeline ({events.length})
              </Button>

              {expanded && (
                <ol className={cn("relative space-y-4 border-l pl-6", events.length === 0 && "hidden")}>
                  {events.map((event, i) => (
                    <li key={`${event.event_type}-${event.event_at}-${i}`} className="relative">
                      <span className="absolute -left-[29px] top-1 h-2.5 w-2.5 rounded-full bg-primary" />
                      <p className="text-sm font-medium">{EVENT_LABEL[event.event_type]}</p>
                      <time className="text-xs text-muted-foreground" dateTime={event.event_at}>
                        {new Date(event.event_at).toLocaleString()}
                      </time>
                      {eventDetail(event) && (
                        <p className="mt-0.5 text-sm text-muted-foreground">{eventDetail(event)}</p>
                      )}
                    </li>
                  ))}
                </ol>
              )}

              {expanded && events.length === 0 && (
                <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
