# Deploying Life Care

Target topology:

| Piece     | Host     | Notes                                  |
| --------- | -------- | -------------------------------------- |
| Frontend  | Vercel   | Vite static build, root dir `frontend` |
| Backend   | Render   | Node web service, root dir `backend`   |
| Postgres  | Neon     | already provisioned + seeded           |
| Redis     | Upstash  | already provisioned (claim within 3 days) |

Config lives in two files, already committed:

- `render.yaml` — Render blueprint for the backend.
- `frontend/vercel.json` — Vercel build + SPA rewrite config.

All real secret values are in your local `backend/.env` (git-ignored). You paste
them into the Render/Vercel dashboards by hand; they are never committed.

---

## 0. Push to GitHub

```bash
git add render.yaml frontend/vercel.json DEPLOY.md
git commit -m "chore: add Render + Vercel deploy config"
git push origin main
```

Repo: https://github.com/Saivignesh-18/hospital-managment.git

---

## 1. Backend on Render

1. Go to https://dashboard.render.com → **New** → **Blueprint**.
2. Connect the GitHub repo `Saivignesh-18/hospital-managment`.
3. Render reads `render.yaml` and proposes a service `lifecare-backend`.
   `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `WEBHOOK_SIGNING_SECRET` are
   auto-generated. You must fill the `sync:false` vars below from `backend/.env`:

   | Env var                   | Where to get it / what to set                                  |
   | ------------------------- | -------------------------------------------------------------- |
   | `DATABASE_URL`            | copy from `backend/.env` (Neon)                                |
   | `DIRECT_URL`              | copy from `backend/.env` (Neon, same value)                    |
   | `REDIS_URL`               | copy from `backend/.env` (Upstash `rediss://…`)                |
   | `UPSTASH_REDIS_REST_URL`  | copy from `backend/.env`                                        |
   | `UPSTASH_REDIS_REST_TOKEN`| copy from `backend/.env`                                        |
   | `CHATBOT_API_KEY`         | copy from `backend/.env` (Groq `gsk_…`)                        |
   | `CORS_ORIGIN`             | your Vercel URL, e.g. `https://lifecare.vercel.app`            |
   | `APP_URL`                 | your Vercel URL, e.g. `https://lifecare.vercel.app`            |
   | `SENTRY_DSN`              | leave blank (optional)                                          |

4. Click **Apply**. First deploy runs:
   - build: `npm ci --include=dev && npx prisma generate && npm run build`
   - start: `npx prisma db push --skip-generate && node dist/server.js`
5. Note the service URL, e.g. `https://lifecare-backend.onrender.com`.
   Health check: `GET /health` should return 200.

> You won't know the Vercel URL yet on the very first pass. Put a placeholder,
> finish step 2, then come back and update `CORS_ORIGIN` + `APP_URL` with the
> real Vercel URL and redeploy (Render → Manual Deploy → Deploy latest commit).

---

## 2. Frontend on Vercel

1. Go to https://vercel.com → **Add New** → **Project** → import the same repo.
2. **Root Directory**: `frontend`  (important — not the repo root).
3. Framework preset: Vite (auto-detected via `vercel.json`).
4. Add environment variables:

   | Env var           | Value                                               |
   | ----------------- | --------------------------------------------------- |
   | `VITE_API_URL`    | `https://lifecare-backend.onrender.com/api/v1`      |
   | `VITE_SOCKET_URL` | `https://lifecare-backend.onrender.com`             |

   (Use your actual Render URL from step 1.5.)
5. **Deploy**. Vercel gives you a URL, e.g. `https://lifecare.vercel.app`.
6. Go back to Render and set `CORS_ORIGIN` + `APP_URL` to this URL, then redeploy.

---

## 3. Claim Upstash (within 3 days)

The Redis DB is a temporary no-signup instance that expires **2026-12-28**.
Claim it to keep it:

- Console: https://upstash.com/start-redis/console/7b482a1d-e35c-4075-913f-49d8aa679605

Sign in / create an Upstash account from that console to make it permanent. The
connection string does not change when you claim it.

---

## 4. Verify

- Open the Vercel URL, log in with a seeded demo account:
  `admin@apollo.lifecare.dev` / `Password123!` (role pills on the login page map
  to `role@<tenant>.lifecare.dev`).
- Check the dashboard loads KPIs, chatbot replies, and real-time updates connect.

---

## Notes & gotchas

- **Render free tier sleeps** after ~15 min idle; first request after sleep takes
  ~30–50s to cold-start. Fine for a demo; upgrade to a paid instance to avoid it.
- **Schema sync on deploy**: `prisma db push` runs on every start. For real
  production use migrations (`prisma migrate deploy`) instead.
- **NODE_ENV=production** is set, so the build forces dev deps with
  `npm ci --include=dev` (TypeScript lives in devDependencies).
- **No background worker** is deployed. Notifications persist inline in the API
  process, so they work without an always-on worker. The BullMQ queue is only
  used for webhooks/email/reports — deploy a separate Render worker later if you
  need those processed.
- **Neon**: using the direct (unpooled) connection string as `DATABASE_URL`.
  For higher concurrency, switch to the pooled URL and keep the direct one as
  `DIRECT_URL`.
