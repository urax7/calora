import { ok } from "@/lib/server";
import { clearSession } from "@/lib/session";

export async function POST() {
  await clearSession();
  return ok({});
}
