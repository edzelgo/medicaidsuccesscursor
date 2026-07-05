"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { contactFormSchema } from "@/lib/validation/lead";

export interface ContactActionState {
  error?: string;
  success?: boolean;
}

export async function submitContactForm(
  _prev: ContactActionState,
  formData: FormData,
): Promise<ContactActionState> {
  const parsed = contactFormSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    message: formData.get("message"),
    company: formData.get("company"),
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }
  // Honeypot tripped — pretend success, log nothing.
  if (parsed.data.company) {
    return { success: true };
  }

  const db = createAdminClient();

  const { data: org } = await db
    .from("organizations")
    .select("id")
    .order("created_at")
    .limit(1)
    .single();

  if (!org) {
    return { error: "Something went wrong on our end. Please call us instead." };
  }

  const { data: lead, error: leadError } = await db
    .from("leads")
    .insert({
      organization_id: org.id,
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      source: "contact_form",
      message: parsed.data.message,
    })
    .select("id")
    .single();

  if (leadError) {
    return { error: "Could not send your message. Please try again or call us." };
  }

  // Webhook-first: Make.com picks this up for lead routing/notification.
  await db.from("automation_events").insert({
    organization_id: org.id,
    event_type: "lead.created",
    payload: { lead_id: lead.id, source: "contact_form" },
    status: "pending",
  });

  return { success: true };
}
