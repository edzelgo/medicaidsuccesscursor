import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CaseMessageThread } from "@/components/messaging/case-message-thread";
import { CaseSummarizer } from "@/components/crm/case-summarizer";
import { CaseTimeline } from "@/components/crm/case-timeline";
import { CompletenessWidget } from "@/components/crm/completeness-widget";
import { requireRole } from "@/lib/auth/roles";
import { evaluateChecklist } from "@/lib/crm/completeness";
import { buildTimelineEvents } from "@/lib/crm/timeline-events";
import { createClient } from "@/lib/supabase/server";
import { DocReviewButtons, NoteForm, RequestDocsButton, StageControls } from "./controls";

export const metadata = { title: "Case Detail" };

export default async function AgentCaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { userId } = await requireRole("agent", "admin");
  const supabase = await createClient();

  const { data: caseRow } = await supabase.from("cases").select("*").eq("id", id).maybeSingle();
  if (!caseRow) notFound();

  const [
    { data: requirements },
    { data: documents },
    { data: checks },
    { data: emails },
    { data: notes },
    { data: threadMessages },
    { data: people },
  ] = await Promise.all([
    supabase
      .from("application_requirements")
      .select("*")
      .eq("applies_to_role", "client")
      .order("sort_order"),
    supabase
      .from("documents")
      .select("*")
      .eq("case_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("application_checks")
      .select("*")
      .eq("case_id", id)
      .order("checked_at", { ascending: false })
      .limit(25),
    supabase
      .from("email_notifications")
      .select("*")
      .eq("case_id", id)
      .order("created_at", { ascending: false })
      .limit(25),
    supabase
      .from("case_notes")
      .select("*")
      .eq("case_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("messages")
      .select("*")
      .eq("case_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("profiles")
      .select("id, full_name, phone, role")
      .in(
        "id",
        [caseRow.customer_id, caseRow.referral_source_id, caseRow.assigned_agent_id].filter(
          (v): v is string => v !== null,
        ),
      ),
  ]);

  const person = (pid: string | null) => people?.find((p) => p.id === pid);
  const client = person(caseRow.customer_id);
  const referral = person(caseRow.referral_source_id);

  const checklist = evaluateChecklist(requirements ?? [], caseRow.metadata, documents ?? []);

  const events = buildTimelineEvents({
    checks: checks ?? [],
    emails: emails ?? [],
    notes: notes ?? [],
    documents: documents ?? [],
    people: people ?? [],
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/agent"
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden /> Queue
        </Link>
        <h1 className="font-mono text-xl font-bold">{caseRow.case_ref}</h1>
        <Badge variant={caseRow.status}>{caseRow.status.replace("_", " ")}</Badge>
        {caseRow.priority !== "normal" && (
          <Badge variant="outline" className="capitalize">
            {caseRow.priority}
          </Badge>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: people + stage controls */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">People</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Client</p>
                <p className="font-medium">{client?.full_name ?? "—"}</p>
                {client?.phone && <p className="text-muted-foreground">{client.phone}</p>}
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Referral source</p>
                <p>{referral?.full_name ?? "Direct"}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Stage & priority</CardTitle>
            </CardHeader>
            <CardContent>
              <StageControls caseId={caseRow.id} status={caseRow.status} priority={caseRow.priority} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Documents</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(documents ?? []).length === 0 && (
                <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
              )}
              {(documents ?? []).map((doc) => (
                <div key={doc.id} className="space-y-2 rounded-md border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium capitalize">
                      {doc.doc_type.replace(/_/g, " ")}
                    </p>
                    <Badge
                      variant={
                        doc.review_status === "approved"
                          ? "approved"
                          : doc.review_status === "flagged"
                            ? "stale"
                            : "incomplete"
                      }
                    >
                      {doc.review_status}
                    </Badge>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {doc.storage_path.split("/").pop()}
                  </p>
                  {doc.ai_extraction !== null && (
                    <details className="text-xs">
                      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                        AI extraction
                      </summary>
                      <pre className="mt-1 overflow-x-auto rounded bg-slate-50 p-2">
                        {JSON.stringify(doc.ai_extraction, null, 2)}
                      </pre>
                    </details>
                  )}
                  <DocReviewButtons
                    caseId={caseRow.id}
                    documentId={doc.id}
                    current={doc.review_status}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Center: client thread + notes + timeline */}
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-base font-semibold">Client messages</h2>
            <CaseMessageThread
              caseId={caseRow.id}
              currentUserId={userId}
              counterpartyName={client?.full_name ?? "Client"}
              initialMessages={threadMessages ?? []}
            />
          </section>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Add note</CardTitle>
            </CardHeader>
            <CardContent>
              <NoteForm caseId={caseRow.id} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Activity timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <CaseTimeline events={events} />
            </CardContent>
          </Card>
        </div>

        {/* Right: live completeness */}
        <div className="space-y-6">
          <CompletenessWidget
            checklist={checklist}
            actions={<RequestDocsButton caseId={caseRow.id} />}
          />
          <CaseSummarizer caseId={caseRow.id} />
        </div>
      </div>
    </div>
  );
}
