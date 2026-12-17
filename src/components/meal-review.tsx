"use client";

/* eslint-disable @next/next/no-img-element -- local data: URL preview */
import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/i18n-provider";
import { ItemsList } from "@/components/items-list";
import { nowLocal } from "@/lib/client";
import { fmt } from "@/lib/i18n";
import { analyzeMeal, logMeal, type MealSource } from "@/lib/meal-actions";
import type { ErrorCode, Meal, MealDraft } from "@/lib/types";

type At = { date: string; time: string };
type Step =
  | { kind: "idle" }
  | { kind: "analyzing"; source: MealSource; at: At }
  | { kind: "review"; source: MealSource; at: At; draft: MealDraft }
  | { kind: "logging"; source: MealSource; at: At; draft: MealDraft }
  | { kind: "not_food"; source: MealSource; at: At }
  | { kind: "error"; source: MealSource; at: At; error: ErrorCode };

/** The note saved with a meal: the photo note, or what the user typed. */
const noteOf = (s: MealSource) => (s.kind === "photo" ? s.note : s.text).slice(0, 200);

/**
 * Analyze a photo or a typed meal, show the draft, and save it only when the
 * user says yes ("أسجل الوجبة دي؟"). `dateFor` picks the day the meal goes on.
 */
export function useMealReview({ dateFor, onLogged }: { dateFor: () => string; onLogged: (meal: Meal) => void }) {
  const { t } = useI18n();
  const [step, setStep] = useState<Step>({ kind: "idle" });

  async function run(source: MealSource, at: At) {
    setStep({ kind: "analyzing", source, at });
    const res = await analyzeMeal(source, at);
    if (res.ok) setStep({ kind: "review", source, at, draft: res.data.draft });
    else if (res.error === "not_food") setStep({ kind: "not_food", source, at });
    else setStep({ kind: "error", source, at, error: res.error });
  }

  function start(source: MealSource) {
    void run(source, { date: dateFor(), time: nowLocal().time });
  }

  const element = (
    <ReviewDialog
      step={step}
      onClose={() => setStep({ kind: "idle" })}
      onRetry={() => step.kind === "error" && run(step.source, step.at)}
      onLog={async () => {
        if (step.kind !== "review") return;
        const { source, at, draft } = step;
        setStep({ kind: "logging", source, at, draft });
        const res = await logMeal({ title: draft.title, items: draft.items, note: noteOf(source), ...at });
        if (!res.ok) {
          toast.error(t.errors[res.error]);
          setStep({ kind: "review", source, at, draft });
          return;
        }
        setStep({ kind: "idle" });
        onLogged(res.data.meal);
      }}
    />
  );

  return { start, element, busy: step.kind === "analyzing" || step.kind === "logging" };
}

