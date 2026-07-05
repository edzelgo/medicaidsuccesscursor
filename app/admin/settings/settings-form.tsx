"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "@/components/shared/form-message";
import { saveOrgSettings, type ActionResult } from "../crm-actions";

const initialState: ActionResult = { ok: false };

export function SettingsForm({
  defaults,
}: {
  defaults: {
    primaryColor: string;
    accentColor: string;
    chatbotSystemPrompt: string;
    emailSenderName: string;
    emailSenderEmail: string;
    caseRefPrefix: string;
  };
}) {
  const [state, action, pending] = useActionState(saveOrgSettings, initialState);

  return (
    <form action={action} className="max-w-2xl space-y-6">
      <FormMessage error={state.ok ? undefined : state.message} success={state.ok ? state.message : undefined} />

      <section className="space-y-4 rounded-lg border bg-card p-5">
        <h2 className="text-sm font-semibold">Branding</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="primaryColor">Primary color</Label>
            <Input id="primaryColor" name="primaryColor" defaultValue={defaults.primaryColor} required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="accentColor">Accent color</Label>
            <Input id="accentColor" name="accentColor" defaultValue={defaults.accentColor} required />
          </div>
        </div>
        <div className="space-y-1">
          <Label htmlFor="caseRefPrefix">Case reference prefix</Label>
          <Input id="caseRefPrefix" name="caseRefPrefix" defaultValue={defaults.caseRefPrefix} required />
        </div>
      </section>

      <section className="space-y-4 rounded-lg border bg-card p-5">
        <h2 className="text-sm font-semibold">Email sender</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="emailSenderName">Sender name</Label>
            <Input id="emailSenderName" name="emailSenderName" defaultValue={defaults.emailSenderName} required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="emailSenderEmail">Sender email</Label>
            <Input
              id="emailSenderEmail"
              name="emailSenderEmail"
              type="email"
              defaultValue={defaults.emailSenderEmail}
              required
            />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border bg-card p-5">
        <h2 className="text-sm font-semibold">Chatbot system prompt</h2>
        <p className="text-xs text-muted-foreground">
          Powers the on-site widget and FAQ assistant (Phase 10). Keep it aligned with your public
          FAQ content.
        </p>
        <textarea
          id="chatbotSystemPrompt"
          name="chatbotSystemPrompt"
          rows={8}
          required
          defaultValue={defaults.chatbotSystemPrompt}
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </section>

      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}
