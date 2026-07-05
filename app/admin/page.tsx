import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import type { CaseStatus } from "@/lib/supabase/types";

const ACTIVE_STATUSES: CaseStatus[] = ["new", "incomplete", "in_review", "approved", "submitted"];
const FUNNEL: CaseStatus[] = [
  "new",
  "incomplete",
  "in_review",
  "approved",
  "submitted",
  "won",
  "lost",
  "stale",
];

export default async function AdminDashboard() {
  await requireRole("admin");
  const supabase = await createClient();

  const [{ data: cases }, { count: chatHandoffs }, { count: pendingExtractions }] =
    await Promise.all([
      supabase.from("cases").select("id, status, created_at, updated_at"),
      supabase
        .from("chat_conversations")
        .select("id", { count: "exact", head: true })
        .eq("needs_human", true),
      supabase
        .from("documents")
        .select("id", { count: "exact", head: true })
        .eq("review_status", "pending")
        .not("ai_extraction", "is", null),
    ]);
  const all = cases ?? [];

  const byStage = new Map<CaseStatus, number>();
  for (const c of all) byStage.set(c.status, (byStage.get(c.status) ?? 0) + 1);

  const active = all.filter((c) => ACTIVE_STATUSES.includes(c.status)).length;
  const won = byStage.get("won") ?? 0;
  const closed = won + (byStage.get("lost") ?? 0);
  const completionRate = closed > 0 ? Math.round((won / closed) * 100) : 0;
  const revenueReady = (byStage.get("approved") ?? 0) + (byStage.get("submitted") ?? 0);
  const maxCount = Math.max(1, ...FUNNEL.map((s) => byStage.get(s) ?? 0));

  const kpis = [
    { label: "Active cases", value: active },
    { label: "Completion rate", value: `${completionRate}%` },
    { label: "Revenue-ready", value: revenueReady },
    { label: "Chat handoffs", value: chatHandoffs ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Organization overview at a glance.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardHeader className="pb-2">
              <CardDescription>{kpi.label}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{kpi.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stage funnel</CardTitle>
          <CardDescription>Cases by pipeline stage.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {FUNNEL.map((stage) => {
            const count = byStage.get(stage) ?? 0;
            return (
              <div key={stage} className="flex items-center gap-3">
                <Badge variant={stage} className="w-28 justify-center">
                  {stage.replace("_", " ")}
                </Badge>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                </div>
                <span className="w-8 text-right text-sm font-medium">{count}</span>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {(pendingExtractions ?? 0) > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>AI review queue</CardTitle>
            <CardDescription>
              {pendingExtractions} document extraction{pendingExtractions === 1 ? "" : "s"} awaiting
              human approval — nothing auto-approves.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/admin/documents" className="text-sm font-medium text-primary hover:underline">
              Open documents queue →
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Avg time-to-complete + recent activity feed land with the
          reports tab in Phase 8. */}
    </div>
  );
}
