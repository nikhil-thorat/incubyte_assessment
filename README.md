# Incubyte Event Ticket Booking System

A full-stack Event Ticket Booking System built with **Node.js, TypeScript, Express, PostgreSQL, and Next.js**, focused on transactional concurrency correctness, Test-Driven Development (TDD), clean layered architecture, and a refined responsive UI.

## Table of Contents

- [Core Capabilities](#core-capabilities)
- [Live Deployment](#live-deployment)
- [Quick Start (One Command)](#quick-start-one-command)
- [Project Navigation](#project-navigation)
- [Architecture](#architecture)
- [Technology Stack & Key Decisions](#technology-stack--key-decisions)
- [Environment Variables](#environment-variables)
- [Manual Setup, Migrations & Seeding](#manual-setup-migrations--seeding)
- [API Reference](#api-reference)
- [Concurrency Correctness](#concurrency-correctness)
- [Test Report](#test-report)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)

---

## Core Capabilities

- **Authentication & Role-Based Access**: Argon2id password hashing, JWT signed via `jose` stored in an `HttpOnly; SameSite=Lax` cookie (`auth_token`), strict `user` vs. `admin` role guards, and controlled admin seeding (public registration can never self-assign `admin`).
- **Event Discovery & Search**: Upcoming event listings with city-based recommendations, rich Markdown event detail pages, and composable multi-filter search (name, venue, city, category, inclusive date range, inclusive price range).
- **Concurrency-Safe Ticketing**: Atomic seat reservation and booking creation inside a single PostgreSQL transaction (prevents overselling under burst traffic), booking-time price snapshots (integer INR paise), and atomic single-use cancellation that restores inventory exactly once.
- **Admin Dashboard**: Full CRUD for events with a live Notion-style Markdown editor, atomic seat top-ups (`add-seats`), booking-history deletion protection (`RESTRICT`), and admin user management (role updates and safe deletion guards).
- **Operational Readiness**: Structured JSON request logging with `X-Request-Id` correlation (Pino), graceful shutdown, Dockerized production builds, Railway config-as-code, and GitHub Actions CI running both API (with real PostgreSQL) and Web checks.

---

## Live Deployment

- **Live App (Railway):** [https://web-production-8970a798.up.railway.app/](https://web-production-8970a798.up.railway.app/)
- **Deployment Guide:** [docs/deployment.md](docs/deployment.md)
- **Demo Account (when `SEED_DEMO=true`):** `demo@example.com` / `demo-password-123`

---

## Quick Start (One Command)

### Option 1: One-Command Local Dev (Recommended for reviewers)

**Requirements:** Node.js `>=22`, `pnpm@12.14.0` (`corepack enable`), and Docker with Compose.

```bash
pnpm install && pnpm dev:local
```

What `pnpm dev:local` does automatically:

1. Copies `.env.example` → `.env` (if `.env` does not exist yet).
2. Starts PostgreSQL 17 via Docker Compose and waits until it is healthy.
3. Creates the dedicated `incubyte_test` database (if missing) so tests work immediately.
4. Applies all PostgreSQL migrations (`db:migrate`).
5. Seeds the initial admin account (`seed:admin`) and 12 demo events + demo user (`seed:demo`).
6. Starts **both** the API (`http://localhost:4000`) and Next.js frontend (`http://localhost:3000`) in one terminal.

**Local accounts after setup:**

- **Demo user:** `demo@example.com` / `demo-password-123`
- **Admin user:** `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env` (defaults in `.env.example`: `admin@example.com` / `replace-with-a-strong-password`)

Stop PostgreSQL when finished:

```bash
docker compose down
# Add -v only if you want to wipe the local database volume
```

### Option 2: One-Command Production Docker Preview (No Node/pnpm required)

Run the exact production Docker images (PostgreSQL + auto-migrated API + standalone Next.js with same-origin `/api/*` proxy):

```bash
docker compose -f compose.prod.yaml up --build
```

Open `http://localhost:3000`. Stop with `docker compose -f compose.prod.yaml down`.

---

## Project Navigation

```text
.
├── apps/
│   ├── api/                      # Express 5 + TypeScript + PostgreSQL API
│   │   ├── migrations/           # node-pg-migrate schema migrations (up & down)
│   │   ├── scripts/              # Production container entrypoint (migrate + seed + start)
│   │   ├── src/
│   │   │   ├── auth/             # Argon2id hashing & JWT sign/verify (jose)
│   │   │   ├── config/           # Fail-fast Zod environment validation
│   │   │   ├── controllers/      # Thin HTTP handlers
│   │   │   ├── errors/           # Typed application errors
│   │   │   ├── http/             # Cookie helpers & Zod request validation
│   │   │   ├── logging/          # Pino structured logger
│   │   │   ├── middleware/       # Request ID, logging, CORS, auth, role, error handler
│   │   │   ├── repositories/     # Parameterised SQL queries & row mapping
│   │   │   ├── routes/           # Express route tables
│   │   │   ├── scripts/          # migrate.ts, seed-admin.ts, seed-demo.ts
│   │   │   ├── services/         # Business rules & transaction boundaries
│   │   │   ├── storage/          # PostgreSQL pool, withTransaction, PG error helpers
│   │   │   └── validators/       # Zod request schemas
│   │   ├── tests/
│   │   │   ├── unit/             # Pure unit tests (validators, auth, middleware, config)
│   │   │   └── integration/      # Real PostgreSQL, HTTP (Supertest), & concurrency tests
│   │   ├── Dockerfile
│   │   └── railway.json
│   └── web/                      # Next.js 16 App Router + Tailwind CSS 4 + shadcn/ui
│       ├── app/
│       │   ├── api/[...path]/    # Runtime same-origin reverse proxy for production cookies
│       │   ├── login/ & register/# 2-step registration & live pass preview
│       │   ├── events/           # Explore filters, cards, & /events/[id] detail + booking
│       │   ├── bookings/         # Personal bookings & cancellation flow
│       │   └── admin/            # Overview, event CRUD + Markdown editor, user management
│       ├── components/           # Auth context, booking controls, Markdown editor/renderer
│       ├── lib/                  # Typed API client & domain fetch helpers
│       ├── Dockerfile
│       └── railway.json
├── docs/
│   ├── api.md                    # Complete HTTP API contract & status codes
│   └── deployment.md             # Step-by-step Railway deployment guide
├── prompts/                      # Complete unedited AI conversation histories
│   ├── opencode/                 # Backend TDD & initial frontend sessions
│   └── antigravity/              # Frontend polish, deployment, & release sessions
├── public/                       # Application screenshots embedded below
├── scripts/
│   ├── setup.mjs                 # Idempotent local DB bootstrap, migration, & seeding
│   └── dev.mjs                   # Runs API + Web together with clean shutdown
├── .github/workflows/ci.yml      # CI: API (with Postgres 17) + Web lint/typecheck/test/build
├── compose.yaml                  # Local development PostgreSQL
├── compose.prod.yaml             # Local production-image verification stack
└── spec.md                       # Engineering specification
```

---

## Architecture

### System & Request Flow

```mermaid
flowchart LR
  Browser["Browser (Next.js UI)"]
  Proxy["Next.js Route Handler<br/>/api/[...path] (Prod)"]
  API["Express 5 API<br/>Routes -> Middleware -> Validators -> Controllers"]
  Service["Service Layer<br/>Business Rules & Transactions"]
  Repo["Repository Layer<br/>Parameterised SQL (pg)"]
  PG[("PostgreSQL 17<br/>Constraints & Row Locks")]

  Browser -->|"Same-origin /api/* (Prod)<br/>or localhost:4000 (Dev)"| Proxy
  Proxy -->|"Internal HTTP (Private Network)<br/>Forwards Cookie & Set-Cookie"| API
  API --> Service --> Repo --> PG
```

### Layered Backend Responsibilities

| Layer                                  | Responsibility                                                                                                                      |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Routes** (`src/routes/`)             | Declares HTTP paths, authentication middleware, and `requireRole('admin')` guards.                                                  |
| **Middleware** (`src/middleware/`)     | `requestId`, `requestLogger`, explicit-origin `cors`, `authenticate`, `requireRole`, `notFoundHandler`, and central `errorHandler`. |
| **Validators** (`src/validators/`)     | Strict Zod schemas for params, query filters, and bodies at the HTTP boundary.                                                      |
| **Controllers** (`src/controllers/`)   | Maps validated HTTP requests to service calls and formats status codes/cookies.                                                     |
| **Services** (`src/services/`)         | Owns business rules, error semantics, and PostgreSQL transaction boundaries (`withTransaction`).                                    |
| **Repositories** (`src/repositories/`) | Encapsulates parameterised SQL queries and atomic conditional updates using a pool or transaction client.                           |
| **Storage** (`src/storage/`)           | Manages the `pg` connection pool, transaction wrapper, and PostgreSQL error code translation.                                       |

---

## Technology Stack & Key Decisions

| Area               | Choice                                                                     | Why                                                                                                                                                                                                                       |
| ------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Backend**        | Node.js 22, TypeScript (strict), Express 5                                 | Lightweight, explicit HTTP pipeline with zero hidden magic.                                                                                                                                                               |
| **Database & SQL** | PostgreSQL 17 + `pg` + `node-pg-migrate`                                   | SQL-first design keeps atomic conditional updates, `CHECK` constraints, and transaction boundaries directly auditable instead of hidden behind an ORM.                                                                    |
| **Money & Time**   | Integer minor units (`ticket_price_minor`, INR paise) & `TIMESTAMPTZ`      | Eliminates floating-point rounding bugs and ambiguous timezone comparisons; DB server time (`CURRENT_TIMESTAMP`) is authoritative.                                                                                        |
| **Auth**           | Argon2id (`argon2`) + JWT (`jose`) in `HttpOnly; SameSite=Lax` cookie      | Avoids storing tokens in `localStorage`; in production, Next.js proxies `/api/*` via [route.ts](apps/web/app/api/%5B...path%5D/route.ts) so cookies stay first-party (`Secure; HttpOnly; SameSite=Lax`) in every browser. |
| **Frontend**       | Next.js 16 App Router, React 19, Tailwind CSS 4, shadcn/ui, TipTap, Motion | Accessible primitives, responsive editorial UI, and rich Markdown event authoring.                                                                                                                                        |
| **Testing**        | Vitest, Supertest, React Testing Library                                   | Real PostgreSQL integration and concurrency tests alongside fast unit and UI component tests.                                                                                                                             |
| **Monorepo**       | `pnpm` workspaces                                                          | Simple workspace commands without extra build orchestration overhead.                                                                                                                                                     |

> **Deployment note on `GET /api/health`:** `GET /api/health` (`SELECT 1`) was added solely as a lightweight readiness probe for Railway container deploys and local Docker Compose healthchecks.

---

## Environment Variables

See [.env.example](.env.example) for safe local defaults. Never commit `.env` or real secrets.

### API (`apps/api`)

| Variable            | Required      | Default       | Purpose                                                                                        |
| ------------------- | ------------- | ------------- | ---------------------------------------------------------------------------------------------- |
| `NODE_ENV`          | No            | `development` | `development`, `test`, or `production` (controls `Secure` cookies and error detail redaction). |
| `PORT`              | No            | `4000`        | Port the Express server listens on.                                                            |
| `LOG_LEVEL`         | No            | `info`        | Pino log level (`fatal`, `error`, `warn`, `info`, `debug`, `trace`, `silent`).                 |
| `DATABASE_URL`      | **Yes**       | —             | PostgreSQL connection URL for runtime and migrations.                                          |
| `DATABASE_URL_TEST` | Test only     | —             | Dedicated PostgreSQL test database URL (tables are reset between tests).                       |
| `JWT_SECRET`        | **Yes**       | —             | Signing secret for JWTs (minimum 32 characters).                                               |
| `JWT_TTL_SECONDS`   | No            | `7200`        | Session token and cookie lifetime in seconds.                                                  |
| `CORS_ORIGINS`      | No            | `""`          | Comma-separated allowed browser origins (e.g. `http://localhost:3000`).                        |
| `ADMIN_EMAIL`       | Seed only     | —             | Email for `seed:admin` (and automatic startup admin seeding in Docker).                        |
| `ADMIN_PASSWORD`    | Seed only     | —             | Password for `seed:admin` (minimum 8 characters).                                              |
| `SEED_DEMO`         | Prod optional | `false`       | Set `true` in production container to idempotently seed demo events & user on startup.         |

### Web (`apps/web`)

| Variable              | Required  | Default                 | Purpose                                                                                                                          |
| --------------------- | --------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | No        | `http://localhost:4000` | Browser API origin in local dev. Built as `""` in production Docker so requests go same-origin to `/api/*`.                      |
| `API_INTERNAL_URL`    | Prod only | `http://localhost:4000` | Server-side upstream API URL used at runtime by `apps/web/app/api/[...path]/route.ts` (e.g. `http://api.railway.internal:4000`). |

---

## Manual Setup, Migrations & Seeding

If you prefer running each step manually instead of `pnpm dev:local`:

```bash
pnpm install
docker compose up -d postgres
docker compose exec postgres createdb -U postgres incubyte_test
cp .env.example .env

# Apply migrations & seed data
pnpm --filter @incubyte/api db:migrate
pnpm --filter @incubyte/api seed:admin
pnpm --filter @incubyte/api seed:demo   # optional: 12 demo events + demo@example.com

# Run API (port 4000) and Web (port 3000)
pnpm dev                                # both together, or run dev:api / dev:web separately
```

To roll back the latest migration:

```bash
pnpm --filter @incubyte/api db:migrate:down
```

---

## API Reference

Full request/response schemas, query parameters, and error codes are documented in **[docs/api.md](docs/api.md)**.

| Method                   | Endpoint                        | Access        | Summary                                                            |
| ------------------------ | ------------------------------- | ------------- | ------------------------------------------------------------------ |
| `POST`                   | `/api/auth/register`            | Public        | Register a regular user and set session cookie                     |
| `POST`                   | `/api/auth/login`               | Public        | Authenticate and set session cookie                                |
| `POST`                   | `/api/auth/logout`              | Public        | Clear session cookie                                               |
| `GET`                    | `/api/auth/me`                  | Authenticated | Return current signed-in user                                      |
| `GET`                    | `/api/events`                   | Authenticated | List upcoming events (optional `?city=`)                           |
| `GET`                    | `/api/events/search`            | Authenticated | Filter by name, venue, city, category, date range, price range     |
| `GET`                    | `/api/events/:id`               | Authenticated | Fetch single event including Markdown description                  |
| `POST`                   | `/api/events`                   | Admin         | Create an event with server-generated unique code                  |
| `PUT`                    | `/api/events/:id`               | Admin         | Update event fields                                                |
| `DELETE`                 | `/api/events/:id`               | Admin         | Delete event (`409 EVENT_HAS_BOOKINGS` if bookings exist)          |
| `POST`                   | `/api/events/:id/add-seats`     | Admin         | Atomically add seats                                               |
| `POST`                   | `/api/events/:id/book`          | Authenticated | Transactionally reserve seats and create booking                   |
| `GET`                    | `/api/bookings/me`              | Authenticated | List authenticated user's bookings with event summaries            |
| `POST`                   | `/api/bookings/:id/cancel`      | Owner         | Atomically cancel before event start and restore seats once        |
| `GET` / `PUT` / `DELETE` | `/api/users` & `/api/users/:id` | Admin         | Manage user accounts and roles (self-demotion/self-delete blocked) |

---

## Concurrency Correctness

Ticket booking and cancellation never rely on read-then-write application logic or frontend checks. Both invariants are enforced inside PostgreSQL transactions in [booking-service.ts](apps/api/src/services/booking-service.ts):

1. **Preventing overselling (`bookTickets`)**: Inside `withTransaction`, `reserveSeats` executes a single atomic conditional `UPDATE`:
   ```sql
   UPDATE events
   SET available_seats = available_seats - $2, updated_at = now()
   WHERE id = $1 AND available_seats >= $2 AND starts_at > CURRENT_TIMESTAMP
   RETURNING id, ticket_price_minor;
   ```
   PostgreSQL takes a row-level lock on the event row, guaranteeing two concurrent requests can never observe stale inventory. The returned `ticket_price_minor` is multiplied by `tickets` and inserted into `bookings` in the **same transaction**; any insert failure rolls back the seat decrement.
2. **Preventing duplicate seat restoration (`cancelBooking`)**: Inside `withTransaction`, `cancelBooking` atomically transitions `status = 'confirmed'` → `'cancelled'` only when the row belongs to `user_id` and the related event has `starts_at > CURRENT_TIMESTAMP`. Seats are restored **only if that `UPDATE` returns a row**, so concurrent cancellation requests can restore seats at most once.
3. **Database safety net**: Schema constraints enforce `CHECK (available_seats >= 0)`, `CHECK (tickets >= 1)`, `CHECK (total_price_minor >= 0)`, `UNIQUE (event_code)`, `UNIQUE (email)`, and `ON DELETE RESTRICT` on booking foreign keys.

### Observed Real-PostgreSQL Concurrency Test Results

All concurrency tests run in [booking-service.test.ts](apps/api/tests/integration/booking-service.test.ts) against a real PostgreSQL 17 instance (no mocks):

| Concurrency Scenario                | Setup                                                                                | Observed Result                                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| **100-way concurrent booking**      | 10 seats available, 100 simultaneous `Promise.allSettled` requests for 1 ticket each | **PASS** — exactly 10 fulfilled, 90 rejected (`INSUFFICIENT_SEATS`), final `available_seats = 0`, 10 confirmed tickets in DB |
| **Concurrent oversized booking**    | 5 seats available, 10 simultaneous requests for 2 tickets each                       | **PASS** — exactly 2 fulfilled (4 tickets total), final `available_seats = 1`, inventory never negative                      |
| **5-way concurrent cancellation**   | 1 confirmed booking for 2 tickets, 5 simultaneous cancel requests                    | **PASS** — exactly 1 fulfilled, final `status = 'cancelled'`, seats restored once (`available_seats = 10`)                   |
| **Transaction rollback on failure** | Booking insert fails (FK violation) after seat decrement                             | **PASS** — transaction rolls back cleanly; `available_seats` unchanged and 0 bookings persisted                              |

---

## Test Report

### Running All Checks

```bash
# Backend checks (requires PostgreSQL + incubyte_test database; run `pnpm setup` once)
pnpm --filter @incubyte/api lint
pnpm --filter @incubyte/api typecheck
pnpm --filter @incubyte/api build
pnpm --filter @incubyte/api test
pnpm --filter @incubyte/api test:coverage

# Frontend checks
pnpm --filter @incubyte/web lint
pnpm --filter @incubyte/web typecheck
pnpm --filter @incubyte/web test
pnpm --filter @incubyte/web build
```

### Observed Test Results

Executed locally against PostgreSQL 17 (`node v22.23.1`, `pnpm 12.14.0`):

| Workspace       | Suite                                                                  | Test Files  | Tests         | Status   | Duration   |
| --------------- | ---------------------------------------------------------------------- | ----------- | ------------- | -------- | ---------- |
| `@incubyte/api` | Unit tests (config, auth, token, middleware)                           | 7 / 7       | 29 / 29       | **PASS** | —          |
| `@incubyte/api` | PostgreSQL integration, HTTP (Supertest), migrations & concurrency     | 14 / 14     | 128 / 128     | **PASS** | —          |
| `@incubyte/api` | **API Total** (`pnpm --filter @incubyte/api test:coverage`)            | **21 / 21** | **157 / 157** | **PASS** | **20.03s** |
| `@incubyte/web` | Component, lib, & API proxy tests (`pnpm --filter @incubyte/web test`) | **10 / 10** | **29 / 29**   | **PASS** | **5.56s**  |
| **Combined**    | **All Automated Tests**                                                | **31 / 31** | **186 / 186** | **PASS** | —          |

Lint (`eslint`), strict TypeScript typecheck (`tsc --noEmit`), and production builds (`tsc -p tsconfig.build.json` and `next build` in `standalone` mode) all pass with **0 errors**.

### API Code Coverage Summary (`v8`)

| Layer                                                          | Statements | Branches   | Functions  | Lines      |
| -------------------------------------------------------------- | ---------- | ---------- | ---------- | ---------- |
| `src/auth`                                                     | 100%       | 100%       | 100%       | 100%       |
| `src/config`                                                   | 100%       | 100%       | 100%       | 100%       |
| `src/errors`                                                   | 100%       | 100%       | 100%       | 100%       |
| `src/storage`                                                  | 100%       | 100%       | 100%       | 100%       |
| `src/repositories`                                             | 94.53%     | 86.44%     | 100%       | 94.48%     |
| `src/middleware`                                               | 93.42%     | 89.47%     | 100%       | 93.42%     |
| `src/routes`                                                   | 91.30%     | 100%       | 83.33%     | 91.30%     |
| `src/controllers`                                              | 89.70%     | 50.00%     | 100%       | 96.82%     |
| `src/validators`                                               | 89.58%     | 69.23%     | 100%       | 97.36%     |
| `src/services` (`booking-service.ts`: 96.00%)                  | 85.71%     | 79.10%     | 100%       | 85.43%     |
| **All files** _(incl. `server.ts` & CLI seed/migrate scripts)_ | **77.77%** | **72.30%** | **85.71%** | **79.20%** |

---

## Screenshots

### Landing & Discovery

| Landing Page (Signed Out)                                       | City Recommendations                                |
| --------------------------------------------------------------- | --------------------------------------------------- |
| ![Landing Page](public/Landing%20Page%20%28no-sign%20in%29.png) | ![City Recommendations](public/Recommendations.png) |

| Footer & Quick Pass CTA      |
| ---------------------------- |
| ![Footer](public/Footer.png) |

### Authentication Flow

| 2-Step Registration & Live Pass Preview      | Sign In                                      | Sign-In Pass Reveal Transition                                        |
| -------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------- |
| ![Sign Up Page](public/Sign%20Up%20Page.png) | ![Sign In Page](public/Sign%20In%20Page.png) | ![Sign In Transition](public/Sign%20In%20Page%20%28transition%29.png) |

### Event Exploration & Ticket Booking

| Explore & Filter Events                                    | Event Detail & Live Booking            |
| ---------------------------------------------------------- | -------------------------------------- |
| ![Explore Events Page](public/Explore%20Events%20Page.png) | ![Event Page](public/Event%20Page.png) |

### Personal Bookings & Cancellation

| Confirmed Bookings                                   | Cancelled Bookings                                                 |
| ---------------------------------------------------- | ------------------------------------------------------------------ |
| ![My Bookings Page](public/My%20Bookings%20Page.png) | ![Cancelled Bookings Page](public/Cancelled%20Bookings%20Page.png) |

### Admin Dashboard

| Admin Dashboard & Management           |
| -------------------------------------- |
| ![Admin Page](public/Admin%20Page.png) |

---

## My AI Usage

Complete, unedited conversation histories from every AI tool used in this project are preserved in [prompts/](prompts/README.md).

### Tools Used

1. **OpenCode** (`prompts/opencode/`)
   - Used as a pair-programming assistant during requirement analysis, schema/API contract design, and step-by-step Red-Green-Refactor TDD implementation of the backend (`apps/api`) and initial frontend scaffolding (`apps/web`).
   - Helped reason through PostgreSQL conditional updates for overselling prevention, idempotent cancellation transactions, migration rollbacks, and Supertest integration coverage.
2. **Antigravity** (`prompts/antigravity/`)
   - Used to iterate on the frontend visual design and user journeys (2-step registration with live pass preview, city recommendations, event detail page with Markdown rendering, Notion-style TipTap admin editor, and admin user management).
   - Used to harden the application for production containerization and Railway deployment (multi-stage Dockerfiles, Next.js `standalone` output, runtime same-origin `/api/[...path]` proxy to preserve `SameSite=Lax; Secure` cookies across browsers, CI updates, and submission documentation).

### Reflection on Impact and Limitations

- **Where AI helped most:** Speeding up repetitive test scaffolding, drafting edge-case assertions (boundary timestamps, concurrent booking bursts, proxy header handling), catching subtle deployment pitfalls early (such as cross-origin `SameSite=Lax` cookie blocking and Next.js build-time vs. runtime rewrites), and iterating cleanly on UI accessibility and states.
- **Where human judgment was essential:** Owning every architectural decision (choosing SQL-first `pg` over an ORM, enforcing `ON DELETE RESTRICT` to protect booking history, selecting cookie transport over `localStorage`), reviewing every generated query and component for scope creep, verifying every test and build against real PostgreSQL and Docker, and debugging real Railway configuration behavior (e.g., forcing Dockerfile builds via `RAILWAY_DOCKERFILE_PATH` and wiring private networking).
