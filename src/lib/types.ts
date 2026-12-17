// Shared by server and browser. No secrets here.

export type ErrorCode =
  | "validation_error"
  | "not_found"
  | "conflict"
  | "not_food"
  | "internal_error"
  | "timeout"
  | "unauthorized"
  | "rate_limited"
  | "invalid_credentials"
  | "network";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ErrorCode };

export type MealItem = {
  name: string;
  quantity: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type Totals = { calories: number; protein: number; carbs: number; fat: number };

/** What analyze_meal returns: a draft, not saved yet. */
export type MealDraft = { title: string; items: MealItem[]; total: Totals; notes: string };

export type Meal = {
  id: string;
  date: string; // YYYY-MM-DD, the user's local date
  time: string; // HH:MM
  title: string;
  items: MealItem[];
  total: Totals;
  note: string;
};

export type Gender = "male" | "female";
export type Activity = "sedentary" | "light" | "moderate" | "active" | "very_active";

export type Profile = {
  name: string;
  gender: Gender;
  height_cm: number;
  weight_kg: number;
  age: number;
  activity: Activity;
  daily_target: number;
};

export type Lang = "ar" | "en";

/** Cups of water on one day. Days with no row count as 0. */
export type WaterDay = { date: string; cups: number };
