# Incubyte Event Ticket Booking System

Full-stack event ticket booking system built for the Incubyte assessment.

## Status

Phase 1: backend foundation. The API workspace is scaffolded; business features are added test-first.

## Stack

- API: Node.js, TypeScript, Express, PostgreSQL, Zod, Pino.
- Web: Next.js, React, Tailwind CSS (added in a later phase).
- Tooling: pnpm workspaces, Vitest, Supertest, ESLint, Prettier.

## Repository layout

```text
apps/api        Express API and PostgreSQL persistence
packages/       Shared contracts (added when needed)
prompts/        Complete AI conversation history
```

## Prerequisites

- Node.js 22+
- pnpm 12+
- Docker (for local PostgreSQL)

## Local database

Start PostgreSQL:

```bash
docker run --name incubyte-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=incubyte \
  -p 5432:5432 \
  -d postgres:17-alpine
```

Create the test database:

```bash
docker exec incubyte-postgres createdb -U postgres incubyte_test
```

Copy `.env.example` to `.env` and adjust values.

## Commands

```bash
pnpm install
pnpm lint
pnpm typecheck
pnpm build
pnpm test
```

Tests are introduced with the first TDD increment.

## My AI Usage

This project is developed with opencode as a pair-programming assistant. Details of the tools,
tasks and impact will be recorded here as the work progresses. Complete conversation history is
kept in `prompts/`.
