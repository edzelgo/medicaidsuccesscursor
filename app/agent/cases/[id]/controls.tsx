"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Flag, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/components/shared/use-action-toast";
import { cn } from "@/lib/utils";
import type { CasePriority, CaseStatus } from "@/lib/supabase/types";
import { addNote, requestDocuments, setDocumentReview, updateCase } from "./actions";

const STATUS_OPTIONS: CaseStatus[] = [
  "new",
  "incomplete",
  "in_review",
  "approved",
  "submitted",
  "won",
  "lost",
  "stale",
];
const PRIORITY_OPTIONS: CasePriority[] = ["low", "normal", "high", "urgent"];

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function StageControls({
  caseId,
  status,
  priority,
}: {
  caseId: string;
  status: CaseStatus;
  priority: CasePriority;
}) {
  const [pending, startTransition] = useTransition();
  const { show, node } = useActionToast();

  function change(next: { status?: CaseStatus; priority?: CasePriority }) {
    startTransition(async () => {
      show(await updateCase({ caseId, ...next }));
    });
  }

  return (
    <div className="space-y-3">
      {node}
      <div>
        <label htmlFor="stage" className="text-xs font-medium text-muted-foreground">
          Stage
        </label>
        <select
          id="stage"
          className={selectClass}
          value={status}
          disabled={pending}
          onChange={(e) => change({ status: e.target.value as CaseStatus })}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s.replace("_", " ")}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="priority" className="text-xs font-medium text-muted-foreground">
          Priority
        </label>
        <select
          id="priority"
          className={selectClass}
          value={priority}
          disabled={pending}
          onChange={(e) => change({ priority: e.target.value as CasePriority })}
        >
          {PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function RequestDocsButton({ caseId }: { caseId: string }) {
  const [pending, startTransition] = useTransition();
  const { show, node } = useActionToast();

  return (
    <>
      {node}
      <Button
        variant="outline"
        size="sm"
        className="w-full"
        disabled={pending}
        onClick={() => startTransition(async () => show(await requestDocuments(caseId)))}
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <Send className="h-4 w-4" aria-hidden />
        )}
        Request missing docs
      </Button>
    </>
  );
}

export function NoteForm({ caseId }: { caseId: string }) {
  const [pending, startTransition] = useTransition();
  const [body, setBody] = useState("");
  const [visibility, setVisibility] = useState<"internal" | "shared">("internal");
  const { show, node } = useActionToast();

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await addNote({ caseId, body, visibility });
          show(result);
          if (result.ok) setBody("");
        });
      }}
    >
      {node}
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={3}
        required
        placeholder="Add a note — internal by default, or share it to the client's portal."
        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex items-center justify-between gap-3">
        <select
          aria-label="Note visibility"
          className={cn(selectClass, "w-40")}
          value={visibility}
          onChange={(e) => setVisibility(e.target.value as "internal" | "shared")}
        >
          <option value="internal">Internal only</option>
          <option value="shared">Shared with client</option>
        </select>
        <Button type="submit" size="sm" disabled={pending || body.trim().length === 0}>
          {pending ? "Saving…" : "Add note"}
        </Button>
      </div>
    </form>
  );
}

export function DocReviewButtons({
  caseId,
  documentId,
  current,
}: {
  caseId: string;
  documentId: string;
  current: "pending" | "approved" | "flagged";
}) {
  const [pending, startTransition] = useTransition();
  const { show, node } = useActionToast();

  function set(reviewStatus: "approved" | "flagged" | "pending") {
    startTransition(async () => show(await setDocumentReview({ caseId, documentId, reviewStatus })));
  }

  return (
    <div className="flex gap-2">
      {node}
      {current !== "approved" && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => set("approved")}>
          <CheckCircle2 className="h-3.5 w-3.5 text-green-600" aria-hidden /> Approve
        </Button>
      )}
      {current !== "flagged" && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => set("flagged")}>
          <Flag className="h-3.5 w-3.5 text-red-500" aria-hidden /> Flag
        </Button>
      )}
      {current === "flagged" && (
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => set("pending")}>
          Reset to pending
        </Button>
      )}
    </div>
  );
}
