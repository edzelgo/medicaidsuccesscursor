import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { AutomationsFeed } from "./automations-feed";

export const metadata = { title: "Automations" };

export default async function AdminAutomationsPage() {
  await requireRole("admin");
  const supabase = await createClient();

  const { data: events } = await supabase
    .from("automation_events")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Automations</h1>
        <p className="text-muted-foreground">
          Read-only feed of automation events — your ops debugging surface and a client-facing
          &quot;look how much the system does&quot; screen.
        </p>
      </div>
      <AutomationsFeed events={events ?? []} />
    </div>
  );
}
