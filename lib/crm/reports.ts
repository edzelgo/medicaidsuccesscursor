import type { Database, Json } from "@/lib/supabase/types";

type CheckRow = Database["public"]["Tables"]["application_checks"]["Row"];
type EmailRow = Database["public"]["Tables"]["email_notifications"]["Row"];
type CaseRow = Database["public"]["Tables"]["cases"]["Row"];

export interface FieldDropOff {
  fieldKey: string;
  fieldLabel: string;
  count: number;
}

export function completionRate(cases: CaseRow[]): number {
  const submitted = cases.filter((c) =>
    ["in_review", "approved", "submitted", "won"].includes(c.status),
  ).length;
  const total = cases.filter((c) => !["new"].includes(c.status)).length;
  return total === 0 ? 0 : Math.round((submitted / total) * 100);
}

export function avgDaysToComplete(cases: CaseRow[]): number | null {
  const done = cases.filter((c) => ["won", "submitted", "approved"].includes(c.status));
  if (done.length === 0) return null;
  const totalDays = done.reduce((sum, c) => {
    const days = (new Date(c.updated_at).getTime() - new Date(c.created_at).getTime()) / 86_400_000;
    return sum + days;
  }, 0);
  return Math.round((totalDays / done.length) * 10) / 10;
}

export function dropOffByField(checks: CheckRow[]): FieldDropOff[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const check of checks) {
    if (check.is_complete || !Array.isArray(check.missing_items)) continue;
    for (const item of check.missing_items as Array<{ field_key?: string; field_label?: string }>) {
      const key = item.field_key ?? "unknown";
      const label = item.field_label ?? key;
      const prev = counts.get(key);
      counts.set(key, { label, count: (prev?.count ?? 0) + 1 });
    }
  }
  return [...counts.entries()]
    .map(([fieldKey, v]) => ({ fieldKey, fieldLabel: v.label, count: v.count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
}

export function emailOpenRate(emails: EmailRow[]): number {
  const sentLike = emails.filter((e) => ["sent", "opened"].includes(e.status));
  if (sentLike.length === 0) return 0;
  const opened = emails.filter((e) => e.status === "opened").length;
  return Math.round((opened / sentLike.length) * 100);
}

export interface ReferralLeaderboardRow {
  id: string;
  name: string;
  total: number;
  won: number;
}

export function referralLeaderboard(
  cases: CaseRow[],
  names: Map<string, string | null>,
): ReferralLeaderboardRow[] {
  const byReferral = new Map<string, { total: number; won: number }>();
  for (const c of cases) {
    if (!c.referral_source_id) continue;
    const prev = byReferral.get(c.referral_source_id) ?? { total: 0, won: 0 };
    prev.total++;
    if (c.status === "won") prev.won++;
    byReferral.set(c.referral_source_id, prev);
  }
  return [...byReferral.entries()]
    .map(([id, stats]) => ({
      id,
      name: names.get(id) ?? "Partner",
      total: stats.total,
      won: stats.won,
    }))
    .sort((a, b) => b.won - a.won || b.total - a.total);
}

export interface AgentPerformanceRow {
  id: string;
  name: string;
  active: number;
  won: number;
}

export function agentPerformance(
  cases: CaseRow[],
  names: Map<string, string | null>,
): AgentPerformanceRow[] {
  const byAgent = new Map<string, { active: number; won: number }>();
  for (const c of cases) {
    if (!c.assigned_agent_id) continue;
    const prev = byAgent.get(c.assigned_agent_id) ?? { active: 0, won: 0 };
    if (!["won", "lost"].includes(c.status)) prev.active++;
    if (c.status === "won") prev.won++;
    byAgent.set(c.assigned_agent_id, prev);
  }
  return [...byAgent.entries()]
    .map(([id, stats]) => ({
      id,
      name: names.get(id) ?? "Agent",
      active: stats.active,
      won: stats.won,
    }))
    .sort((a, b) => b.won - a.won || b.active - a.active);
}

export function settingsRecord(settings: Json): Record<string, Json> {
  return typeof settings === "object" && settings !== null && !Array.isArray(settings)
    ? (settings as Record<string, Json>)
    : {};
}
