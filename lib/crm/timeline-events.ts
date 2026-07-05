// Builds the unified timeline event list from raw case data.
// Shared by the agent case detail and the admin case record.

import type { TimelineEvent } from "@/components/crm/case-timeline";
import type { Database } from "@/lib/supabase/types";

type CheckRow = Database["public"]["Tables"]["application_checks"]["Row"];
type EmailRow = Database["public"]["Tables"]["email_notifications"]["Row"];
type NoteRow = Database["public"]["Tables"]["case_notes"]["Row"];
type DocumentRow = Database["public"]["Tables"]["documents"]["Row"];

interface PersonLite {
  id: string;
  full_name: string | null;
}

export function buildTimelineEvents(input: {
  checks: CheckRow[];
  emails: EmailRow[];
  notes: NoteRow[];
  documents: DocumentRow[];
  people: PersonLite[];
}): TimelineEvent[] {
  const personName = (id: string | null) =>
    input.people.find((p) => p.id === id)?.full_name ?? null;

  const events: TimelineEvent[] = [];

  for (const check of input.checks) {
    const items = Array.isArray(check.missing_items)
      ? (check.missing_items as Array<{ field_label?: string }>)
          .map((m) => m.field_label ?? "")
          .filter(Boolean)
      : [];
    events.push({
      id: check.id,
      at: check.checked_at,
      kind: "check",
      title: check.is_complete ? "Completeness check passed" : "Completeness check failed",
      detail: `Triggered by ${check.triggered_by}`,
      items: check.is_complete ? undefined : items,
      badge: check.is_complete
        ? { label: "complete", variant: "approved" }
        : { label: `${items.length} missing`, variant: "incomplete" },
    });
  }

  for (const email of input.emails) {
    events.push({
      id: email.id,
      at: email.created_at,
      kind: "email",
      title: email.subject ?? email.template_key,
      detail: `To ${email.recipient_email} · ${email.template_key}`,
      badge:
        email.status === "opened"
          ? { label: "opened", variant: "approved" }
          : email.status === "failed" || email.status === "bounced"
            ? { label: email.status, variant: "stale" }
            : { label: email.status, variant: "secondary" },
    });
  }

  for (const note of input.notes) {
    events.push({
      id: note.id,
      at: note.created_at,
      kind: "note",
      title: personName(note.author_id) ?? "Note",
      detail: note.body,
      badge:
        note.visibility === "shared"
          ? { label: "shared with client", variant: "secondary" }
          : undefined,
    });
  }

  for (const doc of input.documents) {
    events.push({
      id: doc.id,
      at: doc.created_at,
      kind: "document",
      title: `Uploaded: ${doc.doc_type.replace(/_/g, " ")}`,
      detail: doc.storage_path.split("/").pop(),
      badge:
        doc.review_status === "approved"
          ? { label: "approved", variant: "approved" }
          : doc.review_status === "flagged"
            ? { label: "flagged", variant: "stale" }
            : { label: "pending review", variant: "incomplete" },
    });
  }

  return events;
}
