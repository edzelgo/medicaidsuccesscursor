"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/components/shared/use-action-toast";
import type { Database } from "@/lib/supabase/types";
import { retryEmailNotification } from "../crm-actions";

type EmailRow = Database["public"]["Tables"]["email_notifications"]["Row"] & {
  case_ref: string | null;
};

const selectClass =
  "h-9 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function EmailsOutbox({ emails }: { emails: EmailRow[] }) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [templateFilter, setTemplateFilter] = useState<string>("all");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const { show, node } = useActionToast();

  const templates = useMemo(
    () => [...new Set(emails.map((e) => e.template_key))].sort(),
    [emails],
  );

  const filtered = useMemo(() => {
    return emails.filter((e) => {
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (templateFilter !== "all" && e.template_key !== templateFilter) return false;
      return true;
    });
  }, [emails, statusFilter, templateFilter]);

  const preview = filtered.find((e) => e.id === previewId) ?? filtered[0];

  return (
    <div className="space-y-4">
      {node}
      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Filter by status"
          className={selectClass}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All statuses</option>
          {["queued", "sent", "opened", "failed", "bounced"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by template"
          className={selectClass}
          value={templateFilter}
          onChange={(e) => setTemplateFilter(e.target.value)}
        >
          <option value="all">All templates</option>
          {templates.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <span className="self-center text-sm text-muted-foreground">
          {filtered.length} message(s)
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-left text-xs uppercase text-muted-foreground">
                <th className="px-3 py-2">Subject</th>
                <th className="px-3 py-2">To</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr
                  key={e.id}
                  className={`cursor-pointer border-b last:border-0 hover:bg-slate-50 ${preview?.id === e.id ? "bg-primary/5" : ""}`}
                  onClick={() => setPreviewId(e.id)}
                >
                  <td className="max-w-[200px] truncate px-3 py-2">{e.subject ?? e.template_key}</td>
                  <td className="max-w-[160px] truncate px-3 py-2 text-xs">{e.recipient_email}</td>
                  <td className="px-3 py-2">
                    <Badge
                      variant={
                        e.status === "opened"
                          ? "approved"
                          : e.status === "failed" || e.status === "bounced"
                            ? "stale"
                            : "secondary"
                      }
                    >
                      {e.status}
                    </Badge>
                  </td>
                  <td className="px-3 py-2">
                    {(e.status === "failed" || e.status === "bounced") && e.case_id && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          startTransition(async () => show(await retryEmailNotification(e.id)));
                        }}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Retry
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-10 text-center text-muted-foreground">
                    No emails match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border bg-card p-5">
          <h2 className="text-sm font-semibold">Preview</h2>
          {!preview ? (
            <p className="mt-4 text-sm text-muted-foreground">Select an email to preview.</p>
          ) : (
            <div className="mt-4 space-y-3 text-sm">
              <p>
                <span className="text-muted-foreground">Template:</span> {preview.template_key}
              </p>
              <p>
                <span className="text-muted-foreground">Subject:</span> {preview.subject ?? "—"}
              </p>
              <p>
                <span className="text-muted-foreground">To:</span> {preview.recipient_email}
              </p>
              <p>
                <span className="text-muted-foreground">Sent:</span>{" "}
                {preview.sent_at ? new Date(preview.sent_at).toLocaleString() : "Not sent"}
              </p>
              {preview.case_ref && (
                <p>
                  <span className="text-muted-foreground">Case:</span>{" "}
                  <Link href={`/admin/cases/${preview.case_id}`} className="text-primary hover:underline">
                    {preview.case_ref}
                  </Link>
                </p>
              )}
              {preview.error_detail && (
                <p className="rounded-md bg-red-50 p-3 text-xs text-red-800">{preview.error_detail}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Full HTML rendering lands when Resend template storage is wired — metadata preview
                only for now.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
