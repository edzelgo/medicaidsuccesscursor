import Link from "next/link";
import { AlarmClock, Flame, PhoneCall } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Follow-ups" };

const H48 = 48 * 60 * 60 * 1000;
const D5 = 5 * 24 * 60 * 60 * 1000;

export default async function FollowupsPage() {
  const { userId } = await requireRole("agent", "admin");
  const supabase = await createClient();

  const cutoff = new Date(Date.now() - H48).toISOString();
  const { data: cases } = await supabase
    .from("cases")
    .select("*")
    .eq("assigned_agent_id", userId)
    .in("status", ["incomplete", "stale"])
    .lt("updated_at", cutoff)
    .order("updated_at");

  const clientIds = (cases ?? [])
    .map((c) => c.customer_id)
    .filter((v): v is string => v !== null);
  const { data: clients } = clientIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", clientIds)
    : { data: [] as Array<{ id: string; full_name: string | null }> };

  const clientName = (id: string | null) =>
    clients?.find((c) => c.id === id)?.full_name ?? "Unknown client";

  const now = Date.now();
  const overFiveDays = (cases ?? []).filter(
    (c) => now - new Date(c.updated_at).getTime() >= D5,
  );
  const over48h = (cases ?? []).filter((c) => now - new Date(c.updated_at).getTime() < D5);

  const daysStale = (updatedAt: string) =>
    Math.floor((now - new Date(updatedAt).getTime()) / (24 * 60 * 60 * 1000));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Follow-ups</h1>
        <p className="text-muted-foreground">
          Incomplete cases with no movement — sorted by how long they&apos;ve been waiting.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-red-700">
          <PhoneCall className="h-5 w-5" aria-hidden /> Call the client ({overFiveDays.length})
        </h2>
        <p className="text-sm text-muted-foreground">
          No response for 5+ days — emails aren&apos;t working, pick up the phone.
        </p>
        {overFiveDays.length === 0 ? (
          <p className="rounded-lg border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
            Nothing needs a call right now.
          </p>
        ) : (
          overFiveDays.map((c) => (
            <Link key={c.id} href={`/agent/cases/${c.id}`} className="block">
              <Card className="border-red-200 transition-shadow hover:shadow-md">
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <Flame className="h-4 w-4 text-red-500" aria-hidden />
                    <span className="font-mono text-sm font-semibold">{c.case_ref}</span>
                    <span className="text-sm">{clientName(c.customer_id)}</span>
                    <Badge variant={c.status}>{c.status.replace("_", " ")}</Badge>
                  </div>
                  <span className="text-xs font-medium text-red-700">
                    {daysStale(c.updated_at)} days without movement
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-amber-700">
          <AlarmClock className="h-5 w-5" aria-hidden /> Needs a nudge ({over48h.length})
        </h2>
        <p className="text-sm text-muted-foreground">
          48+ hours since the incomplete notice — consider a reminder from the case page.
        </p>
        {over48h.length === 0 ? (
          <p className="rounded-lg border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
            No cases waiting between 48 hours and 5 days.
          </p>
        ) : (
          over48h.map((c) => (
            <Link key={c.id} href={`/agent/cases/${c.id}`} className="block">
              <Card className="transition-shadow hover:shadow-md">
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-semibold">{c.case_ref}</span>
                    <span className="text-sm">{clientName(c.customer_id)}</span>
                    <Badge variant={c.status}>{c.status.replace("_", " ")}</Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {daysStale(c.updated_at)} day(s) without movement
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">How escalation works</CardTitle>
          <CardDescription>
            T+48h: client gets reminder #2 and the case appears under &quot;Needs a nudge.&quot;
            T+5d: it moves to the call list with urgent priority. T+14d: the daily cron moves it
            to Stale and the referral partner gets a soft status email. See{" "}
            <code className="rounded bg-muted px-1 text-xs">docs/make-com-automation.md</code> for
            scheduling.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
