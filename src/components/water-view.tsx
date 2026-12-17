"use client";

import { MinusIcon, PlusIcon } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { Card, CardHead } from "@/components/today/card";
import { Cups } from "@/components/today/water-card";
import { DayBars } from "@/components/charts/day-bars";
import { useI18n } from "@/components/i18n-provider";
import { addDays, formatDay, parseISODate } from "@/lib/client";
import { useToday, useWater } from "@/lib/hooks";
import { WATER_GOAL } from "@/lib/nutrition";

export function WaterView() {
  const { t, lang } = useI18n();
  const today = useToday();
  const water = useWater(today ? { from: addDays(today, -13), to: today } : null);
  const cups = today ? water.cupsOn(today) : 0;
  const loading = water.loading || !today;
  const days = today ? Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)) : [];

  const stepBtn =
    "grid size-12 place-items-center rounded-xl border border-water-line text-water transition-colors hover:bg-water/10 disabled:opacity-40";

  return (
    <div className="pb-12">
      <PageHeader title={t.water} subtitle={t.waterLead} />
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] items-start gap-[22px]">
        <Card aria-labelledby="w-today">
          <CardHead id="w-today" title={t.today} />
          <p className="mt-5 text-center" aria-live="polite">
            <span className="num text-[56px] leading-none font-bold" style={{ fontFamily: "var(--font-poppins)" }}>
              {loading ? "–" : cups}
            </span>
            <span className="num ms-2 text-xl text-faint">/ {WATER_GOAL}</span>
          </p>
          <div className="mt-6">
            <Cups size="lg" cups={loading ? 0 : cups} disabled={loading} onSet={(n) => today && water.setCups(today, n)} />
          </div>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              aria-label={t.removeCup}
              disabled={loading || cups <= 0}
              onClick={() => today && water.setCups(today, cups - 1)}
              className={stepBtn}
            >
              <MinusIcon className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              disabled={loading || cups >= 30}
              onClick={() => today && water.setCups(today, cups + 1)}
              className="flex h-12 items-center gap-1.5 rounded-xl bg-water px-6 text-sm font-semibold text-white transition-[filter] hover:brightness-110 disabled:opacity-40"
            >
              <PlusIcon className="size-4" aria-hidden />
              {t.addCup}
            </button>
          </div>
        </Card>

        <Card aria-labelledby="w-14">
          <CardHead id="w-14" title={t.last14} />
          <div className="mt-6">
            {loading ? (
              <div className="h-[180px] animate-pulse rounded-xl bg-surface" aria-hidden />
            ) : (
              <DayBars
                caption={t.last14}
                barWidth={26}
                goal={WATER_GOAL}
                goalLabel={`${WATER_GOAL}`}
                format={(n) => String(n)}
                bars={days.map((d) => {
                  const c = water.cupsOn(d);
                  return {
                    date: d,
                    value: c,
                    label: String(parseISODate(d).getDate()),
                    describe: `${formatDay(d, lang, { weekday: "long", day: "numeric", month: "short" })}: ${t.cupsOf(c, WATER_GOAL)}`,
                    color: "var(--water)",
                    strong: d === today,
                  };
                })}
              />
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
