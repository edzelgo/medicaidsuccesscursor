import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/roles";
import { ensureCase } from "../actions";
import { DocumentSlots } from "./document-slots";

export const metadata = { title: "Documents" };

export default async function DocumentsPage() {
  const { profile } = await requireRole("client");
  const caseRow = await ensureCase();
  const supabase = await createClient();

  const [{ data: requirements }, { data: documents }] = await Promise.all([
    supabase
      .from("application_requirements")
      .select("*")
      .eq("applies_to_role", "client")
      .eq("field_type", "document")
      .order("sort_order"),
    supabase
      .from("documents")
      .select("*")
      .eq("case_id", caseRow.id)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <div className="flex items-baseline justify-between">
          <h1 className="text-2xl font-bold">Documents</h1>
          <span className="font-mono text-sm text-muted-foreground">{caseRow.case_ref}</span>
        </div>
        <p className="text-muted-foreground">
          Upload each item below — photos from your phone work fine. We check every document as
          soon as it arrives.
        </p>
      </div>

      {(requirements ?? []).length === 0 ? (
        <div className="rounded-lg border border-dashed bg-card p-10 text-center">
          <p className="font-medium">No documents needed yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Finish your application first and we&apos;ll build your personalized checklist.
          </p>
          <Link href="/portal/application" className={`${buttonVariants()} mt-4`}>
            Go to my application
          </Link>
        </div>
      ) : (
        <DocumentSlots
          caseId={caseRow.id}
          orgId={profile.organization_id}
          requirements={requirements ?? []}
          documents={documents ?? []}
        />
      )}
    </div>
  );
}
