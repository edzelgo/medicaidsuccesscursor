"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "@/components/shared/form-message";
import { updateReferralSettings, type ReferralActionState } from "../actions";

const initialState: ReferralActionState = { ok: false };

export function ReferralSettingsForm({
  defaultFullName,
  defaultPhone,
  defaultEmailNotifications,
  defaultPayoutContactPhone,
  defaultPayoutMethod,
  defaultPayoutNotes,
}: {
  defaultFullName: string;
  defaultPhone: string;
  defaultEmailNotifications: boolean;
  defaultPayoutContactPhone: string;
  defaultPayoutMethod: string;
  defaultPayoutNotes: string;
}) {
  const [state, action, pending] = useActionState(updateReferralSettings, initialState);

  return (
    <form action={action} className="space-y-6">
      <FormMessage
        error={state.ok ? undefined : state.message}
        success={state.ok ? state.message : undefined}
      />

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" name="fullName" defaultValue={defaultFullName} required />
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" type="tel" defaultValue={defaultPhone} />
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-md border p-4">
          <input
            type="checkbox"
            name="emailNotifications"
            defaultChecked={defaultEmailNotifications}
            className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]"
          />
          <span className="text-sm">
            <span className="font-medium">Email notifications</span>
            <br />
            <span className="text-muted-foreground">
              Stage updates when your referrals move — we never include client PHI in these emails.
            </span>
          </span>
        </label>
      </div>

      <div className="space-y-4 rounded-lg border p-4">
        <div>
          <h3 className="text-sm font-semibold">Payout details</h3>
          <p className="text-xs text-muted-foreground">
            How we should reach you for referral fees — stored on your profile only.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="payoutContactPhone">Payout contact phone</Label>
            <Input
              id="payoutContactPhone"
              name="payoutContactPhone"
              type="tel"
              defaultValue={defaultPayoutContactPhone}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="payoutMethod">Preferred method</Label>
            <Input
              id="payoutMethod"
              name="payoutMethod"
              placeholder="ACH, check, Zelle…"
              defaultValue={defaultPayoutMethod}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="payoutNotes">Notes</Label>
          <textarea
            id="payoutNotes"
            name="payoutNotes"
            rows={3}
            maxLength={500}
            defaultValue={defaultPayoutNotes}
            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            placeholder="Billing contact, W-9 on file, etc."
          />
        </div>
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}
