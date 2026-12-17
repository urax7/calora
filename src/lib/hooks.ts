"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { api, nowLocal } from "@/lib/client";
import { useI18n } from "@/components/i18n-provider";
import type { ApiResult, ErrorCode, WaterDay } from "@/lib/types";

// ---------- today (the user's local date; null on the server) ----------

const getLocalToday = () => nowLocal().date;
const subscribeToDay = (onChange: () => void) => {
  window.addEventListener("focus", onChange);
  return () => window.removeEventListener("focus", onChange);
};

export function useToday(): string | null {
  return useSyncExternalStore(subscribeToDay, getLocalToday, () => null);
}

// ---------- GET with loading / error / local edits ----------

export type ApiState<T> = {
  data: T | null;
  error: ErrorCode | null;
  loading: boolean;
  reload: () => void;
  mutate: (fn: (data: T) => T) => void;
};

/** Loads `url` (null = wait). A stale reply for an older url is ignored. */
export function useApi<T>(url: string | null): ApiState<T> {
  const [round, setRound] = useState(0);
  const [res, setRes] = useState<{ key: string; result: ApiResult<T> } | null>(null);
  const key = url ? `${url}#${round}` : null;

  useEffect(() => {
    if (!key || !url) return;
    let live = true;
    api<T>(url).then((result) => {
      if (live) setRes({ key, result });
    });
    return () => {
      live = false;
    };
  }, [key, url]);

  const current = res && res.key === key ? res.result : null;
  return {
    data: current?.ok ? current.data : null,
    error: current && !current.ok ? current.error : null,
    loading: !current,
    reload: () => setRound((n) => n + 1),
    mutate: (fn) =>
      setRes((r) => (r && r.result.ok ? { ...r, result: { ok: true, data: fn(r.result.data) } } : r)),
  };
}

// ---------- water: optimistic, one request at a time, latest value wins ----------

export function useWater(range: { from: string; to: string } | null) {
  const { t } = useI18n();
  const state = useApi<{ water: WaterDay[] }>(range ? `/api/water?from=${range.from}&to=${range.to}` : null);
  const queue = useRef(new Map<string, number>());
  const busy = useRef(false);
  const { mutate, reload } = state;

  const cupsOn = (date: string) => state.data?.water.find((d) => d.date === date)?.cups ?? 0;

  async function flush() {
    if (busy.current) return;
    busy.current = true;
    while (queue.current.size > 0) {
      const [date, cups] = queue.current.entries().next().value as [string, number];
      queue.current.delete(date);
      const res = await api<{ water: WaterDay }>("/api/water", { method: "PUT", body: { date, cups } });
      if (!res.ok) {
        toast.error(t.waterFailed);
        queue.current.clear();
        reload();
      }
    }
    busy.current = false;
  }

  function setCups(date: string, cups: number) {
    const v = Math.max(0, Math.min(30, Math.round(cups)));
    mutate((d) => ({
      water: d.water.some((w) => w.date === date)
        ? d.water.map((w) => (w.date === date ? { ...w, cups: v } : w))
        : [...d.water, { date, cups: v }],
    }));
    queue.current.set(date, v);
    void flush();
  }

  return { ...state, cupsOn, setCups };
}
