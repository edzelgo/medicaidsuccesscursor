import Link from "next/link";
import { UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import type { CaseStatus } from "@/lib/supabase/types";
const STAGE_ORDER: CaseStatus[] = [
  "new",
  "incomplete",
  "in_review",
  "approved",
  "submitted",
  "won",
  "lost",
  "stale",
];

export default async function ReferralsDashboard() {
  const { profile } = await requireRole("referral");
  const supabase = await createClient();

  // referral_case_view is the partner's only window into cases:
  // stage + counts, never content.
  const { data: referrals } = await supabase.from("referral_case_view").select("*");

  const byStage = new Map<CaseStatus, number>();
  for (const row of referrals ?? []) {
    byStage.set(row.stage, (byStage.get(row.stage) ?? 0) + 1);
  }
  const total = referrals?.length ?? 0;
  const won = byStage.get("won") ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Referral dashboard</h1>
          <p className="text-muted-foreground">
            {profile.full_name} — {total} referral{total === 1 ? "" : "s"},{" "}
            {total > 0 ? Math.round((won / total) * 100) : 0}% converted
          </p>
        </div>
        <Button asChild>
          <Link href="/referrals/new">
            <UserPlus className="mr-2 h-4 w-4" aria-hidden />
            Submit referral
          </Link>
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STAGE_ORDER.map((stage) => (
          <Card key={stage}>
            <CardHeader className="pb-2">
              <Badge variant={stage} className="w-fit">
                {stage.replace("_", " ")}
              </Badge>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{byStage.get(stage) ?? 0}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {total === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>No referrals yet</CardTitle>
            <CardDescription>
              Submit your first referral and we&apos;ll take it from there — you&apos;ll see its
              stage update here in real time.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/referrals/new">Submit your first referral</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {total > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>Latest stage updates across your referrals.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {[...(referrals ?? [])]
              .sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1))
              .slice(0, 5)
              .map((row) => (
                <div
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
                >
                  <span className="font-mono">{row.case_ref}</span>
                  <Badge variant={row.stage}>{row.stage.replace("_", " ")}</Badge>
                </div>
              ))}
            <Button asChild variant="outline" size="sm" className="mt-2">
              <Link href="/referrals/list">View all referrals</Link>
            </Button>
          </CardContent>
        </Card>
      )}    </div>
  );
}
