import { z } from "zod";

export const requirementSchema = z.object({
  appliesToRole: z.enum(["client", "agent", "referral"]),
  fieldKey: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z][a-z0-9_]*$/, "Use lowercase snake_case (e.g. bank_statement)"),
  fieldLabel: z.string().trim().min(2).max(120),
  fieldType: z.enum(["form_field", "document", "signature"]),
  isRequired: z.boolean(),
});

export const reorderSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(100),
});

export type RequirementInput = z.infer<typeof requirementSchema>;
