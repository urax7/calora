"use client";

import { PageHeader } from "@/components/shell/page-header";
import { Card, CardHead } from "@/components/today/card";
import { DayBars } from "@/components/charts/day-bars";
import { useI18n } from "@/components/i18n-provider";
import { addDays, formatDay, parseISODate } from "@/lib/client";
import { useApi, useToday, useWater } from "@/lib/hooks";
import { fmt } from "@/lib/i18n";
import { macroTargets, WATER_GOAL } from "@/lib/nutrition";
import type { Meal } from "@/lib/types";

const DAYS = 30;

export function ProgressView({ target }: { target: number }) {
  const { t, lang } = useI18n();
  const today = useToday();
  const from = today ? addDays(today, -(DAYS - 1)) : null;
  const meals = useApi<{ meals: Meal[] }>(from && today ? `/api/meals?from=${from}&to=${today}` : null);
  const water = useWater(from && today ? { from, to: today } : null);
  const loading = meals.loading || !from;

  const dates = from ? Array.from({ length: DAYS }, (_, i) => addDays(from, i)) : [];
  const perDay = dates.map((date) => {
    const list = (meals.data?.meals ?? []).filter((m) => m.date === date);
    return {
      date,
      calories: Math.round(list.reduce((s, m) => s + m.total.calories, 0)),
      protein: list.reduce((s, m) => s + m.total.protein, 0),
      carbs: list.reduce((s, m) => s + m.total.carbs, 0),
      fat: list.reduce((s, m) => s + m.total.fat, 0),
    };
  });
  const logged = perDay.filter((d) => d.calories > 0);
  const avg = (k: "calories" | "protein" | "carbs" | "fat") =>
    logged.length ? logged.reduce((s, d) => s + d[k], 0) / logged.length : 0;
  const onTarget = logged.filter((d) => d.calories <= target).length;
  const waterDays = (water.data?.water ?? []).filter((w) => w.cups > 0);
  const avgWater = waterDays.length ? waterDays.reduce((s, w) => s + w.cups, 0) / waterDays.length : 0;
  const goals = macroTargets(target);

  const tiles: [string, React.ReactNode][] = [
    [t.avgCalories, <>{fmt(avg("calories"))} <Unit>{t.perDay}</Unit></>],
    [t.daysLogged, <>{logged.length} <Unit>/ {DAYS}</Unit></>],
    [t.daysOnTarget, <>{onTarget} <Unit>/ {logged.length}</Unit></>],
    [t.avgWater, <>{avgWater.toFixed(1)} <Unit>/ {WATER_GOAL}</Unit></>],
  ];

  return (
    <div className="pb-12">
      <PageHeader title={t.progressTitle} subtitle={t.last30} />

      <dl className="grid grid-cols-4 gap-[18px]">
        {tiles.map(([label, value]) => (
          <Card key={label} className="py-[18px]">
            <dt className="text-xs text-faint">{label}</dt>
            <dd className="num mt-2 text-[26px] leading-none font-bold" style={{ fontFamily: "var(--font-poppins)" }}>
              {loading ? "–" : value}
            </dd>
          </Card>
        ))}
      </dl>

      <Card className="mt-[22px]" aria-labelledby="p-cal">
        <CardHead
          id="p-cal"
          title={t.avgCalories}
          aside={
            <span className="inline-flex items-center gap-3">
              <Key color="var(--bar)" label={t.daysOnTarget} />
              <Key color="var(--over)" label={t.overGoal} />
            </span>
          }
        />
        <div className="mt-8">
          {loading ? (
            <div className="h-[200px] animate-pulse rounded-xl bg-surface" aria-hidden />
          ) : logged.length === 0 ? (
            <p className="py-14 text-center text-sm text-faint">{t.noData}</p>
          ) : (
            <DayBars
              caption={t.last30}
              height={170}
              barWidth={22}
              showValues={false}
              goal={target}
              goalLabel={`${t.targetLine} ${fmt(target)}`}
              format={fmt}
              bars={perDay.map((d, i) => {
                const over = d.calories > target;
                return {
                  date: d.date,
                  value: d.calories,
                  label: i % 5 === 4 || d.date === today ? String(parseISODate(d.date).getDate()) : "",
                  describe: `${formatDay(d.date, lang, { weekday: "short", day: "numeric", month: "short" })}: ${fmt(d.calories)} ${t.kcal}${over ? ` (${t.kcalOver} ${fmt(d.calories - target)})` : ""}`,
                  color: over ? "var(--over)" : d.date === today ? "var(--primary)" : "var(--bar)",
                  strong: d.date === today,
                };
              })}
            />
          )}
        </div>
      </Card>

      <Card className="mt-[22px] max-w-[640px]" aria-labelledby="p-mac">
        <CardHead id="p-mac" title={t.avgMacros} />
        <dl className="mt-5 flex flex-col gap-4">
          {(
            [
              [t.protein, avg("protein"), goals.protein, "var(--primary)"],
              [t.carbs, avg("carbs"), goals.carbs, "var(--ember)"],
              [t.fat, avg("fat"), goals.fat, "var(--amber)"],
            ] as const
          ).map(([label, v, g, color]) => (
            <div key={label}>
              <div className="flex items-baseline justify-between text-sm">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="num font-bold" dir="ltr">
                  {loading ? "–" : `${Math.round(v)}/${g}${t.gram}`}
                </dd>
              </div>
              <div className="mt-2 h-[6px] overflow-hidden rounded-full bg-track" aria-hidden>
                <div className="h-full rounded-full" style={{ width: `${Math.min(1, g ? v / g : 0) * 100}%`, background: color }} />
              </div>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}

function Unit({ children }: { children: React.ReactNode }) {
  return <span className="text-[13px] font-normal text-faint">{children}</span>;
}

function Key({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: color }} />
      {label}
    </span>
  );
}
