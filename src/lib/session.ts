import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";

const COOKIE = "calora_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/** u = username, n = display name, t = daily calorie target (0 until the profile is saved). */
export type Session = { u: string; n: string; t: number };

const key = () => new TextEncoder().encode(env.sessionSecret);

export async function createSession(session: Session) {
  const token = await new SignJWT({ n: session.n, t: session.t })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.u)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return { u: payload.sub, n: String(payload.n ?? ""), t: Number(payload.t ?? 0) };
  } catch {
    return null;
  }
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}
