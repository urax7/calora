import { callN8n } from "@/lib/n8n";
import { rangeSchema, waterSchema } from "@/lib/schemas";
import { fail, ok, readJson, requireSession } from "@/lib/server";
import type { WaterDay } from "@/lib/types";

/** GET /api/water?from=YYYY-MM-DD&to=YYYY-MM-DD: cups per day. Days with no row are left out. */
export async function GET(req: Request) {
  const session = await requireSession();
  if (!session) return fail("unauthorized", 401);

  const params = new URL(req.url).searchParams;
  const parsed = rangeSchema.safeParse({ from: params.get("from"), to: params.get("to") });
  if (!parsed.success) return fail("validation_error", 400);

  const res = await callN8n<{ water: WaterDay[] }>("get_water_range", { username: session.u, ...parsed.data });
  if (!res.ok) return fail(res.error, res.status);

  const water = res.data.water
    .map((d) => ({ date: String(d.date), cups: Math.max(0, Math.round(Number(d.cups) || 0)) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  return ok({ water });
}

/** PUT /api/water: set the cups for one day (replaces the day's value). */
export async function PUT(req: Request) {
  const session = await requireSession();
  if (!session) return fail("unauthorized", 401);

  const parsed = waterSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("validation_error", 400);

  const res = await callN8n<{ water: WaterDay }>("set_water", { username: session.u, ...parsed.data });
  if (!res.ok) return fail(res.error, res.status);

  return ok({ water: { date: parsed.data.date, cups: parsed.data.cups } });
}
