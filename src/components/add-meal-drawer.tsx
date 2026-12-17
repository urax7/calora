"use client";

/* eslint-disable @next/next/no-img-element -- local data: URL preview */
import { useId, useState } from "react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/components/i18n-provider";
import { ItemsList } from "@/components/items-list";
import { api, nowLocal } from "@/lib/client";
import { fmt } from "@/lib/i18n";
import type { ErrorCode, Meal, MealDraft } from "@/lib/types";

export type Photo = { base64: string; previewUrl: string };

type Step =
  | { kind: "compose" }
  | { kind: "analyzing" }
  | { kind: "review"; draft: MealDraft; at: { date: string; time: string } }
  | { kind: "logging"; draft: MealDraft; at: { date: string; time: string } }
  | { kind: "not_food" }
  | { kind: "error"; error: ErrorCode };

export function AddMealDrawer({
  photo,
  onClose,
  onChangePhoto,
  onLogged,
}: {
  photo: Photo | null;
  onClose: () => void;
  onChangePhoto: () => void;
  onLogged: (meal: Meal) => void;
}) {
  const { t } = useI18n();
  const id = useId();
  const [note, setNote] = useState("");
  const [step, setStep] = useState<Step>({ kind: "compose" });

  // A new photo starts a new meal (state reset during render, as React recommends).
  const [lastPhoto, setLastPhoto] = useState(photo);
  if (photo !== lastPhoto) {
    setLastPhoto(photo);
    setStep({ kind: "compose" });
  }

  const open = photo !== null;
  const busy = step.kind === "analyzing" || step.kind === "logging";

  function close() {
    if (busy) return;
    setNote("");
    setStep({ kind: "compose" });
    onClose();
  }

  async function analyze() {
    if (!photo) return;
    const at = nowLocal();
    setStep({ kind: "analyzing" });
    const res = await api<{ draft: MealDraft }>("/api/meals/analyze", {
      method: "POST",
      body: { image_base64: photo.base64, mime_type: "image/jpeg", note: note.trim(), ...at },
    });
    if (res.ok) setStep({ kind: "review", draft: res.data.draft, at });
    else if (res.error === "not_food") setStep({ kind: "not_food" });
    else setStep({ kind: "error", error: res.error });
  }

  async function log() {
    if (step.kind !== "review") return;
    const { draft, at } = step;
    setStep({ kind: "logging", draft, at });
    const res = await api<{ meal: Meal }>("/api/meals", {
      method: "POST",
      body: { title: draft.title, items: draft.items, note: note.trim(), ...at },
    });
    if (!res.ok) {
      toast.error(t.errors[res.error]);
      setStep({ kind: "review", draft, at });
      return;
    }
    toast.success(t.mealLogged);
    onLogged(res.data.meal);
    setNote("");
    setStep({ kind: "compose" });
    onClose();
  }

  const reviewing = step.kind === "review" || step.kind === "logging";

  return (
    <Drawer open={open} onOpenChange={(o) => !o && close()} dismissible={!busy}>
      <DrawerContent>
        <div className="scroll-thin overflow-y-auto px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {photo && reviewing ? (
            <>
              <div className="grid grid-cols-[64px_1fr] items-center gap-3.5">
                <img src={photo.previewUrl} alt="" className="size-16 rounded-lg object-cover" />
                <div>
                  <DrawerTitle className="text-lg leading-snug font-semibold">{step.draft.title}</DrawerTitle>
                  <DrawerDescription className="mt-0.5 text-sm">
                    <span className="num font-semibold text-ember">{fmt(step.draft.total.calories)}</span> {t.kcal}
                  </DrawerDescription>
                </div>
              </div>
              <ItemsList items={step.draft.items} className="mt-4" />
              {step.draft.notes && (
                <p className="mt-3 text-[13px] leading-[1.7] text-muted-foreground">{step.draft.notes}</p>
              )}
              <p className="mt-6 mb-3 text-base font-semibold">{t.logQuestion}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  variant="outline"
                  onClick={close}
                  disabled={busy}
                  className="h-13 rounded-lg bg-transparent text-[15px] font-semibold"
                >
                  {t.skip}
                </Button>
                <Button onClick={log} disabled={busy} className="h-13 rounded-lg text-[15px] font-semibold">
                  {step.kind === "logging" ? t.logging : t.logMeal}
                </Button>
              </div>
            </>
          ) : photo ? (
            <>
              <DrawerTitle className="text-lg font-semibold">{t.addMealTitle}</DrawerTitle>
              <DrawerDescription className="sr-only">{t.analyzingHint}</DrawerDescription>

              <div className="relative mt-4 overflow-hidden rounded-xl bg-muted">
                <img
                  src={photo.previewUrl}
                  alt=""
                  className={`aspect-[4/3] w-full object-cover transition-opacity ${step.kind === "analyzing" ? "opacity-60" : ""}`}
                />
                {step.kind === "analyzing" && (
                  <div
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-1/3 animate-[scan_1.6s_ease-in-out_infinite_alternate] bg-gradient-to-b from-transparent via-white/25 to-transparent"
                  />
                )}
              </div>

              {step.kind === "not_food" ? (
                <div className="mt-5" role="alert">
                  <p className="text-base font-semibold">{t.notFoodTitle}</p>
                  <p className="mt-1 text-sm leading-[1.7] text-muted-foreground">{t.notFoodBody}</p>
                  <Button onClick={onChangePhoto} className="mt-5 h-13 w-full rounded-full text-[15px] font-semibold">
                    {t.takeAnother}
                  </Button>
                </div>
              ) : (
                <>
                  <div className="mt-4 flex flex-col gap-2">
                    <Label htmlFor={`${id}-note`} className="text-sm font-medium">
                      {t.noteLabel}
                    </Label>
                    <Textarea
                      id={`${id}-note`}
                      value={note}
                      maxLength={200}
                      rows={2}
                      disabled={busy}
                      placeholder={t.notePlaceholder}
                      onChange={(e) => setNote(e.target.value)}
                      className="min-h-0 resize-none rounded-lg bg-background px-4 py-3 text-[15px]"
                    />
                  </div>

                  <p role="alert" aria-live="polite" className="mt-3 min-h-5 text-sm text-destructive">
                    {step.kind === "error" ? t.errors[step.error] : ""}
                  </p>

                  <div className="mt-1 grid grid-cols-[auto_1fr] gap-2.5">
                    <Button
                      variant="outline"
                      onClick={onChangePhoto}
                      disabled={busy}
                      className="h-13 rounded-lg bg-transparent px-4 text-[15px] font-medium"
                    >
                      {t.changePhoto}
                    </Button>
                    <Button onClick={analyze} disabled={busy} className="h-13 rounded-lg text-[15px] font-semibold">
                      {step.kind === "analyzing" ? t.analyzing : step.kind === "error" ? t.retry : t.analyze}
                    </Button>
                  </div>
                  {step.kind === "analyzing" && (
                    <p className="mt-3 text-center text-[13px] text-muted-foreground" aria-live="polite">
                      {t.analyzingHint}
                    </p>
                  )}
                </>
              )}
            </>
          ) : null}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
