"use client";

import { useState } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { Card } from "@/components/today/card";
import { MealRow } from "@/components/today/meals-card";
import { MealDrawer } from "@/components/meal-drawer";
import { useI18n } from "@/components/i18n-provider";
import { addDays, formatDay } from "@/lib/client";
import { useApi, useToday } from "@/lib/hooks";
import { fmt } from "@/lib/i18n";
import { sumMeals } from "@/lib/nutrition";
import type { Meal } from "@/lib/types";

const WINDOW = 30;

/** All meals, newest day first, in windows of 30 days. */
export function LogView({ target }: { target: number }) {
  const { t } = useI18n();
  const today = useToday();
  const [windows, setWindows] = useState(1);

  return (
    <div className="pb-12">
      <PageHeader title={t.logTitle} subtitle={t.logLead} />
      {today && (
        <div className="flex max-w-[760px] flex-col gap-[18px]">
          {Array.from({ length: windows }, (_, i) => {
            const to = addDays(today, -i * WINDOW);
            return (
              <LogWindow
                key={to}
                from={addDays(to, -(WINDOW - 1))}
                to={to}
                today={today}
                target={target}
                last={i === windows - 1}
                onMore={() => setWindows((n) => n + 1)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function LogWindow({
  from,
  to,
  today,
  target,
  last,
  onMore,
}: {
  from: string;
  to: string;
  today: string;
  target: number;
  last: boolean;
  onMore: () => void;
}) {
  const { t, lang } = useI18n();
  const res = useApi<{ meals: Meal[] }>(`/api/meals?from=${from}&to=${to}`);
  const [open, setOpen] = useState<Meal | null>(null);

  if (res.loading)
    return (
      <div className="flex flex-col gap-[18px]" aria-hidden>
        {[0, 1].map((i) => (
          <div key={i} className="h-[150px] animate-pulse rounded-[18px] bg-card" />
        ))}
      </div>
    );

  if (res.error)
    return (
      <Card role="alert" className="text-center">
        <p className="text-sm">{t.loadFailed}</p>
        <p className="mt-1 text-[13px] text-faint">{t.errors[res.error]}</p>
        <button
          type="button"
          onClick={res.reload}
          className="mt-3 rounded-full border border-chip-line px-4 py-1.5 text-sm font-medium hover:bg-surface"
        >
          {t.retry}
        </button>
      </Card>
    );

  const byDay = new Map<string, Meal[]>();
  for (const m of res.data?.meals ?? []) byDay.set(m.date, [...(byDay.get(m.date) ?? []), m]);
  const days = [...byDay.keys()].sort().reverse();
  const range = t.rangeOf(
    formatDay(from, lang, { day: "numeric", month: "short" }),
    formatDay(to, lang, { day: "numeric", month: "short" }),
  );

  return (
    <>
      {days.length === 0 && (
        <p className="rounded-[18px] border border-dashed border-input px-4 py-8 text-center text-sm text-faint">
          {t.noMealsRange} <span className="num">({range})</span>
        </p>
      )}
      {days.map((d) => {
        const meals = byDay.get(d)!;
        const total = sumMeals(meals);
        const over = total.calories > target;
        const name =
          d === today ? t.today : d === addDays(today, -1) ? t.yesterday : formatDay(d, lang, { weekday: "long" });
        return (
          <Card key={d} aria-label={name}>
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-[17px] font-bold">
                {name}
                <span className="num ms-2 text-[13px] font-normal text-faint">
                  {formatDay(d, lang, { day: "numeric", month: "long" })}
                </span>
              </h2>
              <p className="text-xs text-faint">
                <span className="num text-[15px] font-bold" style={{ color: over ? "var(--over)" : "var(--foreground)" }}>
                  {fmt(total.calories)}
                </span>{" "}
                / <span className="num">{fmt(target)}</span> {t.kcal}
                {over && <span className="ms-1.5 text-over">({t.kcalOver} {fmt(total.calories - target)})</span>}
              </p>
            </div>
            <ul className="mt-4 flex flex-col gap-2">
              {meals.map((m) => (
                <li key={m.id}>
                  <MealRow meal={m} onOpen={() => setOpen(m)} />
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
      {last && (
        <button
          type="button"
          onClick={onMore}
          className="self-center rounded-full border border-chip-line px-5 py-2.5 text-sm font-medium transition-colors hover:bg-surface"
        >
          {t.olderDays}
        </button>
      )}
      <MealDrawer
        meal={open}
        onClose={() => setOpen(null)}
        onUpdated={(m) => {
          res.mutate((d) => ({ meals: d.meals.map((x) => (x.id === m.id ? m : x)) }));
          setOpen(m);
        }}
        onDeleted={(id) => {
          res.mutate((d) => ({ meals: d.meals.filter((x) => x.id !== id) }));
          setOpen(null);
        }}
      />
    </>
  );
}
