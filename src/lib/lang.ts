import "server-only";
import { cookies } from "next/headers";
import type { Lang } from "@/lib/types";

/** Arabic unless the user picked English. */
export async function getLang(): Promise<Lang> {
  return (await cookies()).get("lang")?.value === "en" ? "en" : "ar";
}
