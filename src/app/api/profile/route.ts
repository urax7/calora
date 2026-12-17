import { callN8n } from "@/lib/n8n";
import { profileSchema } from "@/lib/schemas";
import { fail, ok, readJson, requireSession } from "@/lib/server";
import { createSession } from "@/lib/session";
import type { Profile } from "@/lib/types";

export async function POST(req: Request) {
  const session = await requireSession();
  if (!session) return fail("unauthorized", 401);

  const parsed = profileSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("validation_error", 400);

  const res = await callN8n<{ profile: Profile }>("save_profile", { username: session.u, ...parsed.data });
  if (!res.ok) return fail(res.error, res.status);

  const target = Number(res.data.profile.daily_target) || 0;
  await createSession({ u: session.u, n: parsed.data.name, t: target });
  return ok({ daily_target: target });
}
