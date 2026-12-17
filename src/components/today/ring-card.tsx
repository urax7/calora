"use client";

import { useI18n } from "@/components/i18n-provider";
import { Card } from "@/components/today/card";
import { fmt } from "@/lib/i18n";
import { macroTargets } from "@/lib/nutrition";
import type { Totals } from "@/lib/types";

const SIZE = 216;
const STROKE = 15;
const R = (SIZE - STROKE) / 2 - 2;
const C = 2 * Math.PI * R;

/** The day's budget: the ring from the logo, filling clockwise, with the ember dot where the day stands. */
export function RingCard({ eaten, target, loading }: { eaten: Totals; target: number; loading: boolean }) {
  const { t } = useI18n();
  const pct = target > 0 ? eaten.calories / target : 0;
  const fill = Math.min(pct, 1);
  const left = Math.round(target - eaten.calories);
  const over = left < 0;
  const goals = macroTargets(target);

  return (
    <Card className="flex flex-col items-center pt-[28px]" aria-label={t.dailyTarget}>
      <div
        className="relative size-[216px]"
        role="img"
        aria-label={loading ? undefined : `${fmt(Math.abs(left))} ${over ? t.kcalOver : t.kcalLeft}`}
        aria-busy={loading || undefined}
      >
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full -rotate-90" aria-hidden>
          <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="var(--track)" strokeWidth={STROKE} />
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            fill="none"
            stroke={over ? "var(--over)" : "var(--primary)"}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${C * fill} ${C}`}
            opacity={fill > 0 && !loading ? 1 : 0}
            style={{ transition: "stroke-dasharray 700ms cubic-bezier(.3,.7,.2,1)" }}
          />
          <g
            style={{
              transform: `rotate(${fill * 360}deg)`,
              transformOrigin: "50% 50%",
              transition: "transform 700ms cubic-bezier(.3,.7,.2,1)",
            }}
          >
            <circle
              cx={SIZE / 2 + R}
              cy={SIZE / 2}
              r={10.5}
              fill="var(--ember)"
              stroke="var(--card)"
              strokeWidth={3.5}
              opacity={loading ? 0 : 1}
            />
          </g>
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          {loading ? (
            <span className="mx-auto block h-11 w-28 animate-pulse rounded-lg bg-surface" />
          ) : (
            <>
              <span
                className="num text-[46px] leading-none font-bold tracking-[-0.02em]"
                style={{ fontFamily: "var(--font-poppins)", color: over ? "var(--over)" : undefined }}
              >
                {fmt(Math.abs(left))}
              </span>
              <span className="mt-2.5 text-[15px] text-muted-foreground">{over ? t.kcalOver : t.kcalLeft}</span>
            </>
          )}
        </div>
      </div>

      <p className="mt-[26px] h-5 text-sm text-muted-foreground">
        {!loading && <AteOf eaten={eaten.calories} target={target} />}
      </p>

      <dl className="mt-auto grid w-full grid-cols-3 gap-[14px] pt-5">
        <MacroBar label={t.protein} value={eaten.protein} goal={goals.protein} unit={t.gram} color="var(--primary)" loading={loading} />
        <MacroBar label={t.carbs} value={eaten.carbs} goal={goals.carbs} unit={t.gram} color="var(--ember)" loading={loading} />
        <MacroBar label={t.fat} value={eaten.fat} goal={goals.fat} unit={t.gram} color="var(--amber)" loading={loading} />
      </dl>
    </Card>
  );
}

function AteOf({ eaten, target }: { eaten: number; target: number }) {
  const { t } = useI18n();
  // Split the sentence around the numbers so they can be styled.
  const [a, b, c] = t.ateOf("\u0000", "\u0001").split(/[\u0000\u0001]/);
  return (
    <>
      {a}
      <span className="num font-bold text-foreground">{fmt(eaten)}</span>
      {b}
      <span className="num font-bold text-foreground">{fmt(target)}</span>
      {c}
    </>
  );
}

function MacroBar({
  label,
  value,
  goal,
  unit,
  color,
  loading,
}: {
  label: string;
  value: number;
  goal: number;
  unit: string;
  color: string;
  loading: boolean;
}) {
  const pct = goal > 0 ? Math.min(value / goal, 1) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="num text-sm font-bold" dir="ltr">
          {loading ? "–" : `${Math.round(value)}/${goal}${unit}`}
        </dd>
      </div>
      <div className="mt-2.5 h-[5px] overflow-hidden rounded-full bg-track" aria-hidden>
        <div
          className="h-full rounded-full transition-[width] duration-700"
          style={{ width: `${loading ? 0 : pct * 100}%`, background: color, minWidth: !loading && value > 0 ? 6 : 0 }}
        />
      </div>
    </div>
  );
}
