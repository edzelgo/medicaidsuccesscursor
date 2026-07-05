"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, CircleAlert, CloudUpload, Loader2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  ALL_FIELDS,
  APPLICATION_STEPS,
  stepIndexForField,
  type AppField,
} from "@/lib/portal/application-fields";
import type { Json } from "@/lib/supabase/types";
import { saveApplicationFields } from "../actions";

type SaveStatus = "idle" | "saving" | "saved" | "error";

interface Props {
  caseId: string;
  caseRef: string;
  initialValues: Record<string, Json>;
  missingKeys: string[];
}

export function ApplicationForm({ caseId, caseRef, initialValues, missingKeys }: Props) {
  const firstMissingStep = missingKeys.length > 0 ? stepIndexForField(missingKeys[0] ?? "") : -1;
  const [step, setStep] = useState(firstMissingStep >= 0 ? firstMissingStep : 0);
  const [values, setValues] = useState<Record<string, Json>>(initialValues);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [saveError, setSaveError] = useState<string>();

  const pendingRef = useRef<Record<string, Json>>({});
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const firstMissingRef = useRef<HTMLDivElement>(null);

  // Scroll the first missing field into view when arriving via a
  // ?missing= email deep link.
  useEffect(() => {
    if (missingKeys.length > 0) {
      firstMissingRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flush = useCallback(async () => {
    const batch = pendingRef.current;
    pendingRef.current = {};
    if (Object.keys(batch).length === 0) return;

    setStatus("saving");
    const result = await saveApplicationFields({ caseId, values: batch });
    if (result.ok) {
      setStatus("saved");
      setSaveError(undefined);
    } else {
      setStatus("error");
      setSaveError(result.error);
    }
  }, [caseId]);

  const queueSave = useCallback(
    (key: string, value: Json) => {
      setValues((prev) => ({ ...prev, [key]: value }));
      pendingRef.current[key] = value;
      if (timerRef.current) clearTimeout(timerRef.current);
      // Debounced autosave — one round-trip per pause in typing.
      timerRef.current = setTimeout(() => void flush(), 800);
    },
    [flush],
  );

  // Flush pending edits when the tab is hidden/closed.
  useEffect(() => {
    const onHide = () => void flush();
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [flush]);

  const requiredFields = useMemo(() => ALL_FIELDS.filter((f) => f.required), []);
  const filledCount = requiredFields.filter((f) => {
    const v = values[f.key];
    return v !== undefined && v !== null && v !== "";
  }).length;
  const progress = Math.round((filledCount / requiredFields.length) * 100);

  const currentStep = APPLICATION_STEPS[step];
  if (!currentStep) return null;
  const isLastStep = step === APPLICATION_STEPS.length - 1;
  const missingSet = new Set(missingKeys);
  let firstMissingAssigned = false;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-baseline justify-between">
          <h1 className="text-2xl font-bold">My application</h1>
          <span className="font-mono text-sm text-muted-foreground">{caseRef}</span>
        </div>
        <p className="text-muted-foreground">
          Everything saves automatically — stop and come back anytime.
        </p>
      </div>

      {/* Progress bar */}
      <div>
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">{progress}% complete</span>
          <SaveIndicator status={status} error={saveError} />
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Step tabs */}
      <nav className="flex gap-2" aria-label="Application steps">
        {APPLICATION_STEPS.map((s, i) => {
          const stepDone = s.fields
            .filter((f) => f.required)
            .every((f) => values[f.key] !== undefined && values[f.key] !== null && values[f.key] !== "");
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(i)}
              aria-current={i === step ? "step" : undefined}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-xs font-medium transition-colors sm:text-sm",
                i === step
                  ? "border-primary bg-primary/5 text-primary"
                  : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {stepDone && <Check className="h-3.5 w-3.5 text-green-600" aria-hidden />}
              {s.title}
            </button>
          );
        })}
      </nav>

      <Card>
        <CardHeader>
          <CardTitle>{currentStep.title}</CardTitle>
          <CardDescription>{currentStep.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {currentStep.fields.map((field) => {
            const isMissing = missingSet.has(field.key);
            const assignRef = isMissing && !firstMissingAssigned;
            if (assignRef) firstMissingAssigned = true;
            return (
              <div key={field.key} ref={assignRef ? firstMissingRef : undefined}>
                <FieldControl
                  field={field}
                  value={values[field.key] ?? null}
                  highlight={isMissing}
                  onChange={(v) => queueSave(field.key, v)}
                />
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={() => setStep(step - 1)} disabled={step === 0}>
          Back
        </Button>
        {isLastStep ? (
          <Link href="/portal/documents" className={buttonVariants()}>
            Continue to documents
          </Link>
        ) : (
          <Button onClick={() => setStep(step + 1)}>Next</Button>
        )}
      </div>
    </div>
  );
}

function SaveIndicator({ status, error }: { status: SaveStatus; error?: string }) {
  if (status === "saving")
    return (
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Saving…
      </span>
    );
  if (status === "saved")
    return (
      <span className="flex items-center gap-1.5 text-green-700">
        <CloudUpload className="h-3.5 w-3.5" aria-hidden /> Saved
      </span>
    );
  if (status === "error")
    return (
      <span className="flex items-center gap-1.5 text-destructive" role="alert">
        <CircleAlert className="h-3.5 w-3.5" aria-hidden /> {error ?? "Save failed"}
      </span>
    );
  return null;
}

function FieldControl({
  field,
  value,
  highlight,
  onChange,
}: {
  field: AppField;
  value: Json;
  highlight: boolean;
  onChange: (value: Json) => void;
}) {
  if (field.kind === "signature") {
    return (
      <label
        className={cn(
          "flex cursor-pointer items-start gap-3 rounded-md border p-4",
          value === true ? "border-green-300 bg-green-50" : "bg-card",
          highlight && "ring-2 ring-amber-400 ring-offset-2",
        )}
      >
        <input
          type="checkbox"
          checked={value === true}
          onChange={(e) => onChange(e.target.checked ? true : null)}
          className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]"
        />
        <span className="text-sm leading-relaxed">{field.label}</span>
      </label>
    );
  }

  const inputType =
    field.kind === "date" ? "date" : field.kind === "number" || field.kind === "currency" ? "number" : "text";

  return (
    <div className={cn("space-y-2", highlight && "rounded-md p-2 ring-2 ring-amber-400")}>
      <Label htmlFor={field.key}>
        {field.label}
        {field.required && <span className="text-destructive"> *</span>}
      </Label>
      <Input
        id={field.key}
        type={inputType}
        inputMode={field.kind === "ssn4" ? "numeric" : undefined}
        maxLength={field.kind === "ssn4" ? 4 : undefined}
        min={field.kind === "number" ? 1 : field.kind === "currency" ? 0 : undefined}
        step={field.kind === "currency" ? "0.01" : undefined}
        placeholder={field.placeholder}
        defaultValue={value === null ? "" : String(value)}
        onChange={(e) => onChange(e.target.value === "" ? null : e.target.value)}
        aria-describedby={field.help ? `${field.key}-help` : undefined}
      />
      {field.help && (
        <p id={`${field.key}-help`} className="text-xs text-muted-foreground">
          {field.help}
        </p>
      )}
      {highlight && (
        <p className="text-xs font-medium text-amber-700">This item was flagged as missing.</p>
      )}
    </div>
  );
}
