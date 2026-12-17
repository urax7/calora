"use client";

import { useI18n } from "@/components/i18n-provider";
import { Card, CardHead } from "@/components/today/card";
import { DayBars } from "@/components/charts/day-bars";
import { formatDay, parseISODate } from "@/lib/client";
import { fmt } from "@/lib/i18n";

/** The 7 days that end on the selected day. Over the goal = red; the selected day = bright green. */
export function WeekCard({
  days,
  target,
  selected,
  loading,
}: {
  days: { date: string; calories: number }[];
  target: number;
  selected: string;
  loading: boolean;
}) {
  const { t, lang } = useI18n();
  const logged = days.filter((d) => d.calories > 0);
  const avg = logged.length ? logged.reduce((s, d) => s + d.calories, 0) / logged.length : 0;

  return (
    <Card aria-labelledby="week-h">
      <CardHead
        id="week-h"
        title={t.thisWeek}
        aside={
          !loading &&
          logged.length > 0 && (
            <>
              {t.avgWord} <span className="num font-bold text-foreground">{fmt(avg)}</span> {t.perDay}
            </>
          )
        }
      />
      <div className="mt-6">
        {loading ? (
          <div className="flex h-[178px] items-end justify-around" aria-hidden>
            {[60, 90, 75, 110, 80, 95, 30].map((v, i) => (
              <div key={i} className="w-[44px] animate-pulse rounded-[8px] bg-surface" style={{ height: v }} />
            ))}
          </div>
        ) : (
          <DayBars
            caption={t.thisWeek}
            format={fmt}
            bars={days.map((d) => {
              const over = d.calories > target;
              const isSel = d.date === selected;
              return {
                date: d.date,
                value: d.calories,
                label: t.dayLetters[parseISODate(d.date).getDay()],
                describe: `${formatDay(d.date, lang, { weekday: "long", day: "numeric", month: "short" })}: ${fmt(d.calories)} ${t.kcal}${over ? ` (${t.kcalOver} ${fmt(d.calories - target)})` : ""}`,
                color: over ? "var(--over)" : isSel ? "var(--primary)" : "var(--bar)",
                strong: isSel,
              };
            })}
          />
        )}
      </div>
    </Card>
  );
}
