import { z } from "zod";

export const orgSettingsSchema = z.object({
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Enter a hex color"),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Enter a hex color"),
  chatbotSystemPrompt: z.string().trim().min(20).max(8000),
  emailSenderName: z.string().trim().min(2).max(80),
  emailSenderEmail: z.string().email(),
  caseRefPrefix: z.string().trim().min(2).max(6).regex(/^[A-Z]+$/, "Uppercase letters only"),
});

export type OrgSettingsInput = z.infer<typeof orgSettingsSchema>;
