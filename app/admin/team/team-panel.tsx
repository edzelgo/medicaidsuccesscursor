"use client";

import { useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/components/shared/use-action-toast";
import type { Profile } from "@/lib/supabase/types";
import { approvePartner, inviteTeamMember } from "../crm-actions";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function TeamPanel({
  team,
  pendingPartners,
}: {
  team: Profile[];
  pendingPartners: Profile[];
}) {
  const [pending, startTransition] = useTransition();
  const { show, node } = useActionToast();

  return (
    <div className="space-y-8">
      {node}

      <form
        className="grid max-w-lg gap-3 rounded-lg border bg-slate-50 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          startTransition(async () => {
            show(
              await inviteTeamMember({
                email: String(fd.get("email")),
                fullName: String(fd.get("fullName")),
                role: fd.get("role") as "agent" | "admin",
              }),
            );
          });
        }}
      >
        <p className="text-sm font-semibold">Invite team member</p>
        <div className="space-y-1">
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" name="fullName" required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="role">Role</Label>
          <select id="role" name="role" className={selectClass} defaultValue="agent">
            <option value="agent">Agent</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "Sending invite…" : "Send invite"}
        </Button>
      </form>

      {pendingPartners.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Pending referral partners</h2>
          {pendingPartners.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4"
            >
              <div>
                <p className="font-medium">{p.full_name ?? "Unnamed"}</p>
                <p className="text-xs text-muted-foreground">
                  Applied {new Date(p.created_at).toLocaleDateString()}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => startTransition(async () => show(await approvePartner(p.id)))}
              >
                Approve
              </Button>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Team roster</h2>
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-left text-xs uppercase text-muted-foreground">
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">Joined</th>
              </tr>
            </thead>
            <tbody>
              {team.map((m) => (
                <tr key={m.id} className="border-b last:border-0">
                  <td className="px-3 py-2 font-medium">{m.full_name ?? "—"}</td>
                  <td className="px-3 py-2 capitalize">
                    <Badge variant="secondary">{m.role}</Badge>
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {new Date(m.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
