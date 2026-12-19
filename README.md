# Calora

Take a photo of your meal and Calora tells you how many calories it has. You review the result, fix anything that's wrong, and only then save it to your day.

- Arabic and English, with a language toggle (numbers always use Western digits)
- Light and dark themes
- A daily calorie target worked out from your profile (age, height, weight, activity)
- A week strip, plus editing or deleting any saved meal

## How it works

```
Browser  →  Next.js API routes (src/app/api/*)  →  n8n webhook  →  Gemini + Google Sheets
```

The browser only talks to this app's own API routes. The routes check the session, validate input with zod, and call the n8n workflow on the server with a 30s timeout. The webhook URL and the `x-app-secret` never reach the browser.

The workflow is in [`workflow/calora.app.json`](workflow/calora.app.json), and its request and response contract is in [`workflow/calora.contract.md`](workflow/calora.contract.md).

## Run it locally

Requirements: Node 20+ and the `[APP] calora` workflow active in n8n.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

Open http://localhost:3000.

## Environment variables

| Name | What it is |
|---|---|
| `N8N_APP_SECRET` | The same value as the workflow's Header Auth credential (`x-app-secret`) |
| `SESSION_SECRET` | A random string of 32+ characters, used to sign the session cookie |

The n8n webhook URL is not an env var: it is hardcoded in `src/lib/env.ts` (server-only). Change it there if the tunnel or n8n host changes.

Both variables are server-only. Set them in `.env.local` locally and in the Vercel project settings for deployments. Never commit them.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |

## Project layout

```
src/app/            pages (/, /login, /signup, /onboarding, /settings) and API routes
src/components/     UI (today view, meal drawers, calorie ring, forms)
src/lib/            n8n client, session, zod schemas, i18n, rate limit
workflow/           n8n workflow export and contract
```

## Notes

- Sign-up and login are rate-limited in memory. That limit is per server instance, which is enough for a small app.
- Meals are stored in Google Sheets by the workflow. Each meal's items are stored as JSON in the `items` column.
