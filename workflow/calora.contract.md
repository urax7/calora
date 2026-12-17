# Calora: n8n contract

The Next.js server calls this webhook. The browser never calls it.

- **Workflow:** `[APP] calora` (id `3qNnjr0pjV0BFHg6`), exported to `calora.app.json`
- **URL:** `POST {N8N_BASE}/webhook/app/calora`
- **Auth:** header `x-app-secret: <N8N_APP_SECRET>`. A missing or wrong secret returns `403` with a plain-text body.
- **Body:** JSON with an `action` field. Each action has its own fields, listed below.
- **Responses:** JSON.
  - Success: `{ "ok": true, "data": { ... } }`
  - Failure: `{ "ok": false, "error": "<code>", "message": "<text>" }`

## Error codes (all actions)

| Status | `error` | When |
|---|---|---|
| 400 | `validation_error` | Unknown `action`, a missing or empty required field, or a bad image |
| 404 | `not_found` | `get_user`, `update_meal`, `delete_meal`: nothing matches |
| 403 | (plain text) | The `x-app-secret` header is missing or wrong |
| 500 | `internal_error` | Google Sheets or the AI model failed after retries |

## Actions

### `get_user`: look up a user (used for login)

Request:
```json
{ "action": "get_user", "username": "anas" }
```

| Status | Body |
|---|---|
| 200 | `{ ok, data: { user: { username, password_hash, name, gender, height_cm, weight_kg, age, activity, daily_target, created_at, updated_at, row_number } } }` |
| 404 | `not_found` |

`password_hash` is in the reply. Never send it to the browser.

### `create_user`: sign up

Request:
```json
{ "action": "create_user", "username": "anas", "password_hash": "<bcrypt hash>" }
```

The Next.js server hashes the password with bcrypt. n8n never sees the plain password.

| Status | Body |
|---|---|
| 201 | `{ ok, data: { username } }` |
| 409 | `conflict` (the username is taken) |

### `save_profile`: create or update the profile, and compute the daily target

Request:
```json
{ "action": "save_profile", "username": "anas", "name": "Anas", "gender": "male",
  "height_cm": 180, "weight_kg": 90, "age": 25, "activity": "moderate" }
```

- `gender`: `male` or `female`
- `activity`: `sedentary`, `light`, `moderate`, `active` or `very_active`
- `height_cm`, `weight_kg` and `age` must be numbers above 0.

| Status | Body |
|---|---|
| 200 | `{ ok, data: { profile: { username, name, gender, height_cm, weight_kg, age, activity, daily_target } } }` |

`daily_target` is the Mifflin-St Jeor BMR times an activity factor (1.2 / 1.375 / 1.55 / 1.725 / 1.9).

### `analyze_meal`: analyze a photo (saves nothing)

Returns a **draft**. Nothing is written to the sheet. The app shows the draft and asks the user "Log this meal?". Only on yes does the app call `log_meal`.

Request:
```json
{ "action": "analyze_meal", "username": "anas", "image_base64": "<base64, no data: prefix>",
  "mime_type": "image/jpeg", "note": "fried in 1 tbsp oil", "lang": "ar",
  "date": "2026-12-17", "time": "13:30" }
```

- `note` is optional. `lang` is `ar` or `en`: it sets the language of `title`, the item names and `notes`.
- Resize the image to about 1024px before you send it.

| Status | Body |
|---|---|
| 200 | `{ ok, data: { meal: { title, items: [{ name, quantity, calories, protein, carbs, fat }], total: { calories, protein, carbs, fat }, notes } } }` |
| 422 | `not_food` (`message` says why) |

### `log_meal`: save a meal the user confirmed

Request (the draft from `analyze_meal`, maybe edited by the user):
```json
{ "action": "log_meal", "username": "anas", "date": "2026-12-17", "time": "13:30",
  "title": "Tofu bowl", "note": "",
  "items": [{ "name": "Tofu", "quantity": "100 g", "calories": 145, "protein": 15, "carbs": 3, "fat": 8 }],
  "total": { "calories": 145, "protein": 15, "carbs": 3, "fat": 8 } }
```

