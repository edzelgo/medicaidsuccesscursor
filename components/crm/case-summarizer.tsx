"use client";

import { useState, useTransition } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/components/shared/use-action-toast";
import { cn } from "@/lib/utils";
import { generateCaseSummary, shareCaseSummary } from "@/app/agent/cases/[id]/actions";

export function CaseSummarizer({ caseId }: { caseId: string }) {
  const [summary, setSummary] = useState("");
  const [pending, startTransition] = useTransition();
  const { show, node } = useActionToast();

  return (
    <div className="space-y-3 rounded-lg border bg-card p-4">
      {node}
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-primary" aria-hidden />
        <p className="text-sm font-semibold">AI case summary</p>
      </div>
      <p className="text-xs text-muted-foreground">
        Generates a client-safe status update from notes and activity — edit before sharing to the
        portal.
      </p>

      <textarea
        value={summary}
        onChange={(e) => setSummary(e.target.value)}
        rows={5}
        placeholder="Click Generate to draft a client-safe summary…"
        className={cn(
          "flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm",
          "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      />

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await generateCaseSummary(caseId);
              if (result.ok && result.summary) {
                setSummary(result.summary);
                show({ ok: true, message: "Summary generated — review before sharing" });
              } else {
                show({ ok: false, message: result.message ?? "Could not generate summary" });
              }
            })
          }
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
          Generate
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={pending || summary.trim().length < 10}
          onClick={() =>
            startTransition(async () => {
              show(await shareCaseSummary({ caseId, body: summary.trim() }));
            })
          }
        >
          Share to portal
        </Button>
      </div>
    </div>
  );
}
