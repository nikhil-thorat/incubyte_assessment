# Web app

Next.js frontend for the event ticket booking system. Start the API first with the root setup in [README.md](../../README.md), then run:

```bash
pnpm dev:web
```

The app uses `NEXT_PUBLIC_API_URL` for the API origin and defaults to `http://localhost:4000`. The API must allow the frontend origin through `CORS_ORIGINS`; the root `.env.example` already sets `http://localhost:3000`.

Event browsing uses the authenticated `GET /api/events` and `GET /api/events/search` routes. Sign in or create an account first; the API cookie is sent with browser requests.

## Checks

```bash
pnpm --filter @incubyte/web test
pnpm --filter @incubyte/web lint
pnpm --filter @incubyte/web typecheck
pnpm --filter @incubyte/web build
```

The visual system is recorded in [DESIGN.md](./DESIGN.md). Product requirements and known content constraints are in [PRODUCT.md](./PRODUCT.md).
