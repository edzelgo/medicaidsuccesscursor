"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "@/components/shared/form-message";
import { updateSettings, type SettingsState } from "../actions";

const initialState: SettingsState = {};

export function SettingsForm({
  defaultFullName,
  defaultPhone,
  defaultEmailNotifications,
}: {
  defaultFullName: string;
  defaultPhone: string;
  defaultEmailNotifications: boolean;
}) {
  const [state, action, pending] = useActionState(updateSettings, initialState);

  return (
    <form action={action} className="space-y-4">
      <FormMessage error={state.error} success={state.success} />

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
            Status updates and reminders about missing items. We recommend leaving this on — it&apos;s
            how we tell you when something needs your attention.
          </span>
        </span>
      </label>

      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}
