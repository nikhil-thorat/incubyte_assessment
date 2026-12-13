# Deploying to Railway

This project runs on Railway as **three services** in a single Railway project:

1. **PostgreSQL** — Railway's managed PostgreSQL plugin
2. **`api`** — Express API built from `apps/api/Dockerfile`
3. **`web`** — Next.js frontend built from `apps/web/Dockerfile`

> **Why separate services instead of Docker Compose on Railway?**
> Railway runs each service as its own container with managed PostgreSQL and private networking. The `web` container proxies `/api/*` requests to `api` over Railway's private network (`*.railway.internal`), keeping the `HttpOnly` auth cookie first-party (`SameSite=Lax; Secure`) across all browsers with no cross-origin cookie issues.

---

## Step 1: Push your code to GitHub

Make sure your latest changes (including the Dockerfiles and `railway.json` files) are pushed to GitHub.

---

## Step 2: Create the Railway project and PostgreSQL

1. Go to [railway.com](https://railway.com) and click **New Project**.
2. Click **Add PostgreSQL** (this creates a service named `Postgres`).

---

## Step 3: Add the `api` service

1. Inside the same Railway project, click **+ New → GitHub Repo** and select your repository.
2. Rename the service to **`api`** (Settings → Service Name).
3. Keep **Root Directory** empty (`/`, the repo root) so Docker can access `pnpm-lock.yaml` and `pnpm-workspace.yaml`.
4. Under **Settings → Config-as-code → Railway Config File**, set:
   ```
   apps/api/railway.json
   ```
5. Under **Variables**, add:

| Variable          | Value                                                                                |
| ----------------- | ------------------------------------------------------------------------------------ |
| `NODE_ENV`        | `production`                                                                         |
| `PORT`            | `4000`                                                                               |
| `LOG_LEVEL`       | `info`                                                                               |
| `DATABASE_URL`    | `${{Postgres.DATABASE_URL}}`                                                         |
| `JWT_SECRET`      | A random string of at least 32 characters (e.g. `openssl rand -hex 32`)              |
| `JWT_TTL_SECONDS` | `7200`                                                                               |
| `CORS_ORIGINS`    | `https://${{web.RAILWAY_PUBLIC_DOMAIN}}` _(add once `web` has a public domain)_      |
| `ADMIN_EMAIL`     | Your admin login email (e.g. `admin@example.com`)                                    |
| `ADMIN_PASSWORD`  | Strong admin password (min 8 chars)                                                  |
| `SEED_DEMO`       | `true` _(optional: seeds 12 demo events + `demo@example.com` / `demo-password-123`)_ |

6. Deploy `api`. On startup, `apps/api/scripts/start-prod.sh` automatically:
   - runs `db:migrate` (idempotent)
   - seeds the admin account if `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set (idempotent)
   - seeds demo events/user if `SEED_DEMO=true` (idempotent)
   - starts the API server (`GET /api/health` is used by Railway's healthcheck)

> You do **not** need to generate a public domain for `api` unless you want evaluators to call the API directly. `web` reaches `api` over Railway's private network.

---

## Step 4: Add the `web` service

1. Click **+ New → GitHub Repo** and select the **same repository** again.
2. Rename the service to **`web`**.
3. Keep **Root Directory** empty (`/`).
4. Under **Settings → Config-as-code → Railway Config File**, set:
   ```
   apps/web/railway.json
   ```
5. Under **Variables**, add:

| Variable           | Value                                         |
| ------------------ | --------------------------------------------- |
| `NODE_ENV`         | `production`                                  |
| `API_INTERNAL_URL` | `http://${{api.RAILWAY_PRIVATE_DOMAIN}}:4000` |

_(Do **not** set `NEXT_PUBLIC_API_URL` — leaving it unset makes the browser call `/api/*` on the same origin, which `apps/web/app/api/[...path]/route.ts` forwards to `API_INTERNAL_URL`.)_

6. Under **Settings → Networking → Public Networking**, click **Generate Domain** to get your live `https://<your-app>.up.railway.app` URL.
7. Wait for `web` to finish deploying, then open your public URL and verify:
   - Sign in as demo user (`demo@example.com` / `demo-password-123` if `SEED_DEMO=true`) or admin (`ADMIN_EMAIL` / `ADMIN_PASSWORD`)
   - Browse events, book tickets, cancel a booking, and check `/admin` as admin

---

## Testing the exact production containers locally

Before pushing to Railway, you can test both production Docker images locally with:

```bash
docker compose -f compose.prod.yaml up --build
```

Then open `http://localhost:3000`. Stop and clean up with:

```bash
docker compose -f compose.prod.yaml down
```
