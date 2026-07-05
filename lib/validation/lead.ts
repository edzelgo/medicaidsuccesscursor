import { z } from "zod";

export const contactFormSchema = z.object({
  name: z.string().min(2, "Enter your name").max(120),
  email: z.string().email("Enter a valid email address"),
  phone: z
    .string()
    .max(30)
    .regex(/^[0-9()+\-.\s]*$/, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  message: z.string().min(10, "Tell us a little about your situation").max(4000),
  // Honeypot — real users never fill this hidden field.
  company: z.string().max(0).optional().or(z.literal("")),
});

export type ContactFormInput = z.infer<typeof contactFormSchema>;
