import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CaseSummarizer } from "@/components/crm/case-summarizer";
import { CaseTimeline } from "@/components/crm/case-timeline";
import { CompletenessWidget } from "@/components/crm/completeness-widget";
import { requireRole } from "@/lib/auth/roles";
import { evaluateChecklist } from "@/lib/crm/completeness";
import { buildTimelineEvents } from "@/lib/crm/timeline-events";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/types";
import {
  AgentSelect,
  MarkExceptionForm,
  ResendReminderButton,
  StageSelect,
  TagsEditor,
} from "./panels";

export const metadata = { title: "Case Record" };

function metaRecord(metadata: Json): Record<string, Json> {
  return typeof metadata === "object" && metadata !== null && !Array.isArray(metadata)
    ? (metadata as Record<string, Json>)
    : {};
}

export default async function AdminCaseRecordPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireRole("admin");
  const supabase = await createClient();

  const { data: caseRow } = await supabase.from("cases").select("*").eq("id", id).maybeSingle();
  if (!caseRow) notFound();

  const [
    { data: requirements },
    { data: documents },
    { data: checks },
    { data: emails },
    { data: notes },
    { data: agents },
    { data: people },
  ] = await Promise.all([
    supabase
      .from("application_requirements")
      .select("*")
      .eq("applies_to_role", "client")
      .order("sort_order"),
    supabase.from("documents").select("*").eq("case_id", id).order("created_at", { ascending: false }),
    supabase
      .from("application_checks")
      .select("*")
      .eq("case_id", id)
      .order("checked_at", { ascending: false })
      .limit(50),
    supabase
      .from("email_notifications")
      .select("*")
      .eq("case_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("case_notes")
      .select("*")
      .eq("case_id", id)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("profiles").select("id, full_name").in("role", ["agent", "admin"]),
    supabase.from("profiles").select("id, full_name, phone, role"),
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

  // Resend lock: latest incomplete_client email inside the 24h window.
  const lastClientReminder = (emails ?? []).find(
    (e) => e.template_key === "incomplete_client" && e.status !== "failed",
  );
  const lockedUntil =
    lastClientReminder &&
    Date.now() - new Date(lastClientReminder.created_at).getTime() < 24 * 60 * 60 * 1000
      ? new Date(
          new Date(lastClientReminder.created_at).getTime() + 24 * 60 * 60 * 1000,
        ).toISOString()
      : null;

  const meta = metaRecord(caseRow.metadata);
  const exception = meta["completeness_exception"];
  const exceptionReason =
    typeof exception === "object" && exception !== null && !Array.isArray(exception)
      ? String((exception as Record<string, Json>)["reason"] ?? "")
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/admin/pipeline"
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden /> Pipeline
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
        {/* Left — profile card */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Client</p>
                <p className="font-medium">{client?.full_name ?? "—"}</p>
                {client?.phone && <p className="text-muted-foreground">{client.phone}</p>}
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Referral source</p>
                <p>{referral?.full_name ?? "Direct"}</p>
              </div>
              <AgentSelect
                caseId={caseRow.id}
                currentAgentId={caseRow.assigned_agent_id}
                agents={agents ?? []}
              />
              <StageSelect caseId={caseRow.id} status={caseRow.status} />
              <TagsEditor caseId={caseRow.id} tags={caseRow.tags} />
            </CardContent>
          </Card>
        </div>

        {/* Center — activity timeline */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Activity timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <CaseTimeline events={events} />
          </CardContent>
        </Card>

        {/* Right — live completeness */}
        <div className="space-y-6">
          <CompletenessWidget
            checklist={checklist}
            actions={
              <div className="space-y-2">
                <ResendReminderButton caseId={caseRow.id} lockedUntil={lockedUntil} />
                <MarkExceptionForm caseId={caseRow.id} existingReason={exceptionReason || null} />
              </div>
            }
          />
          <CaseSummarizer caseId={caseRow.id} />
        </div>
      </div>
    </div>
  );
}
