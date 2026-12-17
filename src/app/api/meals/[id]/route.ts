import { callN8n } from "@/lib/n8n";
import { mealIdSchema, updateMealSchema } from "@/lib/schemas";
import { fail, ok, padTime, readJson, requireSession, sumTotals } from "@/lib/server";
import type { Meal } from "@/lib/types";

type MealReply = { meal: { meal_id: string | number; date: string; time: string } };

/** PATCH /api/meals/:id: edit a logged meal (title, items, note). */
export async function PATCH(req: Request, ctx: RouteContext<"/api/meals/[id]">) {
  const session = await requireSession();
  if (!session) return fail("unauthorized", 401);

  const id = mealIdSchema.safeParse((await ctx.params).id);
  const parsed = updateMealSchema.safeParse(await readJson(req));
  if (!id.success || !parsed.success) return fail("validation_error", 400);

  const total = sumTotals(parsed.data.items);
  const res = await callN8n<MealReply>("update_meal", {
    username: session.u,
    meal_id: id.data,
    ...parsed.data,
    total,
  });
  if (!res.ok) return fail(res.error, res.status);

  const meal: Meal = {
    id: id.data,
    date: String(res.data.meal.date),
    time: padTime(res.data.meal.time),
    title: parsed.data.title,
    items: parsed.data.items,
    total,
    note: parsed.data.note,
  };
  return ok({ meal });
}

/** DELETE /api/meals/:id */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/meals/[id]">) {
  const session = await requireSession();
  if (!session) return fail("unauthorized", 401);

  const id = mealIdSchema.safeParse((await ctx.params).id);
  if (!id.success) return fail("validation_error", 400);

  const res = await callN8n<{ meal_id: string }>("delete_meal", { username: session.u, meal_id: id.data });
  if (!res.ok) return fail(res.error, res.status);
  return ok({ id: id.data });
}
