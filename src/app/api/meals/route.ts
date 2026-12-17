import { callN8n } from "@/lib/n8n";
import { logMealSchema, rangeSchema } from "@/lib/schemas";
import { fail, ok, readJson, requireSession, rowToMeal, sumTotals } from "@/lib/server";
import type { Meal } from "@/lib/types";

/** GET /api/meals?from=YYYY-MM-DD&to=YYYY-MM-DD: the signed-in user's meals in that range. */
export async function GET(req: Request) {
  const session = await requireSession();
  if (!session) return fail("unauthorized", 401);

  const params = new URL(req.url).searchParams;
  const parsed = rangeSchema.safeParse({ from: params.get("from"), to: params.get("to") });
  if (!parsed.success) return fail("validation_error", 400);

  const res = await callN8n<{ meals: Record<string, unknown>[] }>("get_meals_range", {
    username: session.u,
    ...parsed.data,
  });
  if (!res.ok) return fail(res.error, res.status);

  const meals = res.data.meals.map(rowToMeal).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  return ok({ meals });
}

/** POST /api/meals: log a meal the user confirmed. */
export async function POST(req: Request) {
  const session = await requireSession();
  if (!session) return fail("unauthorized", 401);

  const parsed = logMealSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("validation_error", 400);
  const { items, ...rest } = parsed.data;

  // The total always comes from the items, never from the browser.
  const total = sumTotals(items);
  const res = await callN8n<{ meal: { meal_id: string } }>("log_meal", { username: session.u, ...rest, items, total });
  if (!res.ok) return fail(res.error, res.status);

  const meal: Meal = {
    id: String(res.data.meal.meal_id),
    date: rest.date,
    time: rest.time,
    title: rest.title,
    items,
    total,
    note: rest.note,
  };
  return ok({ meal }, 201);
}
