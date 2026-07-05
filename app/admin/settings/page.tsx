import { requireRole } from "@/lib/auth/roles";
import { settingsRecord } from "@/lib/crm/reports";
import type { Json } from "@/lib/supabase/types";
import { createClient } from "@/lib/supabase/server";
import { SettingsForm } from "./settings-form";

export const metadata = { title: "Settings" };

function nestedString(obj: Record<string, Json>, key: string, fallback: string): string {
  const v = obj[key];
  return typeof v === "string" ? v : fallback;
}

function nestedObj(obj: Record<string, Json>, key: string): Record<string, Json> {
  const v = obj[key];
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, Json>) : {};
}

export default async function AdminSettingsPage() {
  const { profile } = await requireRole("admin");
  const supabase = await createClient();

  const { data: org } = await supabase
    .from("organizations")
    .select("settings")
    .eq("id", profile.organization_id)
    .single();

  const s = settingsRecord(org?.settings ?? {});
  const branding = nestedObj(s, "branding");
  const emailSender = nestedObj(s, "email_sender");

  const defaults = {
    primaryColor: nestedString(branding, "primary_color", "#0f766e"),
    accentColor: nestedString(branding, "accent_color", "#f59e0b"),
    chatbotSystemPrompt: nestedString(
      s,
      "chatbot_system_prompt",
      "You are a friendly assistant for Medicaid Success.",
    ),
    emailSenderName: nestedString(emailSender, "name", "Medicaid Success"),
    emailSenderEmail: nestedString(emailSender, "email", "no-reply@medicaidsuccess.com"),
    caseRefPrefix: nestedString(s, "case_ref_prefix", "MS"),
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">
          Organization branding, chatbot prompt, email sender, and case reference prefix.
        </p>
      </div>
      <SettingsForm defaults={defaults} />
    </div>
  );
}
