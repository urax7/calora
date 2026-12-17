"use client";

import { api } from "@/lib/client";
import type { ApiResult, Meal, MealDraft, MealItem } from "@/lib/types";

export type Photo = { base64: string; previewUrl: string };

/** What the user gave us: a photo (with an optional note) or a typed description. */
export type MealSource = { kind: "photo"; photo: Photo; note: string } | { kind: "text"; text: string };

export function analyzeMeal(source: MealSource, at: { date: string; time: string }): Promise<ApiResult<{ draft: MealDraft }>> {
  return source.kind === "photo"
    ? api("/api/meals/analyze", {
        method: "POST",
        body: { image_base64: source.photo.base64, mime_type: "image/jpeg", note: source.note, ...at },
      })
    : api("/api/meals/analyze-text", { method: "POST", body: { text: source.text } });
}

export function logMeal(meal: {
  title: string;
  items: MealItem[];
  note: string;
  date: string;
  time: string;
}): Promise<ApiResult<{ meal: Meal }>> {
  return api("/api/meals", { method: "POST", body: meal });
}

export const byTime = (a: Meal, b: Meal) => (a.date + a.time).localeCompare(b.date + b.time);
