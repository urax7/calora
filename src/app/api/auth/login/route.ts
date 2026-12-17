import bcrypt from "bcryptjs";
import { callN8n } from "@/lib/n8n";
import { credentialsSchema } from "@/lib/schemas";
import { fail, ok, readJson } from "@/lib/server";
import { createSession } from "@/lib/session";
import { clientIp, rateLimit } from "@/lib/rate-limit";

// Compared against when the user does not exist, so both cases take the same time.
const DUMMY_HASH = "$2b$10$5LYioCpd0v3lrXIfvz7RWu51Z7GUdAPLsq0IZO4K2FeManqlZWyeW";

type UserRow = { username: string; password_hash: string; name?: string; daily_target?: number | string };

export async function POST(req: Request) {
  const parsed = credentialsSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("invalid_credentials", 401);
  const { username, password } = parsed.data;

  if (!rateLimit(`login:${clientIp(req)}:${username}`, 10, 10 * 60_000)) return fail("rate_limited", 429);

  const res = await callN8n<{ user: UserRow }>("get_user", { username });
  if (!res.ok && res.error !== "not_found") return fail(res.error, res.status);

  const user = res.ok ? res.data.user : null;
  const match = await bcrypt.compare(password, user?.password_hash || DUMMY_HASH);
  if (!user || !match) return fail("invalid_credentials", 401);

  const target = Number(user.daily_target) || 0;
  await createSession({ u: user.username, n: String(user.name ?? ""), t: target });
  return ok({ needsProfile: target === 0 });
}
