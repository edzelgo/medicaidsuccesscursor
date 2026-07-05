import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/roles";
import {
  agentPerformance,
  avgDaysToComplete,
  completionRate,
  dropOffByField,
  emailOpenRate,
  referralLeaderboard,
} from "@/lib/crm/reports";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Reports" };

export default async function AdminReportsPage() {
  await requireRole("admin");
  const supabase = await createClient();

  const [{ data: cases }, { data: checks }, { data: emails }, { data: profiles }] =
    await Promise.all([
      supabase.from("cases").select("*"),
      supabase.from("application_checks").select("*").order("checked_at", { ascending: false }).limit(500),
      supabase.from("email_notifications").select("*"),
      supabase.from("profiles").select("id, full_name, role"),
    ]);

  const allCases = cases ?? [];
  const nameMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name]));

  const rate = completionRate(allCases);
  const avgDays = avgDaysToComplete(allCases);
  const dropOff = dropOffByField(checks ?? []);
  const openRate = emailOpenRate(emails ?? []);
  const referrals = referralLeaderboard(allCases, nameMap);
  const agents = agentPerformance(allCases, nameMap);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-muted-foreground">
          Completion rate, drop-off by field, email opens, referral leaderboard, and agent
          performance.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Completion rate</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{rate}%</p>
            <p className="text-xs text-muted-foreground">Cases reaching review or beyond</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Avg time to complete</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{avgDays ?? "—"}</p>
            <p className="text-xs text-muted-foreground">Days from intake to approved/submitted/won</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Email open rate</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{openRate}%</p>
            <p className="text-xs text-muted-foreground">Opened / delivered notifications</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total cases</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{allCases.length}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Drop-off by field</CardTitle>
            <CardDescription>Which missing item appears most in failed checks</CardDescription>
          </CardHeader>
          <CardContent>
            {dropOff.length === 0 ? (
              <p className="text-sm text-muted-foreground">No failed checks in the sample yet.</p>
            ) : (
              <ul className="space-y-2">
                {dropOff.map((row) => (
                  <li key={row.fieldKey} className="flex items-center justify-between text-sm">
                    <span>{row.fieldLabel}</span>
                    <span className="font-mono font-semibold">{row.count}×</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Referral leaderboard</CardTitle>
            <CardDescription>Referrals by volume and conversions</CardDescription>
          </CardHeader>
          <CardContent>
            {referrals.length === 0 ? (
              <p className="text-sm text-muted-foreground">No referral-sourced cases yet.</p>
            ) : (
              <ul className="space-y-2">
                {referrals.map((r) => (
                  <li key={r.id} className="flex items-center justify-between text-sm">
                    <span>{r.name}</span>
                    <span className="text-muted-foreground">
                      {r.won} won / {r.total} total
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Agent performance</CardTitle>
            <CardDescription>Active caseload and wins by assigned agent</CardDescription>
          </CardHeader>
          <CardContent>
            {agents.length === 0 ? (
              <p className="text-sm text-muted-foreground">No assigned agents yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                      <th className="pb-2 pr-4">Agent</th>
                      <th className="pb-2 pr-4">Active cases</th>
                      <th className="pb-2">Won</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agents.map((a) => (
                      <tr key={a.id} className="border-b last:border-0">
                        <td className="py-2 pr-4 font-medium">{a.name}</td>
                        <td className="py-2 pr-4">{a.active}</td>
                        <td className="py-2">{a.won}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
