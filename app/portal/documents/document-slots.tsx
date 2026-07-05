"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CircleAlert, Clock3, Loader2, UploadCloud } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";
import { registerDocument } from "../actions";

type Requirement = Database["public"]["Tables"]["application_requirements"]["Row"];
type DocumentRow = Database["public"]["Tables"]["documents"]["Row"];

const MAX_FILE_MB = 20;
const ACCEPTED = ".pdf,.jpg,.jpeg,.png,.webp,.heic";

const STATUS_CHIP: Record<
  DocumentRow["review_status"],
  { label: string; variant: "incomplete" | "approved" | "stale"; icon: typeof Clock3 }
> = {
  pending: { label: "Received — being reviewed", variant: "incomplete", icon: Clock3 },
  approved: { label: "Approved", variant: "approved", icon: CheckCircle2 },
  flagged: { label: "Needs attention — please re-upload", variant: "stale", icon: CircleAlert },
};

export function DocumentSlots({
  caseId,
  orgId,
  requirements,
  documents,
}: {
  caseId: string;
  orgId: string;
  requirements: Requirement[];
  documents: DocumentRow[];
}) {
  return (
    <div className="space-y-4">
      {requirements.map((req) => {
        const docs = documents.filter((d) => d.doc_type === req.field_key);
        return (
          <DocumentSlot
            key={req.field_key}
            caseId={caseId}
            orgId={orgId}
            requirement={req}
            docs={docs}
          />
        );
      })}
    </div>
  );
}

function DocumentSlot({
  caseId,
  orgId,
  requirement,
  docs,
}: {
  caseId: string;
  orgId: string;
  requirement: Requirement;
  docs: DocumentRow[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string>();

  const latest = docs[0];
  const chip = latest ? STATUS_CHIP[latest.review_status] : undefined;

  async function handleFile(file: File) {
    setError(undefined);

    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setError(`File is too large — max ${MAX_FILE_MB} MB.`);
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
      const path = `${orgId}/${caseId}/${requirement.field_key}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("documents")
        .upload(path, file, { upsert: false });
      if (uploadError) {
        setError("Upload failed — please try again.");
        return;
      }

      const result = await registerDocument({
        caseId,
        docType: requirement.field_key,
        storagePath: path,
      });
      if (!result.ok) {
        setError(result.error ?? "Could not record the upload.");
        return;
      }
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="rounded-lg border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium">
            {requirement.field_label}
            {requirement.is_required ? (
              <span className="text-destructive"> *</span>
            ) : (
              <span className="ml-2 text-xs text-muted-foreground">(if applicable)</span>
            )}
          </p>
        </div>
        {chip && (
          <Badge variant={chip.variant} className="flex items-center gap-1">
            <chip.icon className="h-3 w-3" aria-hidden />
            {chip.label}
          </Badge>
        )}
      </div>

      {/* Drop zone — hidden once an upload is approved */}
      {latest?.review_status !== "approved" && (
        <div
          role="button"
          tabIndex={0}
          aria-label={`Upload ${requirement.field_label}`}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files[0];
            if (file) void handleFile(file);
          }}
          className={cn(
            "mt-3 flex cursor-pointer flex-col items-center gap-2 rounded-md border-2 border-dashed px-4 py-6 text-center transition-colors",
            dragOver ? "border-primary bg-primary/5" : "hover:border-primary/50",
            uploading && "pointer-events-none opacity-60",
          )}
        >
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden />
          ) : (
            <UploadCloud className="h-6 w-6 text-muted-foreground" aria-hidden />
          )}
          <p className="text-sm">
            {uploading ? (
              "Uploading…"
            ) : (
              <>
                <span className="font-medium text-primary">Click to upload</span> or drag &amp;
                drop
              </>
            )}
          </p>
          <p className="text-xs text-muted-foreground">PDF or photo, up to {MAX_FILE_MB} MB</p>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = "";
            }}
          />
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {docs.length > 0 && (
        <ul className="mt-3 space-y-1">
          {docs.map((doc) => (
            <li key={doc.id} className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="truncate">{doc.storage_path.split("/").pop()}</span>
              <span>{new Date(doc.created_at).toLocaleDateString()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
