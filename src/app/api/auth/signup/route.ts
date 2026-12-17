import bcrypt from "bcryptjs";
import { callN8n } from "@/lib/n8n";
import { credentialsSchema } from "@/lib/schemas";
import { fail, ok, readJson } from "@/lib/server";
import { createSession } from "@/lib/session";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const parsed = credentialsSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("validation_error", 400);
  const { username, password } = parsed.data;

  if (!rateLimit(`signup:${clientIp(req)}`, 5, 60 * 60_000)) return fail("rate_limited", 429);

  const password_hash = await bcrypt.hash(password, 10);
  const res = await callN8n<{ username: string }>("create_user", { username, password_hash });
  if (!res.ok) return fail(res.error, res.status);

  await createSession({ u: username, n: "", t: 0 });
  return ok({ needsProfile: true }, 201);
}
