import { z } from "zod";

export const submitReferralSchema = z.object({
  clientName: z.string().trim().min(2, "Enter the client's name").max(120),
  clientEmail: z.string().email("Enter a valid email address"),
  clientPhone: z
    .string()
    .max(30)
    .regex(/^[0-9()+\-.\s]*$/, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const referralSettingsSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .max(30)
    .regex(/^[0-9()+\-.\s]*$/, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  emailNotifications: z.boolean(),
  payoutContactPhone: z.string().max(30).optional().or(z.literal("")),
  payoutMethod: z.string().max(80).optional().or(z.literal("")),
  payoutNotes: z.string().max(500).optional().or(z.literal("")),
});

export type SubmitReferralInput = z.infer<typeof submitReferralSchema>;