function ReviewDialog({
  step,
  onClose,
  onRetry,
  onLog,
}: {
  step: Step;
  onClose: () => void;
  onRetry: () => void;
  onLog: () => void;
}) {
  const { t } = useI18n();
  const busy = step.kind === "analyzing" || step.kind === "logging";
  const open = step.kind !== "idle";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent
        showCloseButton={!busy}
        className="max-h-[88dvh] gap-0 overflow-y-auto rounded-[20px] border border-card-line bg-card p-6 sm:max-w-[460px]"
        onInteractOutside={(e) => busy && e.preventDefault()}
        onEscapeKeyDown={(e) => busy && e.preventDefault()}
      >
        {step.kind !== "idle" && <SourcePreview source={step.source} dim={step.kind === "analyzing"} />}

        {step.kind === "analyzing" && (
          <div className="mt-5" aria-live="polite">
            <DialogTitle className="text-lg font-semibold">{t.analyzing}</DialogTitle>
            <DialogDescription className="mt-1 text-[13px] text-faint">{t.analyzingHint}</DialogDescription>
            <div className="mt-5 space-y-2.5" aria-hidden>
              {[72, 56, 64].map((w) => (
                <div key={w} className="h-3.5 animate-pulse rounded bg-surface" style={{ width: `${w}%` }} />
              ))}
            </div>
          </div>
        )}

        {(step.kind === "review" || step.kind === "logging") && (
          <div className="mt-5">
            <div className="flex items-start justify-between gap-4">
              <DialogTitle className="text-lg leading-snug font-semibold">{step.draft.title}</DialogTitle>
              <p className="shrink-0 pt-0.5 whitespace-nowrap">
                <span className="num text-xl font-bold">{fmt(step.draft.total.calories)}</span>
                <span className="ms-1 text-xs text-faint">{t.kcal}</span>
              </p>
            </div>
            <DialogDescription asChild>
              <p className="num mt-2 flex gap-4 text-[13px] text-muted-foreground">
                <Macro label={t.protein} value={step.draft.total.protein} unit={t.gram} color="var(--primary)" />
                <Macro label={t.carbs} value={step.draft.total.carbs} unit={t.gram} color="var(--ember)" />
                <Macro label={t.fat} value={step.draft.total.fat} unit={t.gram} color="var(--amber)" />
              </p>
            </DialogDescription>
            <ItemsList items={step.draft.items} className="mt-4 rounded-xl border border-surface-line bg-surface px-4" />
            {step.draft.notes && <p className="mt-3 text-[13px] leading-[1.7] text-faint">{step.draft.notes}</p>}

            <p className="mt-6 mb-3 text-base font-semibold">{t.logQuestion}</p>
            <div className="grid grid-cols-2 gap-2.5">
              <Button onClick={onLog} disabled={busy} className="h-12 rounded-[10px] text-[15px] font-semibold">
                {step.kind === "logging" ? t.logging : t.logMeal}
              </Button>
              <Button
                variant="outline"
                onClick={onClose}
                disabled={busy}
                className="h-12 rounded-[10px] border-chip-line bg-transparent text-[15px] font-medium"
              >
                {t.skip}
              </Button>
            </div>
          </div>
        )}

        {step.kind === "not_food" && (
          <div className="mt-5" role="alert">
            <DialogTitle className="text-lg font-semibold">{t.notFoodTitle}</DialogTitle>
            <DialogDescription className="mt-1.5 text-sm leading-[1.7] text-muted-foreground">
              {step.source.kind === "photo" ? t.notFoodBody : t.notFoodText}
            </DialogDescription>
            <Button onClick={onClose} className="mt-6 h-12 w-full rounded-[10px] text-[15px] font-semibold">
              {t.close}
            </Button>
          </div>
        )}

        {step.kind === "error" && (
          <div className="mt-5" role="alert">
            <DialogTitle className="text-lg font-semibold">{t.errors[step.error]}</DialogTitle>
            <DialogDescription className="sr-only">{t.errors[step.error]}</DialogDescription>
            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <Button onClick={onRetry} className="h-12 rounded-[10px] text-[15px] font-semibold">
                {t.retry}
              </Button>
              <Button
                variant="outline"
                onClick={onClose}
                className="h-12 rounded-[10px] border-chip-line bg-transparent text-[15px] font-medium"
              >
                {t.close}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function SourcePreview({ source, dim }: { source: MealSource; dim: boolean }) {
  const { t } = useI18n();
  if (source.kind === "photo") {
    return (
      <div className="relative overflow-hidden rounded-xl bg-surface">
        <img
          src={source.photo.previewUrl}
          alt={t.chatPhoto}
          className={`aspect-[16/10] w-full object-cover transition-opacity ${dim ? "opacity-60" : ""}`}
        />
        {dim && (
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-1/3 animate-[scan_1.6s_ease-in-out_infinite_alternate] bg-gradient-to-b from-transparent via-white/25 to-transparent"
          />
        )}
      </div>
    );
  }
  return (
    <figure className="me-8 rounded-xl border border-surface-line bg-surface px-4 py-3">
      <figcaption className="text-xs text-faint">{t.textLabel}</figcaption>
      <p className="mt-1 text-[15px] leading-[1.7]">{source.text}</p>
    </figure>
  );
}

function Macro({ label, value, unit, color }: { label: string; value: number; unit: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="size-2 rounded-full" style={{ background: color }} />
      {label}
      <span className="font-semibold text-foreground">
        {Math.round(value)}
        {unit}
      </span>
    </span>
  );
}
