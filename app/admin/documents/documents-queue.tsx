"use client";

import { useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, Flag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/components/shared/use-action-toast";
import type { Database } from "@/lib/supabase/types";
import { adminReviewDocument } from "../crm-actions";

type DocRow = Database["public"]["Tables"]["documents"]["Row"] & {
  case_ref: string;
};

export function DocumentsQueue({ documents }: { documents: DocRow[] }) {
  const [, startTransition] = useTransition();
  const { show, node } = useActionToast();

  if (documents.length === 0) {
    return (
      <div className="rounded-lg border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">
        Review queue is clear — no pending documents or AI extractions awaiting approval.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {node}
      {documents.map((doc) => (
        <div key={doc.id} className="rounded-lg border bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/admin/cases/${doc.case_id}`}
                  className="font-mono text-sm font-semibold text-primary hover:underline"
                >
                  {doc.case_ref}
                </Link>
                <Badge variant="incomplete">{doc.review_status}</Badge>
              </div>
              <p className="mt-1 text-sm font-medium capitalize">
                {doc.doc_type.replace(/_/g, " ")}
              </p>
              <p className="text-xs text-muted-foreground">
                {doc.storage_path.split("/").pop()} ·{" "}
                {new Date(doc.created_at).toLocaleString()}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  startTransition(async () =>
                    show(await adminReviewDocument({ documentId: doc.id, reviewStatus: "approved" })),
                  )
                }
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-green-600" aria-hidden /> Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  startTransition(async () =>
                    show(await adminReviewDocument({ documentId: doc.id, reviewStatus: "flagged" })),
                  )
                }
              >
                <Flag className="h-3.5 w-3.5 text-red-500" aria-hidden /> Flag
              </Button>
            </div>
          </div>
          {doc.ai_extraction !== null && (
            <details className="mt-3 text-xs">
              <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                AI extraction — human review required before approval
              </summary>
              <pre className="mt-2 max-h-48 overflow-auto rounded bg-slate-50 p-3">
                {JSON.stringify(doc.ai_extraction, null, 2)}
              </pre>
            </details>
          )}
        </div>
      ))}
    </div>
  );
}
