// Expected structured fields per document type for AI extraction.

export const DOC_SCHEMAS: Record<string, { fields: string[]; description: string }> = {
  photo_id: {
    description: "Government-issued photo ID (driver license, state ID, passport)",
    fields: ["name", "dob", "id_number", "expires", "anomalies"],
  },
  proof_of_income: {
    description: "Proof of income — pay stub, SSA award letter, pension statement",
    fields: ["income_type", "monthly_amount", "year", "anomalies"],
  },
  bank_statement: {
    description: "Most recent bank statement",
    fields: ["institution", "period", "ending_balance", "anomalies"],
  },
};

export function extractionPrompt(docType: string): string {
  const schema = DOC_SCHEMAS[docType];
  if (!schema) {
    return `Extract any visible structured fields from this document. Return JSON with an "anomalies" string array for anything suspicious (expired, blurry, mismatched names). Unknown doc type "${docType}".`;
  }
  return `This is a ${schema.description}. Extract these fields as JSON: ${schema.fields.join(", ")}. "anomalies" must be a string array (empty if none) — flag expired IDs, poor image quality, name mismatches, or missing pages. Never invent values not visible in the document.`;
}
