"use client";

import { useI18n } from "@/components/i18n-provider";
import { fmt } from "@/lib/i18n";

const SIZE = 248;
const STROKE = 16;
const R = (SIZE - STROKE) / 2 - 8;
const C = 2 * Math.PI * R;

export function ringColor(pct: number) {
  return pct > 1 ? "var(--over)" : pct >= 0.9 ? "var(--amber)" : "var(--primary)";
}

/**
 * The daily budget, drawn as the "o" from the logo: a ring that fills
 * clockwise, with the orange dot marking where the day stands.
 */
export function CalorieRing({ eaten, target, loading }: { eaten: number; target: number; loading?: boolean }) {
  const { t } = useI18n();
  const pct = target > 0 ? eaten / target : 0;
  const fill = Math.min(pct, 1);
  const left = Math.round(target - eaten);
  const over = left < 0;

  return (
    <div
      className="relative mx-auto size-[232px] sm:size-[248px]"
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
          stroke={ringColor(pct)}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${C * fill} ${C}`}
          opacity={fill > 0 ? 1 : 0} // a zero-length arc would still draw its round cap
          style={{ transition: "stroke-dasharray 700ms cubic-bezier(.3,.7,.2,1), stroke 300ms" }}
        />
        {/* The dot sits at the start of the ring and turns with the progress. */}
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
            r={11}
            fill="var(--ember)"
            stroke="var(--background)"
            strokeWidth={4}
            opacity={loading ? 0 : 1}
          />
        </g>
      </svg>

      <div className="absolute inset-0 grid place-content-center text-center">
        {loading ? (
          <span className="mx-auto block h-12 w-28 animate-pulse rounded-lg bg-muted" />
        ) : (
          <>
            <span
              className="num font-display text-[56px] leading-none font-semibold tracking-[-0.03em]"
              style={{ color: over ? "var(--over)" : undefined, fontFamily: "var(--font-poppins)" }}
            >
              {fmt(Math.abs(left))}
            </span>
            <span className="mt-2 text-sm text-muted-foreground">{over ? t.kcalOver : t.kcalLeft}</span>
          </>
        )}
      </div>
    </div>
  );
}
