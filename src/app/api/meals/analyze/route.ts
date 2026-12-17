import { cookies } from "next/headers";
import { callN8n } from "@/lib/n8n";
import { analyzeSchema } from "@/lib/schemas";
import { fail, ok, readJson, requireSession } from "@/lib/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import type { MealDraft } from "@/lib/types";

// The AI usually answers in 3–10 seconds; n8n's own timeout is 30 seconds.
export const maxDuration = 60;

/** POST /api/meals/analyze: returns a draft. Nothing is saved. */
export async function POST(req: Request) {
  const session = await requireSession();
  if (!session) return fail("unauthorized", 401);

  if (!rateLimit(`analyze:${session.u}:${clientIp(req)}`, 30, 60 * 60_000)) return fail("rate_limited", 429);

  const parsed = analyzeSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("validation_error", 400);

  const lang = (await cookies()).get("lang")?.value === "en" ? "en" : "ar";
  const res = await callN8n<{ meal: MealDraft }>("analyze_meal", { username: session.u, lang, ...parsed.data });
  if (!res.ok) return fail(res.error, res.status);

  return ok({ draft: res.data.meal });
}
