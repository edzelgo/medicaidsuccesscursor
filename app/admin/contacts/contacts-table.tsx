"use client";

import { useMemo, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useActionToast } from "@/components/shared/use-action-toast";
import type { Profile, UserRole } from "@/lib/supabase/types";
import { bulkApproveReferrals } from "../crm-actions";

const selectClass =
  "h-9 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function ContactsTable({
  contacts,
  focusId,
}: {
  contacts: Profile[];
  focusId: string | null;
}) {
  const [roleFilter, setRoleFilter] = useState<UserRole | "all">("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [, startTransition] = useTransition();
  const { show, node } = useActionToast();

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return contacts.filter((c) => {
      if (roleFilter !== "all" && c.role !== roleFilter) return false;
      if (q && !(c.full_name ?? "").toLowerCase().includes(q)) return false;
      return true;
    });
  }, [contacts, roleFilter, search]);

  const pendingReferrals = filtered.filter((c) => c.role === "referral" && !c.is_approved);

  return (
    <div className="space-y-4">
      {node}
      <div className="flex flex-wrap items-center gap-3">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name…"
          className="h-9 w-56"
          aria-label="Search contacts"
        />
        <select
          aria-label="Filter by role"
          className={selectClass}
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as UserRole | "all")}
        >
          <option value="all">All roles</option>
          <option value="client">Clients</option>
          <option value="agent">Agents</option>
          <option value="referral">Referral partners</option>
          <option value="admin">Admins</option>
        </select>
        <span className="text-sm text-muted-foreground">{filtered.length} contacts</span>
      </div>

      {selected.size > 0 && (
        <div className="flex items-center gap-3 rounded-md border bg-slate-100 px-4 py-2">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              startTransition(async () => {
                show(await bulkApproveReferrals([...selected]));
                setSelected(new Set());
              })
            }
          >
            Approve referral partners
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </div>
      )}

      {pendingReferrals.length > 0 && selected.size === 0 && (
        <p className="text-sm text-amber-700">
          {pendingReferrals.length} referral partner(s) awaiting approval.
        </p>
      )}

      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-slate-50 text-left text-xs uppercase text-muted-foreground">
              <th className="w-10 px-3 py-2">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={selected.size === filtered.length && filtered.length > 0}
                  onChange={(e) =>
                    setSelected(e.target.checked ? new Set(filtered.map((c) => c.id)) : new Set())
                  }
                />
              </th>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Role</th>
              <th className="px-3 py-2">Phone</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Joined</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr
                key={c.id}
                className={`border-b last:border-0 hover:bg-slate-50 ${focusId === c.id ? "bg-primary/5" : ""}`}
              >
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    aria-label={`Select ${c.full_name ?? "contact"}`}
                    checked={selected.has(c.id)}
                    onChange={(e) => {
                      setSelected((prev) => {
                        const next = new Set(prev);
                        if (e.target.checked) next.add(c.id);
                        else next.delete(c.id);
                        return next;
                      });
                    }}
                  />
                </td>
                <td className="px-3 py-2 font-medium">{c.full_name ?? "—"}</td>
                <td className="px-3 py-2 capitalize">{c.role}</td>
                <td className="px-3 py-2">{c.phone ?? "—"}</td>
                <td className="px-3 py-2">
                  {c.role === "referral" && !c.is_approved ? (
                    <Badge variant="incomplete">Pending approval</Badge>
                  ) : (
                    <Badge variant="approved">Active</Badge>
                  )}
                </td>
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {new Date(c.created_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-10 text-center text-muted-foreground">
                  No contacts match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
