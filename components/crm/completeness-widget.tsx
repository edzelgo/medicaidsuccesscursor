import { CheckCircle2, Square } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ChecklistItem } from "@/lib/crm/completeness";
import { cn } from "@/lib/utils";

export function CompletenessWidget({
  checklist,
  actions,
}: {
  checklist: ChecklistItem[];
  actions?: React.ReactNode;
}) {
  const missing = checklist.filter((i) => !i.satisfied);
  const done = checklist.length - missing.length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Completeness</CardTitle>
        <CardDescription>
          {missing.length === 0
            ? "All required items are in — this case is complete."
            : `${done} of ${checklist.length} required items in — ${missing.length} missing.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="h-2 overflow-hidden rounded-full bg-secondary">
          <div
            className={cn(
              "h-full rounded-full transition-all",
              missing.length === 0 ? "bg-green-500" : "bg-amber-400",
            )}
            style={{ width: `${checklist.length === 0 ? 100 : (done / checklist.length) * 100}%` }}
          />
        </div>

        <ul className="space-y-2">
          {checklist.map((item) => (
            <li key={item.field_key} className="flex items-start gap-2 text-sm">
              {item.satisfied ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" aria-hidden />
              ) : (
                <Square className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
              )}
              <span className={cn(!item.satisfied && "font-medium")}>{item.field_label}</span>
            </li>
          ))}
        </ul>

        {actions}
      </CardContent>
    </Card>
  );
}
