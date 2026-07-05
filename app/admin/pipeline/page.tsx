import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { PipelineBoard, type PipelineCase } from "./pipeline-board";

export const metadata = { title: "Pipeline" };

export default async function PipelinePage() {
  await requireRole("admin");
  const supabase = await createClient();

  const { data: cases } = await supabase
    .from("cases")
    .select("*")
    .order("updated_at", { ascending: false });

  const personIds = [
    ...new Set(
      (cases ?? [])
        .flatMap((c) => [c.customer_id, c.assigned_agent_id])
        .filter((v): v is string => v !== null),
    ),
  ];
  const { data: people } = personIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", personIds)
    : { data: [] as Array<{ id: string; full_name: string | null }> };

  const name = (id: string | null) => people?.find((p) => p.id === id)?.full_name ?? null;

  const rows: PipelineCase[] = (cases ?? []).map((c) => ({
    id: c.id,
    caseRef: c.case_ref,
    status: c.status,
    priority: c.priority,
    clientName: name(c.customer_id),
    agentName: name(c.assigned_agent_id),
    tags: c.tags,
    updatedAt: c.updated_at,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Pipeline</h1>
        <p className="text-muted-foreground">
          Drag cases between stages — the completeness guard blocks moves out of Incomplete until
          checks pass.
        </p>
      </div>
      <PipelineBoard cases={rows} />
    </div>
  );
}
