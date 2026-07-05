// The client application form definition. field_key values MUST match
// application_requirements.field_key rows so the completeness engine,
// the ?missing= deep links, and this form all speak the same language.

export type FieldKind = "text" | "date" | "ssn4" | "number" | "currency" | "signature";

export interface AppField {
  key: string;
  label: string;
  kind: FieldKind;
  required: boolean;
  placeholder?: string;
  help?: string;
}

export interface AppStep {
  id: string;
  title: string;
  description: string;
  fields: AppField[];
}

export const APPLICATION_STEPS: AppStep[] = [
  {
    id: "applicant",
    title: "About the applicant",
    description: "Who is this Medicaid application for?",
    fields: [
      {
        key: "applicant_full_name",
        label: "Applicant full legal name",
        kind: "text",
        required: true,
        placeholder: "As it appears on their ID",
      },
      {
        key: "applicant_dob",
        label: "Date of birth",
        kind: "date",
        required: true,
      },
      {
        key: "applicant_ssn_last4",
        label: "Last 4 digits of Social Security number",
        kind: "ssn4",
        required: true,
        placeholder: "1234",
        help: "We only need the last 4 digits here — never the full number.",
      },
    ],
  },
  {
    id: "household",
    title: "Household & income",
    description: "This determines which eligibility rules apply.",
    fields: [
      {
        key: "household_size",
        label: "Household size",
        kind: "number",
        required: true,
        help: "Include the applicant, their spouse, and dependents living at home.",
      },
      {
        key: "monthly_income",
        label: "Gross monthly income (USD)",
        kind: "currency",
        required: true,
        help: "Before taxes — include Social Security, pensions, and wages. An estimate is fine to start.",
      },
    ],
  },
  {
    id: "authorization",
    title: "Authorization",
    description: "Required so we can work with the state on your behalf.",
    fields: [
      {
        key: "hipaa_authorization",
        label:
          "I authorize Medicaid Success to collect and share the information and documents needed to prepare and submit this Medicaid application (HIPAA authorization).",
        kind: "signature",
        required: true,
      },
    ],
  },
];

export const ALL_FIELDS: AppField[] = APPLICATION_STEPS.flatMap((s) => s.fields);
export const FIELD_BY_KEY = new Map(ALL_FIELDS.map((f) => [f.key, f]));

export function stepIndexForField(fieldKey: string): number {
  return APPLICATION_STEPS.findIndex((s) => s.fields.some((f) => f.key === fieldKey));
}
