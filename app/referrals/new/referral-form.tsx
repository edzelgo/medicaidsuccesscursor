"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "@/components/shared/form-message";
import { submitReferral, type ReferralActionState } from "../actions";

const initialState: ReferralActionState = { ok: false };

export function ReferralForm() {
  const [state, action, pending] = useActionState(submitReferral, initialState);

  if (state.ok && state.caseRef) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border bg-card p-10 text-center">
        <CheckCircle2 className="h-10 w-10 text-green-600" aria-hidden />
        <h2 className="text-xl font-semibold">Referral submitted</h2>
        <p className="max-w-md text-sm text-muted-foreground">{state.message}</p>
        <p className="font-mono text-sm font-medium">{state.caseRef}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button asChild variant="outline">
            <Link href="/referrals/list">View my referrals</Link>
          </Button>
          <Button asChild>
            <Link href="/referrals/new">Submit another</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4 rounded-lg border bg-card p-6">
      <FormMessage error={state.ok ? undefined : state.message} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="clientName">Client&apos;s full name</Label>
          <Input id="clientName" name="clientName" autoComplete="name" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="clientEmail">Client email</Label>
          <Input id="clientEmail" name="clientEmail" type="email" autoComplete="email" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="clientPhone">Client phone (optional)</Label>
          <Input id="clientPhone" name="clientPhone" type="tel" autoComplete="tel" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes for our team (optional)</Label>
        <textarea
          id="notes"
          name="notes"
          rows={4}
          maxLength={500}
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          placeholder="Anything we should know upfront — facility name, urgency, family contact, etc."
        />
      </div>

      <Button type="submit" className="w-full sm:w-auto" disabled={pending}>
        {pending ? "Submitting…" : "Submit referral"}
      </Button>
      <p className="text-xs text-muted-foreground">
        We&apos;ll invite the client by email if they don&apos;t already have a portal account.
        You&apos;ll see stage updates here — never PHI or document content.
      </p>
    </form>
  );
}
