import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { TeamPanel } from "./team-panel";

export const metadata = { title: "Team" };

export default async function AdminTeamPage() {
  await requireRole("admin");
  const supabase = await createClient();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .in("role", ["admin", "agent"])
    .order("full_name");

  const { data: pendingPartners } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "referral")
    .eq("is_approved", false)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Team</h1>
        <p className="text-muted-foreground">Invite and manage agents and admins.</p>
      </div>
      <TeamPanel team={profiles ?? []} pendingPartners={pendingPartners ?? []} />
    </div>
  );
}
