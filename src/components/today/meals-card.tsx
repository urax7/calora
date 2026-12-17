"use client";

import { useState } from "react";
import { CircleIcon, PlusIcon } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { Card, CardHead } from "@/components/today/card";
import { fmt } from "@/lib/i18n";
import type { QuickMeal } from "@/lib/nutrition";
import { cn } from "@/lib/utils";
import type { ErrorCode, Meal } from "@/lib/types";

export function MealsCard({
  title,
  meals,
  loading,
  error,
  onRetry,
  onOpen,
  quick,
  quickBusy,
  onQuick,
  onDropPhoto,
  onPickPhoto,
}: {
  title: string;
  meals: Meal[];
  loading: boolean;
  error: ErrorCode | null;
  onRetry: () => void;
  onOpen: (meal: Meal) => void;
  quick: QuickMeal[];
  quickBusy: string | null;
  onQuick: (meal: QuickMeal) => void;
  onDropPhoto: (file: File) => void;
  onPickPhoto: () => void;
}) {
  const { t } = useI18n();
  const [dragging, setDragging] = useState(false);

  return (
    <Card className="flex flex-col" aria-labelledby="meals-h">
      <CardHead id="meals-h" title={title} aside={!loading && !error ? t.mealCount(meals.length) : undefined} />

      {error ? (
        <div className="mt-[18px] rounded-xl border border-surface-line bg-surface px-4 py-5 text-center" role="alert">
          <p className="text-sm">{t.loadFailed}</p>
          <p className="mt-1 text-[13px] text-faint">{t.errors[error]}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 rounded-full border border-chip-line px-4 py-1.5 text-sm font-medium hover:bg-card"
          >
            {t.retry}
          </button>
        </div>
      ) : loading ? (
        <div className="mt-[18px] h-[72px] animate-pulse rounded-xl bg-surface" aria-hidden />
      ) : (
        meals.length > 0 && (
          <ul className="scroll-thin mt-[18px] flex max-h-[232px] flex-col gap-2 overflow-y-auto">
            {meals.map((m) => (
              <li key={m.id}>
                <MealRow meal={m} onOpen={() => onOpen(m)} />
              </li>
            ))}
          </ul>
        )
      )}

      <button
        type="button"
        onClick={onPickPhoto}
        onDragOver={(e) => {
          if (![...e.dataTransfer.types].includes("Files")) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = [...e.dataTransfer.files].find((f) => f.type.startsWith("image/"));
          if (file) onDropPhoto(file);
        }}
        className={cn(
          "mt-[14px] flex h-14 w-full items-center justify-center rounded-xl border border-dashed text-[13px] transition-colors",
          dragging ? "border-primary bg-nav-active text-brand-ink" : "border-input text-faint hover:text-muted-foreground",
        )}
      >
        {dragging ? t.dropHere : t.dropHint}
      </button>

      {quick.length > 0 && (
        <div className="mt-[30px]">
          <h3 className="text-[13.5px] font-medium text-muted-foreground">{t.quickAddTitle}</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {quick.map((q) => (
              <li key={q.key}>
                <button
                  type="button"
                  disabled={quickBusy !== null}
                  aria-label={t.quickAddLabel(q.title)}
                  onClick={() => onQuick(q)}
                  className={cn(
                    "flex h-10 items-center gap-2 rounded-full border border-chip-line px-3.5 text-[13px] transition-colors hover:border-primary/60 hover:bg-surface disabled:cursor-wait",
                    quickBusy === q.key && "animate-pulse border-primary/60",
                  )}
                >
                  <PlusIcon className="size-4 text-foreground" aria-hidden />
                  <span>{q.title}</span>
                  <span className="num text-xs text-faint">{fmt(q.calories)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

export function MealRow({ meal, onOpen }: { meal: Meal; onOpen: () => void }) {
  const { t } = useI18n();
  const s = t.macroShort;
  const r = Math.round;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3.5 rounded-xl border border-surface-line bg-surface px-3.5 py-3 text-start transition-colors hover:border-chip-line"
    >
      <span className="grid size-[42px] shrink-0 place-items-center rounded-[10px] bg-tile text-primary" aria-hidden>
        <CircleIcon className="size-[18px]" strokeWidth={2.2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{meal.title}</span>
        <span className="num mt-1 block text-[11.5px] text-faint">
          {meal.time} · {s.protein} {r(meal.total.protein)} · {s.carbs} {r(meal.total.carbs)} · {s.fat} {r(meal.total.fat)}
        </span>
      </span>
      <span className="shrink-0 whitespace-nowrap">
        <span className="num text-[17px] font-bold">{fmt(meal.total.calories)}</span>
        <span className="ms-1 text-[11px] text-faint">{t.kcal}</span>
      </span>
    </button>
  );
}
