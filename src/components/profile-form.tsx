"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/components/i18n-provider";
import { api } from "@/lib/client";
import { fmt } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Activity, ErrorCode, Gender } from "@/lib/types";

export type ProfileDefaults = {
  name: string;
  gender: Gender | "";
  age: string;
  height_cm: string;
  weight_kg: string;
  activity: Activity | "";
};

const ACTIVITIES: Activity[] = ["sedentary", "light", "moderate", "active", "very_active"];

/** Accepts only digits and one dot, and turns Arabic-Indic digits into Western ones. */
const cleanNumber = (v: string) =>
  v
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\d.]/g, "")
    .replace(/(\..*)\./g, "$1")
    .slice(0, 5);

export function ProfileForm({ defaults, mode }: { defaults: ProfileDefaults; mode: "onboarding" | "edit" }) {
  const { t } = useI18n();
  const router = useRouter();
  const id = useId();
  const [v, setV] = useState(defaults);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);

  const set = <K extends keyof ProfileDefaults>(k: K, value: ProfileDefaults[K]) => setV((s) => ({ ...s, [k]: value }));
  const complete = v.name.trim() && v.gender && v.activity && +v.age > 0 && +v.height_cm > 0 && +v.weight_kg > 0;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!complete) return;
    setPending(true);
    setError(null);
    const res = await api<{ daily_target: number }>("/api/profile", {
      method: "POST",
      body: {
        name: v.name.trim(),
        gender: v.gender,
        age: Math.round(+v.age),
        height_cm: +v.height_cm,
        weight_kg: +v.weight_kg,
        activity: v.activity,
      },
    });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    toast.success(`${t.dailyTarget}: ${fmt(res.data.daily_target)} ${t.kcal}`);
    // Onboarding goes on to Today; editing stays here and shows the new goal.
    if (mode === "onboarding") router.replace("/");
    router.refresh();
  }

  const numberField = (key: "age" | "height_cm" | "weight_kg", label: string, unit: string, max: number) => (
    <div className="flex flex-col gap-2">
      <Label htmlFor={`${id}-${key}`} className="text-sm font-medium">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={`${id}-${key}`}
          inputMode="decimal"
          autoComplete="off"
          value={v[key]}
          onChange={(e) => set(key, cleanNumber(e.target.value))}
          aria-invalid={v[key] !== "" && (+v[key] <= 0 || +v[key] > max) ? true : undefined}
          className="num h-13 rounded-lg bg-card pe-12 ps-4 text-[15px]"
        />
        <span className="pointer-events-none absolute inset-y-0 end-4 flex items-center text-[13px] text-muted-foreground">
          {unit}
        </span>
      </div>
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-name`} className="text-sm font-medium">
          {t.name}
        </Label>
        <Input
          id={`${id}-name`}
          autoComplete="given-name"
          maxLength={40}
          value={v.name}
          onChange={(e) => set("name", e.target.value)}
          className="h-13 rounded-lg bg-card px-4 text-[15px]"
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">{t.gender}</legend>
        <div className="grid grid-cols-2 gap-2" role="radiogroup">
          {(["male", "female"] as const).map((g) => (
            <label
              key={g}
              className={cn(
                "flex h-13 cursor-pointer items-center justify-center rounded-lg border bg-card text-[15px] font-medium transition-colors",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                v.gender === g ? "border-primary bg-primary/10 text-brand-ink" : "border-input hover:bg-muted",
              )}
            >
              <input
                type="radio"
                name="gender"
                value={g}
                checked={v.gender === g}
                onChange={() => set("gender", g)}
                className="sr-only"
              />
              {t[g]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-3 gap-3">
        {numberField("age", t.age, t.years, 100)}
        {numberField("height_cm", t.height, t.cm, 250)}
        {numberField("weight_kg", t.weight, t.kg, 300)}
      </div>

      <fieldset>
        <legend className="mb-3 text-sm font-medium">{t.activity}</legend>
        <div className="overflow-hidden rounded-xl border border-border bg-card" role="radiogroup">
          {ACTIVITIES.map((a, i) => {
            const [title, desc] = t.activities[a];
            const checked = v.activity === a;
            return (
              <label
                key={a}
                className={cn(
                  "flex cursor-pointer items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/60",
                  "has-[:focus-visible]:bg-muted",
                  i > 0 && "border-t border-border",
                )}
              >
                <input
                  type="radio"
                  name="activity"
                  value={a}
                  checked={checked}
                  onChange={() => set("activity", a)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors",
                    checked ? "border-primary" : "border-input",
                  )}
                >
                  <span className={cn("size-2.5 rounded-full bg-primary transition-transform", checked ? "scale-100" : "scale-0")} />
                </span>
                <span className="flex flex-col">
                  <span className="text-[15px] font-medium">{title}</span>
                  <span className="text-[13px] leading-relaxed text-muted-foreground">{desc}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-destructive">
        {error ? t.errors[error] : ""}
      </p>

      <Button type="submit" disabled={!complete || pending} className="h-14 rounded-full text-base font-semibold">
        {pending ? t.saving : mode === "onboarding" ? t.saveProfile : t.saveChanges}
      </Button>
    </form>
  );
}
