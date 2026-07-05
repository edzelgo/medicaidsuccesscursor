import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { EmailsOutbox } from "./emails-outbox";

export const metadata = { title: "Emails" };

export default async function AdminEmailsPage() {
  await requireRole("admin");
  const supabase = await createClient();

  const { data: emails } = await supabase
    .from("email_notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  const caseIds = [...new Set((emails ?? []).map((e) => e.case_id).filter(Boolean))] as string[];
  const { data: cases } = caseIds.length
    ? await supabase.from("cases").select("id, case_ref").in("id", caseIds)
    : { data: [] as Array<{ id: string; case_ref: string }> };

  const refByCase = new Map((cases ?? []).map((c) => [c.id, c.case_ref]));

  const rows = (emails ?? []).map((e) => ({
    ...e,
    case_ref: e.case_id ? (refByCase.get(e.case_id) ?? null) : null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Emails</h1>
        <p className="text-muted-foreground">
          Org-wide outbox — every notification, delivery status, and retry for failed sends.
        </p>
      </div>
      <EmailsOutbox emails={rows} />
    </div>
  );
}
