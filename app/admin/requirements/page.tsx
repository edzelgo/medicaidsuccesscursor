import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { RequirementsEditor } from "./requirements-editor";

export const metadata = { title: "Requirements" };

export default async function AdminRequirementsPage() {
  await requireRole("admin");
  const supabase = await createClient();

  const { data: requirements } = await supabase
    .from("application_requirements")
    .select("*")
    .order("sort_order");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Completeness requirements</h1>
        <p className="text-muted-foreground">
          Configure what &quot;complete&quot; means per role — drives the checklist, emails, and
          portal upload slots. Drag to reorder.
        </p>
      </div>
      <RequirementsEditor requirements={requirements ?? []} />
    </div>
  );
}
