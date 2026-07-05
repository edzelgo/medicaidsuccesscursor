import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import type { CaseStatus, Json } from "@/lib/supabase/types";

const STATUS_COPY: Record<CaseStatus, string> = {
  new: "We received your application and are getting it ready.",
  incomplete: "A few items are still needed to move forward.",
  in_review: "Your application is complete and under review.",
  approved: "Great news — your application has been approved internally.",
  submitted: "Your application has been submitted to the state.",
  won: "Your Medicaid application was approved. You're all set!",
  lost: "This application was closed. Contact us if circumstances changed.",
  stale: "We haven't heard from you in a while — pick up where you left off.",
};

interface MissingItem {
  field_key: string;
  field_label: string;
  field_type: string;
}

function missingItemsFrom(metadata: Json): MissingItem[] {
  if (typeof metadata !== "object" || metadata === null || Array.isArray(metadata)) return [];
  const completeness = (metadata as Record<string, Json | undefined>)["completeness"];
  if (typeof completeness !== "object" || completeness === null || Array.isArray(completeness))
    return [];
  const items = (completeness as Record<string, Json | undefined>)["missing_items"];
  return Array.isArray(items) ? (items as unknown as MissingItem[]) : [];
}

export default async function PortalDashboard() {
  const { userId, profile } = await requireRole("client");
  const supabase = await createClient();

  const { data: caseRow } = await supabase
    .from("cases")
    .select("*")
    .eq("customer_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const missing = caseRow ? missingItemsFrom(caseRow.metadata) : [];

  let unreadMessages = 0;
  if (caseRow) {
    const { count } = await supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("case_id", caseRow.id)
      .neq("sender_id", userId)
      .is("read_at", null);
    unreadMessages = count ?? 0;
  }

  const firstName = profile.full_name?.split(" ")[0] ?? "there";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Hi {firstName}</h1>
        <p className="text-muted-foreground">Here&apos;s where your application stands.</p>
      </div>

      {caseRow ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Application {caseRow.case_ref}</CardTitle>
              <Badge variant={caseRow.status}>{caseRow.status.replace("_", " ")}</Badge>
            </div>
            <CardDescription>{STATUS_COPY[caseRow.status]}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            {missing.length > 0 && (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-900">
                  {missing.length} item{missing.length === 1 ? "" : "s"} still needed
                </p>
                <ul className="mt-2 space-y-1 text-sm text-amber-800">
                  {missing.map((item) => (
                    <li key={item.field_key}>☐ {item.field_label}</li>
                  ))}
                </ul>
              </div>
            )}
            <Link
              href={
                missing.length > 0
                  ? `/portal/application?missing=${missing.map((m) => m.field_key).join(",")}`
                  : "/portal/application"
              }
              className={buttonVariants()}
            >
              {missing.length > 0 ? "Complete my application" : "View my application"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            {unreadMessages > 0 && (
              <Link href="/portal/messages" className={buttonVariants({ variant: "outline" })}>
                {unreadMessages} new message{unreadMessages === 1 ? "" : "s"}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Start your application</CardTitle>
            <CardDescription>
              You haven&apos;t started an application yet. It takes about 10 minutes and saves as
              you go.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/portal/application" className={buttonVariants()}>
              Begin application
              <ArrowRight className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
