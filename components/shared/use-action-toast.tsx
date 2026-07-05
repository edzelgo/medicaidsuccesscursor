"use client";

import { useState } from "react";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ToastableResult {
  ok: boolean;
  message?: string;
}

/** Tiny toast for server-action results — every mutation gets feedback. */
export function useActionToast() {
  const [toast, setToast] = useState<{ ok: boolean; message: string } | null>(null);

  function show(result: ToastableResult) {
    if (result.message) {
      setToast({ ok: result.ok, message: result.message });
      setTimeout(() => setToast(null), 6000);
    }
  }

  const node = toast ? (
    <div
      role="status"
      className={cn(
        "fixed bottom-4 right-4 z-50 flex max-w-md items-start gap-2 rounded-lg border p-4 text-sm shadow-lg",
        toast.ok
          ? "border-green-200 bg-green-50 text-green-900"
          : "border-red-200 bg-red-50 text-red-900",
      )}
    >
      {toast.ok ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      ) : (
        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      )}
      {toast.message}
    </div>
  ) : null;

  return { show, node };
}
