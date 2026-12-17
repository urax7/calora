"use client";

import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { RingCard } from "@/components/today/ring-card";
import { MealsCard } from "@/components/today/meals-card";
import { WaterCard } from "@/components/today/water-card";
import { WeekCard } from "@/components/today/week-card";
import { Composer } from "@/components/composer";
import { MealDrawer } from "@/components/meal-drawer";
import { useMealReview } from "@/components/meal-review";
import { useI18n } from "@/components/i18n-provider";
import { addDays, formatDay, nowLocal, resizeImage } from "@/lib/client";
import { useApi, useToday, useWater } from "@/lib/hooks";
import { byTime, logMeal } from "@/lib/meal-actions";
import { quickAdd, sumMeals, type QuickMeal } from "@/lib/nutrition";
import type { Meal } from "@/lib/types";

export function TodayView({ target }: { target: number }) {
  const { lang, t } = useI18n();
  const today = useToday();
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked ?? today;
  const [openMeal, setOpenMeal] = useState<Meal | null>(null);
  const [quickBusy, setQuickBusy] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // 30 days ending on the selected day: the week chart and the quick-add chips use them.
  const from = selected ? addDays(selected, -29) : null;
  const meals = useApi<{ meals: Meal[] }>(from && selected ? `/api/meals?from=${from}&to=${selected}` : null);
  const water = useWater(selected ? { from: selected, to: selected } : null);
  const all = useMemo(() => meals.data?.meals ?? [], [meals.data]);

  const dayMeals = all.filter((m) => m.date === selected);
  const eaten = sumMeals(dayMeals);
  const week = useMemo(() => {
    if (!selected) return [];
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(selected, i - 6);
      return { date, calories: Math.round(all.filter((m) => m.date === date).reduce((s, m) => s + m.total.calories, 0)) };
    });
  }, [selected, all]);
  const quick = useMemo(() => quickAdd(all, lang, 4), [all, lang]);

  const isToday = selected !== null && selected === today;
  const loading = meals.loading || selected === null;

  function added(meal: Meal) {
    meals.mutate((d) => ({ meals: [...d.meals, meal].sort(byTime) }));
  }

  const review = useMealReview({
    dateFor: () => selected ?? nowLocal().date,
    onLogged: (meal) => {
      added(meal);
      toast.success(t.mealLogged);
    },
  });

  async function startPhoto(file: File, note: string) {
    try {
      const photo = await resizeImage(file);
      review.start({ kind: "photo", photo, note });
    } catch {
      toast.error(t.photoUnreadable);
    }
  }

  async function quickLog(q: QuickMeal) {
    if (!selected) return;
    setQuickBusy(q.key);
    const res = await logMeal({ title: q.title, items: q.items, note: "", date: selected, time: nowLocal().time });
    setQuickBusy(null);
    if (!res.ok) {
      toast.error(t.errors[res.error]);
      return;
    }
    added(res.data.meal);
    toast.success(t.quickLogged(q.title));
  }

  const dayTitle =
    selected === null
      ? " "
      : isToday
        ? t.today
        : today && selected === addDays(today, -1)
          ? t.yesterday
          : formatDay(selected, lang, { weekday: "long" });

  const navBtn =
    "grid size-10 place-items-center rounded-[10px] border border-card-line bg-card text-foreground transition-colors hover:bg-surface disabled:opacity-35 disabled:hover:bg-card";

  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader
        title={dayTitle}
        subtitle={selected ? formatDay(selected, lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : " "}
        actions={
          <>
            <button
              type="button"
              aria-label={t.prevDay}
              disabled={!selected}
              onClick={() => selected && setPicked(addDays(selected, -1))}
              className={navBtn}
            >
              <ChevronLeftIcon className="size-[18px] rtl:rotate-180" aria-hidden />
            </button>
            <button
              type="button"
              aria-label={t.nextDay}
              disabled={!selected || isToday}
              onClick={() => selected && setPicked(addDays(selected, 1))}
              className={navBtn}
            >
              <ChevronRightIcon className="size-[18px] rtl:rotate-180" aria-hidden />
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-[22px]">
        <RingCard eaten={eaten} target={target} loading={loading} />
        <MealsCard
          title={isToday ? t.todaysMeals : t.mealsOf(dayTitle)}
          meals={dayMeals}
          loading={loading}
          error={meals.error}
          onRetry={meals.reload}
          onOpen={setOpenMeal}
          quick={quick}
          quickBusy={quickBusy}
          onQuick={quickLog}
          onDropPhoto={(f) => startPhoto(f, "")}
          onPickPhoto={() => fileRef.current?.click()}
        />
      </div>

      <div className="mt-[23px] grid grid-cols-[minmax(0,2.06fr)_minmax(0,1fr)] gap-[22px]">
        {selected && <WeekCard days={week} target={target} selected={selected} loading={loading} />}
        <WaterCard
          cups={selected ? water.cupsOn(selected) : 0}
          loading={water.loading || !selected}
          onSet={(n) => selected && water.setCups(selected, n)}
        />
      </div>

      <div className="sticky bottom-0 z-20 mt-auto flex justify-center bg-gradient-to-t from-background from-45% to-transparent pt-[44px] pb-6">
        <Composer
          className="w-full max-w-[778px]"
          disabled={review.busy || !selected}
          onText={(text) => review.start({ kind: "text", text })}
          onPhoto={startPhoto}
        />
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void startPhoto(file, "");
        }}
      />

      {review.element}
      <MealDrawer
        meal={openMeal}
        onClose={() => setOpenMeal(null)}
        onUpdated={(m) => {
          meals.mutate((d) => ({ meals: d.meals.map((x) => (x.id === m.id ? m : x)) }));
          setOpenMeal(m);
        }}
        onDeleted={(id) => {
          meals.mutate((d) => ({ meals: d.meals.filter((x) => x.id !== id) }));
          setOpenMeal(null);
        }}
      />
    </div>
  );
}
