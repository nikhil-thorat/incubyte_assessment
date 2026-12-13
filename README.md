# Incubyte Event Ticket Booking System

Backend for the Incubyte event booking assessment, built with Node.js, TypeScript, Express, and PostgreSQL. The API supports authentication, admin event management, event search, bookings, cancellation, and concurrent inventory updates.

## Requirements

- Node.js 22 or later
- pnpm 12.14.0
- Docker with Compose

## Local setup

Install dependencies and start PostgreSQL:

```bash
pnpm install
docker compose up -d postgres
docker compose exec postgres createdb -U postgres incubyte_test
cp .env.example .env
```

Apply the schema and create the initial admin account using `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`:

```bash
pnpm --filter @incubyte/api db:migrate
pnpm --filter @incubyte/api seed:admin
```

Start the API at `http://localhost:4000`:

```bash
pnpm dev:api
```

Start the Next.js app in another terminal at `http://localhost:3000`:

```bash
pnpm dev:web
```

The API contract, authentication cookie, search filters, and response formats are documented in [docs/api.md](docs/api.md).

## Checks

```bash
pnpm --filter @incubyte/api lint
pnpm --filter @incubyte/api typecheck
pnpm --filter @incubyte/api build
pnpm --filter @incubyte/api test
pnpm --filter @incubyte/web test
pnpm --filter @incubyte/web lint
pnpm --filter @incubyte/web typecheck
```

Tests use the dedicated `incubyte_test` PostgreSQL database. They reset its tables, so never point `DATABASE_URL_TEST` at data you need to keep. The tests include real PostgreSQL concurrency checks for booking and cancellation.

Stop the local database with `docker compose down`. Add `-v` only when you want to delete its stored database volume.

## Deployment

See [docs/deployment.md](docs/deployment.md) for deploying the API, Next.js frontend, and PostgreSQL to Railway (or testing the production Docker images locally with `compose.prod.yaml`).

## My AI Usage

OpenCode was used as a pair-programming assistant to discuss requirements, review implementation choices, and help write test-first backend increments. The developer reviewed and ran the changes. The complete conversation export is kept in `prompts/opencode/`.
