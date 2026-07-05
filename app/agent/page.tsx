import Link from "next/link";
import { AlarmClock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

const PRIORITY_RANK = { urgent: 0, high: 1, normal: 2, low: 3 } as const;
const H48 = 48 * 60 * 60 * 1000;

export default async function AgentQueue() {
  const { userId } = await requireRole("agent", "admin");
  const supabase = await createClient();

  const { data: cases } = await supabase
    .from("cases")
    .select("*")
    .eq("assigned_agent_id", userId)
    .not("status", "in", "(won,lost)")
    .order("updated_at", { ascending: false });

  const clientIds = (cases ?? [])
    .map((c) => c.customer_id)
    .filter((v): v is string => v !== null);
  const { data: clients } = clientIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", clientIds)
    : { data: [] as Array<{ id: string; full_name: string | null }> };

  const clientName = (id: string | null) =>
    clients?.find((c) => c.id === id)?.full_name ?? "—";

  const sorted = (cases ?? []).sort(
    (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority],
  );
  const now = Date.now();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My queue</h1>
        <p className="text-muted-foreground">
          {sorted.length} active case{sorted.length === 1 ? "" : "s"}, sorted by priority.
        </p>
      </div>

      {sorted.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Queue is clear</CardTitle>
            <CardDescription>No active cases are assigned to you right now.</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="space-y-3">
          {sorted.map((c) => {
            const needsFollowup =
              ["incomplete", "stale"].includes(c.status) &&
              now - new Date(c.updated_at).getTime() >= H48;
            return (
              <Link key={c.id} href={`/agent/cases/${c.id}`} className="block">
                <Card className="transition-shadow hover:shadow-md">
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-sm font-semibold">{c.case_ref}</span>
                      <span className="text-sm">{clientName(c.customer_id)}</span>
                      <Badge variant={c.status}>{c.status.replace("_", " ")}</Badge>
                      {c.priority !== "normal" && (
                        <Badge variant="outline" className="capitalize">
                          {c.priority}
                        </Badge>
                      )}
                      {needsFollowup && (
                        <Badge variant="stale" className="flex items-center gap-1">
                          <AlarmClock className="h-3 w-3" aria-hidden /> follow up
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      Updated {new Date(c.updated_at).toLocaleDateString()}
                    </span>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
