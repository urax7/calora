"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export type DayBar = {
  date: string;
  value: number;
  /** Short label under the bar (a day letter or a day number). Empty = no label. */
  label: string;
  /** Full text for the tooltip and the table view, e.g. "Mon 14 Dec: 2,400 kcal". */
  describe: string;
  color: string;
  strong?: boolean;
};

/**
 * One series of daily bars, anchored to the baseline. Values above bars (optional),
 * a hover tooltip on each bar, and a hidden table for screen readers.
 */
export function DayBars({
  bars,
  height = 122,
  showValues = true,
  format,
  caption,
  goal,
  goalLabel,
  barWidth = 44,
}: {
  bars: DayBar[];
  height?: number;
  showValues?: boolean;
  format: (n: number) => string;
  caption: string;
  goal?: number;
  goalLabel?: string;
  barWidth?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, goal ?? 0, ...bars.map((b) => b.value));
  const h = (v: number) => (v > 0 ? Math.max(6, (v / max) * height) : 4);

  return (
    <figure className="relative">
      <div className="relative flex items-end" style={{ height: height + (showValues ? 30 : 8) }} aria-hidden>
        {goal !== undefined && goal > 0 && (
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-chip-line"
            style={{ bottom: (goal / max) * height }}
          >
            {goalLabel && (
              <span className="num absolute -top-5 end-0 bg-card ps-2 text-[11px] text-faint">{goalLabel}</span>
            )}
          </div>
        )}
        {bars.map((b, i) => (
          <div
            key={b.date}
            className="relative flex h-full flex-1 flex-col items-center justify-end"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover((x) => (x === i ? null : x))}
          >
            {showValues && (
              <span className={cn("num mb-2.5 text-xs", b.strong ? "text-foreground" : "text-faint")}>
                {format(b.value)}
              </span>
            )}
            <div
              className="rounded-[8px] transition-[height,filter] duration-500"
              style={{
                height: h(b.value),
                width: `min(${barWidth}px, 72%)`,
                background: b.value > 0 ? b.color : "var(--track)",
                filter: hover === i ? "brightness(1.15)" : undefined,
              }}
            />
            {hover === i && (
              <div className="pointer-events-none absolute bottom-full z-10 mb-1 rounded-lg border border-chip-line bg-popover px-2.5 py-1.5 text-xs whitespace-nowrap shadow-lift">
                <span className="num">{b.describe}</span>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-3 flex" aria-hidden>
        {bars.map((b) => (
          <span
            key={b.date}
            className={cn("num flex-1 text-center text-xs", b.strong ? "font-bold text-foreground" : "text-muted-foreground")}
          >
            {b.label}
          </span>
        ))}
      </div>
      <div className="sr-only">
        <table>
        <caption>{caption}</caption>
        <tbody>
          {bars.map((b) => (
            <tr key={b.date}>
              <td>{b.describe}</td>
            </tr>
          ))}
        </tbody>
      </table>
        </div>
    </figure>
  );
}
