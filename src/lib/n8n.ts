import "server-only";
import { env } from "@/lib/env";
import type { ErrorCode } from "@/lib/types";

export type N8nResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: ErrorCode; message?: string };

const TIMEOUT_MS = 30_000;

const KNOWN_ERRORS: ErrorCode[] = ["validation_error", "not_found", "conflict", "not_food", "internal_error"];

/**
 * Calls the [APP] calora webhook. Runs on the server only: the URL and the
 * secret never reach the browser. Every failure becomes { ok: false, error }.
 */
export async function callN8n<T>(action: string, payload: Record<string, unknown>): Promise<N8nResult<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(env.n8nWebhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-app-secret": env.n8nAppSecret },
      body: JSON.stringify({ action, ...payload }),
      signal: controller.signal,
      cache: "no-store",
    });

    const text = await res.text();
    let body: unknown = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    if (res.ok && body && typeof body === "object" && (body as { ok?: unknown }).ok === true) {
      return { ok: true, status: res.status, data: (body as { data: T }).data };
    }

    if (res.status === 401 || res.status === 403) {
      console.error(`[n8n] ${action}: auth rejected (${res.status}). Check N8N_APP_SECRET.`);
      return { ok: false, status: 502, error: "internal_error" };
    }

    const err = body && typeof body === "object" ? (body as { error?: string; message?: string }) : {};
    const code = KNOWN_ERRORS.includes(err.error as ErrorCode) ? (err.error as ErrorCode) : "internal_error";
    if (code === "internal_error") console.error(`[n8n] ${action}: ${res.status} ${text.slice(0, 300)}`);
    return { ok: false, status: res.status >= 400 ? res.status : 502, error: code, message: err.message };
  } catch (e) {
    const timedOut = e instanceof Error && e.name === "AbortError";
    console.error(`[n8n] ${action}: ${timedOut ? "timeout" : "network error"}`, timedOut ? "" : e);
    return { ok: false, status: timedOut ? 504 : 502, error: timedOut ? "timeout" : "internal_error" };
  } finally {
    clearTimeout(timer);
  }
}
