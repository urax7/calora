"use client";

import { useI18n } from "@/components/i18n-provider";
import { formatDay } from "@/lib/client";
import { fmt } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const BAR_MAX = 52;

/**
 * The last 7 days as bars against a dashed goal line. Tapping a day opens it.
 * In Arabic the row runs right to left, so today sits on the left edge.
 */
export function WeekStrip({
  days,
  target,
  selected,
  onSelect,
}: {
  days: { date: string; calories: number }[];
  target: number;
  selected: string;
  onSelect: (date: string) => void;
}) {
  const { lang, t } = useI18n();
  const max = Math.max(target, ...days.map((d) => d.calories)) * 1.05 || 1;
  const goalY = (target / max) * BAR_MAX;

  return (
    <div className="relative mx-auto w-full max-w-[340px]" aria-label={t.week} role="group">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 border-t border-dashed border-border"
        style={{ bottom: 26 + goalY }}
      />
      <ol className="grid grid-cols-7 gap-1.5">
        {days.map((d) => {
          const isSel = d.date === selected;
          const over = d.calories > target;
          const h = d.calories > 0 ? Math.max(4, (d.calories / max) * BAR_MAX) : 4;
          const label = formatDay(d.date, lang, { weekday: "long", day: "numeric", month: "long" });
          return (
            <li key={d.date}>
              <button
                type="button"
                onClick={() => onSelect(d.date)}
                aria-current={isSel ? "date" : undefined}
                aria-label={`${label}: ${fmt(d.calories)} ${t.kcal}`}
                className="group flex h-[86px] w-full flex-col items-center justify-end gap-1.5 rounded-lg pb-1 transition-colors hover:bg-muted/60"
              >
                <span
                  aria-hidden
                  className={cn(
                    "w-2.5 rounded-full transition-[height,background-color] duration-500",
                    isSel ? "bg-primary" : over ? "bg-[color-mix(in_srgb,var(--over)_55%,transparent)]" : "bg-track",
                  )}
                  style={{ height: h }}
                />
                <span
                  aria-hidden
                  className={cn("text-[11px] leading-4", isSel ? "font-semibold text-foreground" : "text-muted-foreground")}
                >
                  {formatDay(d.date, lang, { weekday: "narrow" })}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
