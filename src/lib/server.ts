import "server-only";
import { NextResponse } from "next/server";
import { getSession, type Session } from "@/lib/session";
import type { ErrorCode, Meal, MealItem, Totals } from "@/lib/types";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function fail(error: ErrorCode, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

/** Reads a JSON body. Requiring JSON also blocks plain cross-site form posts. */
export async function readJson(req: Request): Promise<unknown | undefined> {
  if (!req.headers.get("content-type")?.includes("application/json")) return undefined;
  try {
    return await req.json();
  } catch {
    return undefined;
  }
}

export async function requireSession(): Promise<Session | null> {
  return getSession();
}

export function sumTotals(items: MealItem[]): Totals {
  const r = (n: number) => Math.round(n * 10) / 10;
  const t = items.reduce(
    (acc, i) => ({
      calories: acc.calories + i.calories,
      protein: acc.protein + i.protein,
      carbs: acc.carbs + i.carbs,
      fat: acc.fat + i.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
  return { calories: Math.round(t.calories), protein: r(t.protein), carbs: r(t.carbs), fat: r(t.fat) };
}

const num = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** "8:30" -> "08:30". Older rows were stored without the leading zero. */
export function padTime(v: unknown): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(v ?? ""));
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : "00:00";
}

function parseItems(v: unknown): MealItem[] {
  if (Array.isArray(v)) return v as MealItem[];
  if (typeof v !== "string" || !v) return [];
  try {
    const parsed = JSON.parse(v);
    return Array.isArray(parsed)
      ? parsed.map((i) => ({
          name: String(i?.name ?? ""),
          quantity: String(i?.quantity ?? ""),
          calories: num(i?.calories),
          protein: num(i?.protein),
          carbs: num(i?.carbs),
          fat: num(i?.fat),
        }))
      : [];
  } catch {
    return [];
  }
}

/** Turns a sheet row from get_meals / get_meals_range into a Meal. Drops username and row_number. */
export function rowToMeal(row: Record<string, unknown>): Meal {
  return {
    id: String(row.meal_id),
    date: String(row.date ?? ""),
    time: padTime(row.time),
    title: String(row.meal ?? ""),
    items: parseItems(row.items),
    total: { calories: num(row.calories), protein: num(row.protein), carbs: num(row.carbs), fat: num(row.fat) },
    note: String(row.note ?? ""),
  };
}
