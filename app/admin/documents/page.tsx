import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { DocumentsQueue } from "./documents-queue";

export const metadata = { title: "Documents" };

export default async function AdminDocumentsPage() {
  await requireRole("admin");
  const supabase = await createClient();

  const { data: documents } = await supabase
    .from("documents")
    .select("*")
    .in("review_status", ["pending", "flagged"])
    .order("created_at", { ascending: false });

  const caseIds = [...new Set((documents ?? []).map((d) => d.case_id))];
  const { data: cases } = caseIds.length
    ? await supabase.from("cases").select("id, case_ref").in("id", caseIds)
    : { data: [] as Array<{ id: string; case_ref: string }> };

  const refByCase = new Map((cases ?? []).map((c) => [c.id, c.case_ref]));

  const rows = (documents ?? []).map((d) => ({
    ...d,
    case_ref: refByCase.get(d.case_id) ?? "—",
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Document review queue</h1>
        <p className="text-muted-foreground">
          Pending uploads and AI extractions awaiting human approval — nothing auto-approves.
        </p>
      </div>
      <DocumentsQueue documents={rows} />
    </div>
  );
}