- Required: `username`, `date`, `time`, `title`, `items` (not empty), `total.calories` (a number, 0 or more).
- `meal_id` is the n8n execution id. Treat it as a string.

| Status | Body |
|---|---|
| 201 | `{ ok, data: { meal: { meal_id, date, time, title, items, total, note } } }` |

### `update_meal`: edit a logged meal

Request: `{ "action": "update_meal", "username", "meal_id", "title", "items", "total", "note" }`. Same rules as `log_meal`. `date` and `time` do not change.

| Status | Body |
|---|---|
| 200 | `{ ok, data: { meal: { meal_id, date, time, title, items, total, note } } }` |
| 404 | `not_found`: no meal with this `meal_id` **for this user** |

### `delete_meal`: delete a logged meal

Request: `{ "action": "delete_meal", "username": "anas", "meal_id": "700" }`

| Status | Body |
|---|---|
| 200 | `{ ok, data: { meal_id } }` |
| 404 | `not_found`: no meal with this `meal_id` for this user |

### `get_meals`: one user's meals for one day

Request: `{ "action": "get_meals", "username": "anas", "date": "2026-12-17" }`

| Status | Body |
|---|---|
| 200 | `{ ok, data: { meals: [ <meal row> ] } }`, or `meals: []` |

### `get_meals_range`: one user's meals for a date range

Request: `{ "action": "get_meals_range", "username": "anas", "from": "2026-12-11", "to": "2026-12-17" }`

Both dates are included and use `YYYY-MM-DD`. The app keeps the range at 31 days or less.

| Status | Body |
|---|---|
| 200 | `{ ok, data: { meals: [ <meal row> ] } }`, or `meals: []` |

### `analyze_text`: analyze a typed meal description (saves nothing)

Same as `analyze_meal`, but with no photo. It returns a **draft**, and the app asks "Log this meal?" before calling `log_meal`.

Request:
```json
{ "action": "analyze_text", "username": "anas", "text": "طبق كشري وسط وكوباية شاي بسكر", "lang": "ar" }
```

- Required: `username`, `text` (not empty). The app caps `text` at 500 characters.
- When no quantity is given, the model assumes one typical serving and says so in `notes`.

| Status | Body |
|---|---|
| 200 | `{ ok, data: { meal: { title, items, total, notes } } }` (same shape as `analyze_meal`) |
| 422 | `not_food`: the text does not describe food or drink (`message` says why) |

### `set_water`: set the cups of water for one day

Request: `{ "action": "set_water", "username": "anas", "date": "2026-12-17", "cups": 4 }`

- `cups` is a number from 0 to 30, rounded to a whole number. It **replaces** the day's value (one row per user per day).

| Status | Body |
|---|---|
| 200 | `{ ok, data: { water: { date, cups } } }` |

### `get_water_range`: one user's water for a date range

Request: `{ "action": "get_water_range", "username": "anas", "from": "2026-12-11", "to": "2026-12-17" }`

| Status | Body |
|---|---|
| 200 | `{ ok, data: { water: [ { date, cups } ] } }`. Days with no row are missing: treat them as 0. |

### The meal row (from `get_meals` and `get_meals_range`)

`{ row_number, meal_id, username, date, time, meal, calories, protein, carbs, fat, note, created_at, items }`

- `meal` is the title.
- `items` is a **JSON string**. Parse it on the server, with a fallback to `[]` if it is empty or broken.
- `meal_id` comes back as a number here. Convert it to a string.
- Rows saved before 2026-12-17 may show the time without a leading zero (`8:30`). Pad it on the server.

## Storage (Google Sheets)

| Sheet | Columns |
|---|---|
| `calora users` → tab `app_users` | `username, password_hash, name, gender, height_cm, weight_kg, age, activity, daily_target, created_at, updated_at` |
| `calora` → tab `app_meals` | `meal_id, username, date, time, meal, calories, protein, carbs, fat, note, created_at, items` (written with cell format RAW, so `08:30` stays text) |
| `calora` → tab `app_water` | `key, username, date, cups, updated_at`, where `key` = `username|date` (upserted on `key`) |

The Telegram bot's old tabs (`الورقة1`) are not touched.
