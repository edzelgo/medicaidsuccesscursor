"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Kanban, Table2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useActionToast } from "@/components/shared/use-action-toast";
import { cn } from "@/lib/utils";
import type { CasePriority, CaseStatus } from "@/lib/supabase/types";
import { bulkUpdateCases, updateCaseStage } from "../actions";

export interface PipelineCase {
  id: string;
  caseRef: string;
  status: CaseStatus;
  priority: CasePriority;
  clientName: string | null;
  agentName: string | null;
  tags: string[];
  updatedAt: string;
}

const STAGES: CaseStatus[] = [
  "new",
  "incomplete",
  "in_review",
  "approved",
  "submitted",
  "won",
  "lost",
  "stale",
];

const STAGE_TOP: Record<CaseStatus, string> = {
  new: "border-t-slate-400",
  incomplete: "border-t-amber-400",
  in_review: "border-t-blue-400",
  approved: "border-t-green-500",
  submitted: "border-t-violet-500",
  won: "border-t-emerald-500",
  lost: "border-t-gray-400",
  stale: "border-t-red-500",
};

const FILTERS_KEY = "ms-pipeline-filters";

interface Filters {
  search: string;
  status: CaseStatus | "all";
  priority: CasePriority | "all";
}

const selectClass =
  "h-9 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function PipelineBoard({ cases: initial }: { cases: PipelineCase[] }) {
  const [view, setView] = useState<"kanban" | "table">("kanban");
  const [cases, setCases] = useState(initial);
  const [filters, setFilters] = useState<Filters>({ search: "", status: "all", priority: "all" });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropStage, setDropStage] = useState<CaseStatus | null>(null);
  const [, startTransition] = useTransition();
  const { show, node } = useActionToast();

  // Saved filters — restored per browser.
  useEffect(() => {
    setCases(initial);
  }, [initial]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(FILTERS_KEY);
      if (raw) setFilters(JSON.parse(raw) as Filters);
    } catch {
      /* corrupted local state — start fresh */
    }
  }, []);
  useEffect(() => {
    localStorage.setItem(FILTERS_KEY, JSON.stringify(filters));
  }, [filters]);

  const filtered = useMemo(() => {
    const q = filters.search.toLowerCase();
    return cases.filter((c) => {
      if (filters.status !== "all" && c.status !== filters.status) return false;
      if (filters.priority !== "all" && c.priority !== filters.priority) return false;
      if (
        q &&
        !c.caseRef.toLowerCase().includes(q) &&
        !(c.clientName ?? "").toLowerCase().includes(q) &&
        !c.tags.some((t) => t.includes(q))
      )
        return false;
      return true;
    });
  }, [cases, filters]);

  function moveCase(caseId: string, target: CaseStatus) {
    const current = cases.find((c) => c.id === caseId);
    if (!current || current.status === target) return;
    const previous = current.status;

    // Optimistic move; revert if the guard blocks it.
    setCases((prev) => prev.map((c) => (c.id === caseId ? { ...c, status: target } : c)));
    startTransition(async () => {
      const result = await updateCaseStage({ caseId, status: target });
      show(result);
      if (!result.ok) {
        setCases((prev) => prev.map((c) => (c.id === caseId ? { ...c, status: previous } : c)));
      }
    });
  }

  function runBulk(update: { status?: CaseStatus; priority?: CasePriority }) {
    const ids = [...selected];
    startTransition(async () => {
      const result = await bulkUpdateCases({ caseIds: ids, ...update });
      show(result);
      if (result.ok) {
        setSelected(new Set());
        if (update.status) {
          // Server skipped guarded cases; a refresh reconciles exactly.
          window.location.reload();
        }
      }
    });
  }

  return (
    <div className="space-y-4">
      {node}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-md border">
          <button
            type="button"
            onClick={() => setView("kanban")}
            aria-pressed={view === "kanban"}
            className={cn(
              "flex items-center gap-1.5 rounded-l-md px-3 py-1.5 text-sm",
              view === "kanban" ? "bg-primary text-primary-foreground" : "hover:bg-secondary",
            )}
          >
            <Kanban className="h-4 w-4" aria-hidden /> Kanban
          </button>
          <button
            type="button"
            onClick={() => setView("table")}
            aria-pressed={view === "table"}
            className={cn(
              "flex items-center gap-1.5 rounded-r-md px-3 py-1.5 text-sm",
              view === "table" ? "bg-primary text-primary-foreground" : "hover:bg-secondary",
            )}
          >
            <Table2 className="h-4 w-4" aria-hidden /> Table
          </button>
        </div>

        <Input
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          placeholder="Search ref, client, tag…"
          className="h-9 w-56"
          aria-label="Search cases"
        />
        <select
          aria-label="Filter by stage"
          className={selectClass}
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as Filters["status"] }))}
        >
          <option value="all">All stages</option>
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {s.replace("_", " ")}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by priority"
          className={selectClass}
          value={filters.priority}
          onChange={(e) =>
            setFilters((f) => ({ ...f, priority: e.target.value as Filters["priority"] }))
          }
        >
          <option value="all">All priorities</option>
          {(["urgent", "high", "normal", "low"] as const).map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <span className="text-sm text-muted-foreground">
          {filtered.length} of {cases.length} cases
        </span>
      </div>

      {/* Bulk bar (table view) */}
      {view === "table" && selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-md border bg-slate-100 px-4 py-2">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <select
            aria-label="Bulk set stage"
            className={selectClass}
            defaultValue=""
            onChange={(e) => e.target.value && runBulk({ status: e.target.value as CaseStatus })}
          >
            <option value="" disabled>
              Set stage…
            </option>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </select>
          <select
            aria-label="Bulk set priority"
            className={selectClass}
            defaultValue=""
            onChange={(e) =>
              e.target.value && runBulk({ priority: e.target.value as CasePriority })
            }
          >
            <option value="" disabled>
              Set priority…
            </option>
            {(["urgent", "high", "normal", "low"] as const).map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </div>
      )}

      {view === "kanban" ? (
        <div className="flex gap-4 overflow-x-auto pb-4 max-md:flex-col max-md:overflow-visible">
          {STAGES.map((stage) => {
            const items = filtered.filter((c) => c.status === stage);
            const column = (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropStage(stage);
                }}
                onDragLeave={() => setDropStage((s) => (s === stage ? null : s))}
                onDrop={(e) => {
                  e.preventDefault();
                  setDropStage(null);
                  if (dragId) moveCase(dragId, stage);
                  setDragId(null);
                }}
                className={cn(
                  "flex w-64 shrink-0 flex-col rounded-lg border border-t-4 bg-slate-100/60 max-md:w-full max-md:border-t-0",
                  STAGE_TOP[stage],
                  dropStage === stage && "ring-2 ring-primary/50",
                )}
              >
                <div className="flex items-center justify-between px-3 py-2 max-md:hidden">
                  <Badge variant={stage}>{stage.replace("_", " ")}</Badge>
                  <span className="text-xs font-medium text-muted-foreground">{items.length}</span>
                </div>
                <div className="flex flex-1 flex-col gap-2 px-2 pb-2">
                  {items.length === 0 && (
                    <p className="rounded-md border border-dashed p-3 text-center text-xs text-muted-foreground">
                      Empty
                    </p>
                  )}
                  {items.map((c) => (
                    <div
                      key={c.id}
                      draggable
                      onDragStart={() => setDragId(c.id)}
                      onDragEnd={() => setDragId(null)}
                      className={cn(
                        "cursor-grab rounded-md border bg-card p-3 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing max-md:cursor-default",
                        dragId === c.id && "opacity-50",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={`/admin/cases/${c.id}`}
                          className="font-mono text-xs font-semibold text-primary hover:underline"
                        >
                          {c.caseRef}
                        </Link>
                        {c.priority !== "normal" && (
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {c.priority}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 truncate text-sm">{c.clientName ?? "—"}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {c.agentName ? `Agent: ${c.agentName}` : "Unassigned"}
                      </p>
                      {c.tags.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {c.tags.map((t) => (
                            <span
                              key={t}
                              className="rounded bg-secondary px-1.5 py-0.5 text-[10px] text-secondary-foreground"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );

            return (
              <details
                key={stage}
                className="group max-md:rounded-lg max-md:border md:contents"
                open={items.length > 0}
              >
                <summary
                  className={cn(
                    "flex cursor-pointer list-none items-center justify-between px-3 py-3 md:hidden [&::-webkit-details-marker]:hidden",
                    "border-t-4",
                    STAGE_TOP[stage],
                  )}
                >
                  <Badge variant={stage}>{stage.replace("_", " ")}</Badge>
                  <span className="text-xs font-medium text-muted-foreground">{items.length}</span>
                </summary>
                {column}
              </details>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-left text-xs uppercase text-muted-foreground">
                <th className="w-10 px-3 py-2">
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={selected.size === filtered.length && filtered.length > 0}
                    onChange={(e) =>
                      setSelected(e.target.checked ? new Set(filtered.map((c) => c.id)) : new Set())
                    }
                  />
                </th>
                <th className="px-3 py-2">Case</th>
                <th className="px-3 py-2">Client</th>
                <th className="px-3 py-2">Stage</th>
                <th className="px-3 py-2">Priority</th>
                <th className="px-3 py-2">Agent</th>
                <th className="px-3 py-2">Updated</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-b last:border-0 hover:bg-slate-50">
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      aria-label={`Select ${c.caseRef}`}
                      checked={selected.has(c.id)}
                      onChange={(e) => {
                        setSelected((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(c.id);
                          else next.delete(c.id);
                          return next;
                        });
                      }}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Link
                      href={`/admin/cases/${c.id}`}
                      className="font-mono font-semibold text-primary hover:underline"
                    >
                      {c.caseRef}
                    </Link>
                  </td>
                  <td className="px-3 py-2">{c.clientName ?? "—"}</td>
                  <td className="px-3 py-2">
                    <Badge variant={c.status}>{c.status.replace("_", " ")}</Badge>
                  </td>
                  <td className="px-3 py-2 capitalize">{c.priority}</td>
                  <td className="px-3 py-2">{c.agentName ?? "—"}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {new Date(c.updatedAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-10 text-center text-muted-foreground">
                    No cases match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
