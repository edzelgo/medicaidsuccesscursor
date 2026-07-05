"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { GripVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/components/shared/use-action-toast";
import type { Database } from "@/lib/supabase/types";
import { createRequirement, deleteRequirement, reorderRequirements } from "../crm-actions";

type Requirement = Database["public"]["Tables"]["application_requirements"]["Row"];
type Role = Requirement["applies_to_role"];

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function RequirementsEditor({
  requirements,
}: {
  requirements: Requirement[];
}) {
  const [role, setRole] = useState<Role>("client");
  const [items, setItems] = useState(requirements);
  const [dragId, setDragId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const { show, node } = useActionToast();

  useEffect(() => setItems(requirements), [requirements]);

  const roleItems = items
    .filter((r) => r.applies_to_role === role)
    .sort((a, b) => a.sort_order - b.sort_order);

  function persistOrder(next: Requirement[]) {
    setItems(next);
    const ids = next.filter((r) => r.applies_to_role === role).map((r) => r.id);
    startTransition(async () => show(await reorderRequirements(ids)));
  }

  function moveItem(fromId: string, toId: string) {
    const roleList = [...roleItems];
    const fromIdx = roleList.findIndex((r) => r.id === fromId);
    const toIdx = roleList.findIndex((r) => r.id === toId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = roleList.splice(fromIdx, 1);
    roleList.splice(toIdx, 0, moved!);
    const others = items.filter((r) => r.applies_to_role !== role);
    persistOrder([...others, ...roleList]);
  }

  return (
    <div className="space-y-6">
      {node}
      <div className="flex gap-2">
        {(["client", "agent", "referral"] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            className={`rounded-md px-4 py-2 text-sm font-medium capitalize ${
              role === r ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-secondary/80"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <ul className="space-y-2">
        {roleItems.map((req) => (
          <li
            key={req.id}
            draggable
            onDragStart={() => setDragId(req.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragId && dragId !== req.id) moveItem(dragId, req.id);
              setDragId(null);
            }}
            className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2"
          >
            <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-muted-foreground" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{req.field_label}</p>
              <p className="font-mono text-xs text-muted-foreground">
                {req.field_key} · {req.field_type}
                {req.is_required ? " · required" : " · optional"}
              </p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Delete ${req.field_label}`}
              onClick={() =>
                startTransition(async () => {
                  show(await deleteRequirement(req.id));
                  setItems((prev) => prev.filter((r) => r.id !== req.id));
                })
              }
            >
              <Trash2 className="h-4 w-4 text-destructive" aria-hidden />
            </Button>
          </li>
        ))}
        {roleItems.length === 0 && (
          <li className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            No requirements for this role yet.
          </li>
        )}
      </ul>

      <AddRequirementForm role={role} />
    </div>
  );
}

function AddRequirementForm({ role }: { role: Role }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { show } = useActionToast();

  return (
    <form
      className="grid gap-3 rounded-lg border bg-slate-50 p-4 md:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(async () => {
          const result = await createRequirement({
            appliesToRole: role,
            fieldKey: String(fd.get("fieldKey")),
            fieldLabel: String(fd.get("fieldLabel")),
            fieldType: fd.get("fieldType") as Requirement["field_type"],
            isRequired: fd.get("isRequired") === "on",
          });
          show(result);
          if (result.ok) {
            e.currentTarget.reset();
            router.refresh();
          }
        });
      }}
    >
      <p className="md:col-span-2 text-sm font-semibold">Add requirement</p>
      <div className="space-y-1">
        <Label htmlFor="fieldLabel">Label</Label>
        <Input id="fieldLabel" name="fieldLabel" required placeholder="Government-issued photo ID" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="fieldKey">Field key</Label>
        <Input id="fieldKey" name="fieldKey" required placeholder="photo_id" pattern="[a-z][a-z0-9_]*" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="fieldType">Type</Label>
        <select id="fieldType" name="fieldType" className={selectClass} defaultValue="form_field">
          <option value="form_field">Form field</option>
          <option value="document">Document</option>
          <option value="signature">Signature</option>
        </select>
      </div>
      <label className="flex items-center gap-2 self-end text-sm">
        <input type="checkbox" name="isRequired" defaultChecked className="h-4 w-4 accent-[hsl(var(--primary))]" />
        Required
      </label>
      <div className="md:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add requirement"}
        </Button>
      </div>
    </form>
  );
}
