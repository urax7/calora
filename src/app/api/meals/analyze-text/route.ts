import { cookies } from "next/headers";
import { callN8n } from "@/lib/n8n";
import { analyzeTextSchema } from "@/lib/schemas";
import { fail, ok, readJson, requireSession } from "@/lib/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import type { MealDraft } from "@/lib/types";

export const maxDuration = 60;

/** POST /api/meals/analyze-text: a typed meal description in, a draft out. Nothing is saved. */
export async function POST(req: Request) {
  const session = await requireSession();
  if (!session) return fail("unauthorized", 401);

  // Shares the photo budget: both call the AI model.
  if (!rateLimit(`analyze:${session.u}:${clientIp(req)}`, 30, 60 * 60_000)) return fail("rate_limited", 429);

  const parsed = analyzeTextSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("validation_error", 400);

  const lang = (await cookies()).get("lang")?.value === "en" ? "en" : "ar";
  const res = await callN8n<{ meal: MealDraft }>("analyze_text", { username: session.u, lang, text: parsed.data.text });
  if (!res.ok) return fail(res.error, res.status);

  return ok({ draft: res.data.meal });
}
