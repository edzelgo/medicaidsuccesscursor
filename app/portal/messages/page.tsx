import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CaseMessageThread } from "@/components/messaging/case-message-thread";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Messages" };

export default async function MessagesPage() {
  const { userId } = await requireRole("client");
  const supabase = await createClient();

  const { data: caseRow } = await supabase
    .from("cases")
    .select("id, case_ref, assigned_agent_id")
    .eq("customer_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!caseRow) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Messages</h1>
          <p className="text-muted-foreground">Chat with your assigned specialist.</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>No application yet</CardTitle>
            <CardDescription>
              Start your application first — once it&apos;s in progress, you&apos;ll message your
              specialist here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/portal/application" className={buttonVariants()}>
              Begin application
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const [{ data: messages }, { data: agent }] = await Promise.all([
    supabase
      .from("messages")
      .select("*")
      .eq("case_id", caseRow.id)
      .order("created_at", { ascending: true }),
    caseRow.assigned_agent_id
      ? supabase
          .from("profiles")
          .select("full_name")
          .eq("id", caseRow.assigned_agent_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const agentName = agent?.full_name ?? "your specialist";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Messages</h1>
        <p className="text-muted-foreground">
          Case {caseRow.case_ref} — thread with {agentName}.
          {!caseRow.assigned_agent_id && " An agent will be assigned soon."}
        </p>
      </div>

      <CaseMessageThread
        caseId={caseRow.id}
        currentUserId={userId}
        counterpartyName={agentName}
        initialMessages={messages ?? []}
        emptyHint={
          caseRow.assigned_agent_id
            ? "Ask a question about your application — your agent typically replies within one business day."
            : "Your message will be seen once an agent is assigned to your case."
        }
      />
    </div>
  );
}
