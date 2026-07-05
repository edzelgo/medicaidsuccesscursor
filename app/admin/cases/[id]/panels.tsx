"use client";

import { useState, useTransition } from "react";
import { Loader2, Send, ShieldAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useActionToast } from "@/components/shared/use-action-toast";
import { cn } from "@/lib/utils";
import type { CaseStatus } from "@/lib/supabase/types";
import { markException, reassignAgent, resendReminder, setCaseTags, updateCaseStage } from "../../actions";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const STAGES: CaseStatus[] = [
  "new",
  "incomplete",
  "in_review",
  "approved",
  "submitted",
  "won",
  "lost",
  "stale",
];

export function StageSelect({ caseId, status }: { caseId: string; status: CaseStatus }) {
  const [pending, startTransition] = useTransition();
  const { show, node } = useActionToast();

  return (
    <div>
      {node}
      <label htmlFor="admin-stage" className="text-xs font-medium text-muted-foreground">
        Stage
      </label>
      <select
        id="admin-stage"
        className={selectClass}
        value={status}
        disabled={pending}
        onChange={(e) =>
          startTransition(async () =>
            show(await updateCaseStage({ caseId, status: e.target.value as CaseStatus })),
          )
        }
      >
        {STAGES.map((s) => (
          <option key={s} value={s}>
            {s.replace("_", " ")}
          </option>
        ))}
      </select>
    </div>
  );
}

export function AgentSelect({
  caseId,
  currentAgentId,
  agents,
}: {
  caseId: string;
  currentAgentId: string | null;
  agents: Array<{ id: string; full_name: string | null }>;
}) {
  const [pending, startTransition] = useTransition();
  const { show, node } = useActionToast();

  return (
    <div>
      {node}
      <label htmlFor="assigned-agent" className="text-xs font-medium text-muted-foreground">
        Assigned agent
      </label>
      <select
        id="assigned-agent"
        className={selectClass}
        value={currentAgentId ?? ""}
        disabled={pending}
        onChange={(e) =>
          startTransition(async () =>
            show(await reassignAgent({ caseId, agentId: e.target.value || null })),
          )
        }
      >
        <option value="">Unassigned</option>
        {agents.map((a) => (
          <option key={a.id} value={a.id}>
            {a.full_name ?? "Unnamed agent"}
          </option>
        ))}
      </select>
    </div>
  );
}

export function TagsEditor({ caseId, tags }: { caseId: string; tags: string[] }) {
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState("");
  const { show, node } = useActionToast();

  function save(next: string[]) {
    startTransition(async () => show(await setCaseTags({ caseId, tags: next })));
  }

  return (
    <div className="space-y-2">
      {node}
      <p className="text-xs font-medium text-muted-foreground">Tags</p>
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <span
            key={tag}
            className="flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs"
          >
            {tag}
            <button
              type="button"
              aria-label={`Remove tag ${tag}`}
              disabled={pending}
              onClick={() => save(tags.filter((t) => t !== tag))}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-3 w-3" aria-hidden />
            </button>
          </span>
        ))}
        {tags.length === 0 && <span className="text-xs text-muted-foreground">No tags yet</span>}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const t = draft.trim().toLowerCase();
          if (t && !tags.includes(t)) save([...tags, t]);
          setDraft("");
        }}
      >
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add tag…"
          className="h-8 text-sm"
          maxLength={40}
        />
        <Button type="submit" size="sm" variant="outline" disabled={pending || !draft.trim()}>
          Add
        </Button>
      </form>
    </div>
  );
}

export function ResendReminderButton({
  caseId,
  lockedUntil,
}: {
  caseId: string;
  /** ISO timestamp when the 24h dedupe window expires, or null if unlocked */
  lockedUntil: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const { show, node } = useActionToast();

  const lockedMs = lockedUntil ? new Date(lockedUntil).getTime() - Date.now() : 0;
  const locked = lockedMs > 0;
  const hours = Math.floor(lockedMs / 3_600_000);
  const minutes = Math.ceil((lockedMs % 3_600_000) / 60_000);

  return (
    <div className="space-y-1">
      {node}
      <Button
        variant="outline"
        size="sm"
        className="w-full"
        disabled={pending || locked}
        onClick={() => startTransition(async () => show(await resendReminder(caseId)))}
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <Send className="h-4 w-4" aria-hidden />
        )}
        Resend reminder
      </Button>
      {locked && (
        <p className="text-center text-xs text-muted-foreground">
          Anti-nag lock — available in {hours > 0 ? `${hours}h ` : ""}
          {minutes}m
        </p>
      )}
    </div>
  );
}

export function MarkExceptionForm({
  caseId,
  existingReason,
}: {
  caseId: string;
  existingReason: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();
  const { show, node } = useActionToast();

  if (existingReason) {
    return (
      <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
        <p className="flex items-center gap-1 font-semibold">
          <ShieldAlert className="h-3.5 w-3.5" aria-hidden /> Exception on file
        </p>
        <p className="mt-1">{existingReason}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {node}
      {!open ? (
        <Button variant="ghost" size="sm" className="w-full text-muted-foreground" onClick={() => setOpen(true)}>
          <ShieldAlert className="h-4 w-4" aria-hidden /> Mark exception…
        </Button>
      ) : (
        <form
          className="space-y-2 rounded-md border p-3"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const result = await markException({ caseId, reason });
              show(result);
              if (result.ok) setOpen(false);
            });
          }}
        >
          <p className="text-xs text-muted-foreground">
            Bypasses the completeness guard. The reason is written to the audit log.
          </p>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
            minLength={5}
            rows={2}
            placeholder="Why is this case allowed to proceed incomplete?"
            className={cn(
              "flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm",
              "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={pending || reason.trim().length < 5}>
              {pending ? "Recording…" : "Record exception"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
