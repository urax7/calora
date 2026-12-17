"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PlusIcon } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { Card } from "@/components/today/card";
import { useI18n } from "@/components/i18n-provider";
import { addDays, nowLocal } from "@/lib/client";
import { useApi, useToday } from "@/lib/hooks";
import { fmt } from "@/lib/i18n";
import { logMeal } from "@/lib/meal-actions";
import { ownMeals, starterMeals, type QuickMeal } from "@/lib/nutrition";
import type { Meal } from "@/lib/types";

export function SavedView() {
  const { t, lang } = useI18n();
  const today = useToday();
  const meals = useApi<{ meals: Meal[] }>(today ? `/api/meals?from=${addDays(today, -29)}&to=${today}` : null);
  const [busy, setBusy] = useState<string | null>(null);

  const { frequent, recent } = useMemo(() => ownMeals(meals.data?.meals ?? []), [meals.data]);
  const own = new Set([...frequent, ...recent].map((m) => m.title.trim().toLowerCase()));
  const starters = starterMeals(lang).filter((s) => !own.has(s.title.trim().toLowerCase()));

  async function log(q: QuickMeal) {
    const at = nowLocal();
    setBusy(q.key);
    const res = await logMeal({ title: q.title, items: q.items, note: "", ...at });
    setBusy(null);
    if (!res.ok) toast.error(t.errors[res.error]);
    else {
      toast.success(t.quickLogged(q.title));
      meals.mutate((d) => ({ meals: [...d.meals, res.data.meal] }));
    }
  }

  const section = (title: string, list: QuickMeal[]) =>
    list.length > 0 && (
      <section className="mt-9 first:mt-0">
        <h2 className="mb-3.5 text-[17px] font-bold">{title}</h2>
        <ul className="grid grid-cols-3 gap-[18px]">
          {list.map((q) => (
            <li key={q.key}>
              <SavedCard meal={q} busy={busy === q.key} disabled={busy !== null} onLog={() => log(q)} />
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <div className="pb-12">
      <PageHeader title={t.savedTitle} subtitle={t.savedLead} />
      {meals.loading ? (
        <ul className="grid grid-cols-3 gap-[18px]" aria-hidden>
          {[0, 1, 2].map((i) => (
            <li key={i} className="h-[178px] animate-pulse rounded-[18px] bg-card" />
          ))}
        </ul>
      ) : (
        <>
          {meals.error && (
            <p role="alert" className="mb-6 text-sm text-destructive">
              {t.errors[meals.error]}
            </p>
          )}
          {section(t.frequentTitle, frequent)}
          {section(t.recentTitle, recent.slice(0, 9))}
          {section(t.startersTitle, starters)}
        </>
      )}
    </div>
  );
}

function SavedCard({ meal, busy, disabled, onLog }: { meal: QuickMeal; busy: boolean; disabled: boolean; onLog: () => void }) {
  const { t } = useI18n();
  const sum = (k: "protein" | "carbs" | "fat") => Math.round(meal.items.reduce((s, i) => s + i[k], 0));
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[15px] leading-snug font-bold">{meal.title}</h3>
        <p className="shrink-0 whitespace-nowrap">
          <span className="num text-[17px] font-bold">{fmt(meal.calories)}</span>
          <span className="ms-1 text-[11px] text-faint">{t.kcal}</span>
        </p>
      </div>
      <p className="num mt-1.5 text-xs text-faint">
        {t.macroShort.protein} {sum("protein")} · {t.macroShort.carbs} {sum("carbs")} · {t.macroShort.fat} {sum("fat")}
        {meal.count ? ` · ${t.timesLogged(meal.count)}` : ""}
      </p>
      <p className="mt-3 line-clamp-2 text-[13px] leading-[1.7] text-muted-foreground">
        {meal.items.map((i) => i.name).join("، ")}
      </p>
      <div className="mt-auto pt-[18px]">
        <button
          type="button"
          onClick={onLog}
          disabled={disabled}
          className="flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] border border-chip-line text-[13px] font-medium transition-colors hover:border-primary/60 hover:bg-surface disabled:opacity-60"
        >
          <PlusIcon className="size-4" aria-hidden />
          {busy ? t.logging : t.logToday}
        </button>
      </div>
    </Card>
  );
}
