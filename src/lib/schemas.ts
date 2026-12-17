import { z } from "zod";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.string().regex(/^\d{2}:\d{2}$/);
const macro = z.number().finite().min(0).max(10_000);

export const credentialsSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_.]{3,24}$/),
  password: z.string().min(8).max(128),
});

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(40),
  gender: z.enum(["male", "female"]),
  age: z.number().int().min(13).max(100),
  height_cm: z.number().min(100).max(250),
  weight_kg: z.number().min(30).max(300),
  activity: z.enum(["sedentary", "light", "moderate", "active", "very_active"]),
});

export const mealItemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  quantity: z.string().trim().max(60),
  calories: macro,
  protein: macro,
  carbs: macro,
  fat: macro,
});

const mealBody = {
  title: z.string().trim().min(1).max(120),
  items: z.array(mealItemSchema).min(1).max(30),
  note: z.string().trim().max(200).default(""),
};

export const logMealSchema = z.object({ ...mealBody, date, time });
export const updateMealSchema = z.object(mealBody);

export const analyzeSchema = z.object({
  // ~4 MB of base64 at most: the browser sends a 1024px JPEG, usually ~150 KB.
  image_base64: z
    .string()
    .min(100)
    .max(4_000_000)
    .regex(/^[A-Za-z0-9+/=]+$/),
  mime_type: z.enum(["image/jpeg", "image/png", "image/webp"]),
  note: z.string().trim().max(200).default(""),
  date,
  time,
});

export const rangeSchema = z
  .object({ from: date, to: date })
  .refine((r) => r.from <= r.to, "from must be before to")
  .refine((r) => (Date.parse(r.to) - Date.parse(r.from)) / 86_400_000 <= 31, "range is 31 days at most");

export const mealIdSchema = z.string().regex(/^\d{1,12}$/);

export const analyzeTextSchema = z.object({
  text: z.string().trim().min(2).max(500),
});

export const waterSchema = z.object({
  date,
  cups: z.number().int().min(0).max(30),
});
