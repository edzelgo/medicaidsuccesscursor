// Shared completeness evaluation — the same rules the
// check-application Edge Function applies, usable from server
// components to render live checklists without waiting for the
// next engine run.

import type { Database, Json } from "@/lib/supabase/types";

type Requirement = Database["public"]["Tables"]["application_requirements"]["Row"];
type DocumentRow = Pick<Database["public"]["Tables"]["documents"]["Row"], "doc_type" | "review_status">;

export interface ChecklistItem {
  field_key: string;
  field_label: string;
  field_type: Requirement["field_type"];
  satisfied: boolean;
}

export function evaluateChecklist(
  requirements: Requirement[],
  metadata: Json,
  documents: DocumentRow[],
): ChecklistItem[] {
  const meta =
    typeof metadata === "object" && metadata !== null && !Array.isArray(metadata)
      ? (metadata as Record<string, Json>)
      : {};

  return requirements
    .filter((r) => r.is_required)
    .map((req) => {
      let satisfied: boolean;
      if (req.field_type === "document") {
        satisfied = documents.some(
          (d) => d.doc_type === req.field_key && d.review_status !== "flagged",
        );
      } else {
        const value = meta[req.field_key];
        satisfied = value !== undefined && value !== null && value !== "" && value !== false;
      }
      return {
        field_key: req.field_key,
        field_label: req.field_label,
        field_type: req.field_type,
        satisfied,
      };
    });
}

export function missingItems(checklist: ChecklistItem[]) {
  return checklist.filter((i) => !i.satisfied);
}
