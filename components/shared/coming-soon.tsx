import { Construction } from "lucide-react";

export function ComingSoon({ title, phase }: { title: string; phase: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed bg-card px-6 py-20 text-center">
      <Construction className="h-8 w-8 text-muted-foreground" aria-hidden />
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        This screen is scheduled for {phase} of the build. The navigation is in place so nothing
        404s in the meantime.
      </p>
    </div>
  );
}
