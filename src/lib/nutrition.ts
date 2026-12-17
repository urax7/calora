import type { Lang, Meal, MealItem, Totals } from "@/lib/types";

export const WATER_GOAL = 8;

/** Macro targets in grams from the calorie target: 20% protein, 45% carbs, 35% fat (4/4/9 kcal per gram). */
export function macroTargets(calories: number): Omit<Totals, "calories"> {
  return {
    protein: Math.round((calories * 0.2) / 4),
    carbs: Math.round((calories * 0.45) / 4),
    fat: Math.round((calories * 0.35) / 9),
  };
}

export function sumMeals(meals: Meal[]): Totals {
  return meals.reduce(
    (a, m) => ({
      calories: a.calories + m.total.calories,
      protein: a.protein + m.total.protein,
      carbs: a.carbs + m.total.carbs,
      fat: a.fat + m.total.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

/** A meal the user can log again with one click. */
export type QuickMeal = {
  key: string;
  title: string;
  items: MealItem[];
  calories: number;
  kind: "frequent" | "recent" | "starter";
  count?: number;
  /** When it was last logged (date + time), for sorting. */
  at?: string;
};

type Starter = { key: string; title: Record<Lang, string>; items: Record<Lang, MealItem[]> };

const item = (name: string, quantity: string, calories: number, protein: number, carbs: number, fat: number): MealItem => ({
  name,
  quantity,
  calories,
  protein,
  carbs,
  fat,
});

/** Shown to new users until they have their own meals. Values are typical Egyptian portions. */
const STARTERS: Starter[] = [
  {
    key: "starter-ful",
    title: { ar: "فول وعيش", en: "Ful and bread" },
    items: {
      ar: [item("فول مدمس بالزيت", "طبق متوسط", 250, 14, 30, 8), item("عيش بلدي", "رغيف", 170, 6, 34, 1)],
      en: [item("Ful medames with oil", "1 medium plate", 250, 14, 30, 8), item("Baladi bread", "1 loaf", 170, 6, 34, 1)],
    },
  },
  {
    key: "starter-eggs",
    title: { ar: "بيضتين مسلوقين", en: "2 boiled eggs" },
    items: {
      ar: [item("بيض مسلوق", "2 بيضة كبيرة", 156, 12.6, 1.1, 10.6)],
      en: [item("Boiled eggs", "2 large", 156, 12.6, 1.1, 10.6)],
    },
  },
  {
    key: "starter-coffee",
    title: { ar: "قهوة بلبن", en: "Coffee with milk" },
    items: {
      ar: [item("قهوة بلبن", "كوباية (200 مل)", 90, 5, 8, 4)],
      en: [item("Coffee with milk", "1 cup (200 ml)", 90, 5, 8, 4)],
    },
  },
  {
    key: "starter-chicken",
    title: { ar: "صدور فراخ ورز", en: "Chicken breast and rice" },
    items: {
      ar: [item("صدور فراخ مشوية", "150 جم", 248, 46.5, 0, 5.4), item("رز أبيض بالزيت", "كوباية ونص", 362, 6.5, 68, 6)],
      en: [item("Grilled chicken breast", "150 g", 248, 46.5, 0, 5.4), item("White rice with oil", "1.5 cups", 362, 6.5, 68, 6)],
    },
  },
];

export function starterMeals(lang: Lang): QuickMeal[] {
  return STARTERS.map((s) => {
    const items = s.items[lang];
    return { key: s.key, title: s.title[lang], items, calories: items.reduce((n, i) => n + i.calories, 0), kind: "starter" };
  });
}

const norm = (title: string) => title.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * The user's own meals, grouped by title: the most frequent first (logged 2+ times),
 * then the most recent. The latest copy of each meal is the one that gets logged again.
 */
export function ownMeals(meals: Meal[]): { frequent: QuickMeal[]; recent: QuickMeal[] } {
  const groups = new Map<string, { latest: Meal; count: number }>();
  for (const m of meals) {
    const k = norm(m.title);
    if (!k || m.items.length === 0) continue;
    const g = groups.get(k);
    if (!g) groups.set(k, { latest: m, count: 1 });
    else {
      g.count += 1;
      if (m.date + m.time > g.latest.date + g.latest.time) g.latest = m;
    }
  }
  const all = [...groups.entries()].map(([k, g]) => ({
    key: `own-${k}`,
    title: g.latest.title,
    items: g.latest.items,
    calories: Math.round(g.latest.total.calories),
    count: g.count,
    at: g.latest.date + g.latest.time,
  }));
  const frequent = all
    .filter((m) => m.count >= 2)
    .sort((a, b) => b.count - a.count || b.at.localeCompare(a.at))
    .map((m) => ({ ...m, kind: "frequent" as const }));
  const freqKeys = new Set(frequent.map((m) => m.key));
  const recent = all
    .filter((m) => !freqKeys.has(m.key))
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((m) => ({ ...m, kind: "recent" as const }));
  return { frequent, recent };
}

/** The chips on Today: frequent, then recent, then starters, without repeats. */
export function quickAdd(meals: Meal[], lang: Lang, limit: number): QuickMeal[] {
  const { frequent, recent } = ownMeals(meals);
  const seen = new Set<string>();
  const out: QuickMeal[] = [];
  for (const m of [...frequent, ...recent, ...starterMeals(lang)]) {
    const k = norm(m.title);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(m);
    if (out.length === limit) break;
  }
  return out;
}
