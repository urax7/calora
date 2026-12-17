"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { XIcon } from "lucide-react";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/components/i18n-provider";
import { ItemsList } from "@/components/items-list";
import { api } from "@/lib/client";
import { fmt } from "@/lib/i18n";
import type { Meal, MealItem } from "@/lib/types";

type EditItem = MealItem & { caloriesText: string };

/** Changing an item's calories scales its macros with it, so the totals stay consistent. */
function withCalories(item: MealItem, calories: number): MealItem {
  const k = item.calories > 0 ? calories / item.calories : 0;
  const r = (n: number) => Math.round(n * k * 10) / 10;
  return { ...item, calories, protein: r(item.protein), carbs: r(item.carbs), fat: r(item.fat) };
}

export function MealDrawer({
  meal,
  onClose,
  onUpdated,
  onDeleted,
}: {
  meal: Meal | null;
  onClose: () => void;
  onUpdated: (meal: Meal) => void;
  onDeleted: (id: string) => void;
}) {
  const { t } = useI18n();
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [items, setItems] = useState<EditItem[]>([]);
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Leave edit mode whenever another meal is opened.
  const [lastId, setLastId] = useState(meal?.id);
  if (meal?.id !== lastId) {
    setLastId(meal?.id);
    setEditing(false);
  }

  function startEdit() {
    if (!meal) return;
    setTitle(meal.title);
    setItems(meal.items.map((i) => ({ ...i, caloriesText: String(Math.round(i.calories)) })));
    setEditing(true);
  }

  const editTotal = items.reduce((s, i) => s + (Number(i.caloriesText) || 0), 0);
  const canSave = title.trim().length > 0 && items.length > 0 && items.every((i) => i.caloriesText !== "");

  async function save() {
    if (!meal || !canSave) return;
    setPending(true);
    const body = {
      title: title.trim(),
      note: meal.note,
      items: items.map(({ caloriesText, ...i }) => withCalories(i, Number(caloriesText) || 0)),
    };
    const res = await api<{ meal: Meal }>(`/api/meals/${meal.id}`, { method: "PATCH", body });
    setPending(false);
    if (!res.ok) {
      toast.error(t.errors[res.error]);
      return;
    }
    toast.success(t.mealUpdated);
    setEditing(false);
    onUpdated(res.data.meal);
  }

  async function remove() {
    if (!meal) return;
    setPending(true);
    const res = await api<{ id: string }>(`/api/meals/${meal.id}`, { method: "DELETE" });
    setPending(false);
    setConfirmDelete(false);
    if (!res.ok) {
      toast.error(t.errors[res.error]);
      return;
    }
    toast.success(t.mealDeleted);
    onDeleted(meal.id);
  }

  return (
    <>
      <Drawer open={meal !== null} onOpenChange={(o) => !o && !pending && onClose()}>
        <DrawerContent>
          {meal && (
            <div className="scroll-thin overflow-y-auto px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {!editing ? (
                <>
                  <DrawerTitle className="text-lg leading-snug font-semibold">{meal.title}</DrawerTitle>
                  <DrawerDescription className="mt-1 text-sm">
                    <span className="num">{meal.time}</span>
                    <span aria-hidden className="mx-2 text-border">
                      |
                    </span>
                    <span className="num font-semibold text-ember">{fmt(meal.total.calories)}</span> {t.kcal}
                  </DrawerDescription>
                  <ItemsList items={meal.items} className="mt-4" />
                  {meal.note && <p className="mt-3 text-[13px] leading-[1.7] text-muted-foreground">{meal.note}</p>}
                  <div className="mt-6 grid grid-cols-2 gap-2.5">
                    <Button
                      variant="outline"
                      onClick={() => setConfirmDelete(true)}
                      className="h-12 rounded-lg bg-transparent text-[15px] font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      {t.delete}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={startEdit}
                      className="h-12 rounded-lg bg-transparent text-[15px] font-medium"
                    >
                      {t.edit}
                    </Button>
                  </div>
                </>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    save();
                  }}
                >
                  <DrawerTitle className="text-lg font-semibold">{t.edit}</DrawerTitle>
                  <DrawerDescription className="sr-only">{meal.title}</DrawerDescription>
                  <div className="mt-4 flex flex-col gap-2">
                    <Label htmlFor={`${id}-title`} className="text-sm font-medium">
                      {t.mealTitle}
                    </Label>
                    <Input
                      id={`${id}-title`}
                      value={title}
                      maxLength={120}
                      onChange={(e) => setTitle(e.target.value)}
                      className="h-12 rounded-lg bg-background px-4 text-[15px]"
                    />
                  </div>
                  <ul className="mt-4 divide-y divide-border">
                    {items.map((item, i) => (
                      <li key={i} className="flex items-center gap-2 py-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm">{item.name}</p>
                          {item.quantity && <p className="truncate text-xs text-muted-foreground">{item.quantity}</p>}
                        </div>
                        <Input
                          aria-label={`${item.name}: ${t.kcal}`}
                          inputMode="numeric"
                          dir="ltr"
                          value={item.caloriesText}
                          onChange={(e) => {
                            const v = e.target.value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "").slice(0, 5);
                            setItems((list) => list.map((x, j) => (j === i ? { ...x, caloriesText: v } : x)));
                          }}
                          className="num h-10 w-20 rounded-lg bg-background px-3 text-center text-sm"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`${t.removeItem}: ${item.name}`}
                          disabled={items.length === 1}
                          onClick={() => setItems((list) => list.filter((_, j) => j !== i))}
                          className="size-10 rounded-full text-muted-foreground"
                        >
                          <XIcon className="size-4" aria-hidden />
                        </Button>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 flex justify-between text-sm">
                    <span className="text-muted-foreground">{t.total}</span>
                    <span>
                      <span className="num font-semibold text-ember">{fmt(editTotal)}</span> {t.kcal}
                    </span>
                  </p>
                  <div className="mt-6 grid grid-cols-2 gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setEditing(false)}
                      disabled={pending}
                      className="h-12 rounded-lg bg-transparent text-[15px] font-medium"
                    >
                      {t.cancel}
                    </Button>
                    <Button type="submit" disabled={!canSave || pending} className="h-12 rounded-lg text-[15px] font-semibold">
                      {pending ? t.saving : t.saveChanges}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </DrawerContent>
      </Drawer>

      <AlertDialog open={confirmDelete} onOpenChange={(o) => !pending && setConfirmDelete(o)}>
        <AlertDialogContent size="sm" className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>{t.deleteQuestion}</AlertDialogTitle>
            <AlertDialogDescription>{t.deleteBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending} className="h-11 rounded-lg">
              {t.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              onClick={(e) => {
                e.preventDefault();
                remove();
              }}
              className="h-11 rounded-lg bg-destructive text-white hover:bg-destructive/90"
            >
              {t.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
