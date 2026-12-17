"use client";

import { PlusIcon } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { Card, CardHead } from "@/components/today/card";
import { WATER_GOAL } from "@/lib/nutrition";
import { cn } from "@/lib/utils";

/** 8 cups. Clicking a cup sets the day to that many; clicking the last full cup takes it back. */
export function Cups({
  cups,
  onSet,
  disabled,
  size = "md",
}: {
  cups: number;
  onSet: (n: number) => void;
  disabled?: boolean;
  size?: "md" | "lg";
}) {
  const { t } = useI18n();
  return (
    <ul className={cn("grid grid-cols-8", size === "lg" ? "gap-2.5" : "gap-[6px]")}>
      {Array.from({ length: WATER_GOAL }, (_, i) => {
        const full = i < cups;
        return (
          <li key={i}>
            <button
              type="button"
              disabled={disabled}
              aria-label={t.cupLabel(i + 1)}
              aria-pressed={full}
              onClick={() => onSet(cups === i + 1 ? i : i + 1)}
              className={cn(
                "block w-full rounded-[6px] border-2 border-water transition-colors disabled:opacity-40",
                size === "lg" ? "h-20 rounded-[10px]" : "h-[36px]",
                full ? "bg-water" : "hover:bg-water/15",
              )}
            />
          </li>
        );
      })}
    </ul>
  );
}

export function WaterCard({
  cups,
  loading,
  onSet,
}: {
  cups: number;
  loading: boolean;
  onSet: (n: number) => void;
}) {
  const { t } = useI18n();
  return (
    <Card className="flex flex-col" aria-labelledby="water-h">
      <CardHead
        id="water-h"
        title={t.water}
        aside={
          <span className="num text-base font-bold text-foreground" aria-label={t.cupsOf(cups, WATER_GOAL)}>
            {loading ? "–" : cups} / {WATER_GOAL}
          </span>
        }
      />
      <div className="mt-[18px]">
        <Cups cups={loading ? 0 : cups} onSet={onSet} disabled={loading} />
      </div>
      <button
        type="button"
        disabled={loading || cups >= 30}
        onClick={() => onSet(cups + 1)}
        className="mt-auto flex h-[46px] w-full items-center justify-center gap-1 rounded-xl border border-water-line text-[13px] font-medium text-water transition-colors hover:bg-water/10 disabled:opacity-40"
      >
        <PlusIcon className="size-3.5" aria-hidden />
        {t.addCup}
      </button>
    </Card>
  );
}
