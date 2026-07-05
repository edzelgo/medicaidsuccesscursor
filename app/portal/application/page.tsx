import { ensureCase } from "../actions";
import { ApplicationForm } from "./application-form";
import type { Json } from "@/lib/supabase/types";

export const metadata = { title: "My Application" };

function initialValuesFrom(metadata: Json): Record<string, Json> {
  if (typeof metadata !== "object" || metadata === null || Array.isArray(metadata)) return {};
  const { completeness: _completeness, ...fields } = metadata as Record<string, Json>;
  return fields;
}

export default async function ApplicationPage({
  searchParams,
}: {
  searchParams: Promise<{ missing?: string }>;
}) {
  const { missing } = await searchParams;
  const caseRow = await ensureCase();

  const missingKeys = (missing ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-2xl">
      <ApplicationForm
        caseId={caseRow.id}
        caseRef={caseRow.case_ref}
        initialValues={initialValuesFrom(caseRow.metadata)}
        missingKeys={missingKeys}
      />
    </div>
  );
}
