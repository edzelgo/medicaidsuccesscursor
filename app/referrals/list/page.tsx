import Link from "next/link";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { ReferralList } from "./referral-list";

export const metadata = { title: "My Referrals" };

export default async function ReferralListPage() {
  const supabase = await createClient();

  const [{ data: referrals }, { data: timeline }] = await Promise.all([
    supabase.from("referral_case_view").select("*").order("updated_at", { ascending: false }),
    supabase
      .from("referral_case_timeline")
      .select("*")
      .order("event_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">My referrals</h1>
          <p className="text-muted-foreground">
            Stage and activity counts — expand a case for its timeline.
          </p>
        </div>
        <Button asChild>
          <Link href="/referrals/new">New referral</Link>
        </Button>
      </div>

      <ReferralList referrals={referrals ?? []} timeline={timeline ?? []} />
    </div>
  );
}
