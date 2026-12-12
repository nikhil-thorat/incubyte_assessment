import { hashPassword } from '../auth/password.js';
import { loadEnv } from '../config/env.js';
import { loadDotEnv } from '../config/load-env.js';
import { createEvent } from '../repositories/event-repository.js';
import { createUser, findUserByEmail } from '../repositories/user-repository.js';
import { createPool } from '../storage/db.js';
import { withTransaction } from '../storage/transaction.js';

const DEMO_USER_NAME = 'Aarav Sharma';
const DEMO_USER_EMAIL = 'demo@example.com';
const DEMO_USER_CITY = 'Bangalore';
const DEMO_USER_PASSWORD = 'demo-password-123';

const DEMO_EVENTS = [
  {
    eventCode: 'EVT-DEMO01',
    name: 'React Day Bangalore',
    venue: 'Indiranagar Convention Hall, Bengaluru',
    city: 'Bangalore',
    category: 'Conference',
    description: `## About the conference

A full-day, single-track gathering for engineers shipping React in production. Expect deep architecture walkthroughs, rendering performance case studies, and unscripted Q&A with maintainers.

## Schedule highlights

1. **10:00 AM** — Opening keynote: Server Components at scale
2. **11:30 AM** — Eliminating hydration waterfalls in real apps
3. **2:00 PM** — Compiler-first React & profiling live traces
4. **4:15 PM** — Lightning talks & hallway track

> Doors open at 9:15 AM with filter coffee and badge pickup. Bring a laptop if you plan to join the afternoon profiling lab.`,
    startsAt: new Date('2027-01-23T10:00:00+05:30'),
    ticketPriceMinor: 149900,
    availableSeats: 48,
  },
  {
    eventCode: 'EVT-DEMO02',
    name: 'Distributed Systems Workshop',
    venue: 'Koramangala 4th Block, Bengaluru',
    city: 'Bangalore',
    category: 'Workshop',
    description: `## Hands-on systems lab

A small-room workshop focused on building fault-tolerant storage and coordination primitives from scratch. We pair short whiteboard sessions with timed coding exercises.

## What you will build

- Replicated log with leader election and heartbeat timeouts
- Idempotent retry pipelines with fencing tokens
- Deterministic failure injection harness for network partitions

### Prerequisites

Comfort with **Go, Rust, or TypeScript** and a working local toolchain. Seating is capped at 20 engineers so every pair gets direct review.`,
    startsAt: new Date('2027-02-06T09:30:00+05:30'),
    ticketPriceMinor: 249900,
    availableSeats: 20,
  },
  {
    eventCode: 'EVT-DEMO03',
    name: 'TypeScript Meetup Bengaluru',
    venue: 'HSR Layout Sector 2, Bangalore',
    city: 'Bangalore',
    category: 'Meetup',
    description: `## Evening talks for TypeScript builders

Two focused 25-minute talks followed by open demos and conversation with local frontend and backend engineers.

## Topics this month

- Designing ergonomic, zero-cast API clients with inference
- Speeding up monorepo typechecking in large workspaces
- Open mic: bring a tricky type error and solve it live

Entry is free — reserve your pass so we can plan seating and refreshments.`,
    startsAt: new Date('2027-02-14T18:00:00+05:30'),
    ticketPriceMinor: 0,
    availableSeats: 65,
  },
  {
    eventCode: 'EVT-DEMO04',
    name: 'Cloud Native Hyderabad',
    venue: 'HITEC City Tech Park, Hyderabad',
    city: 'Hyderabad',
    category: 'Conference',
    description: `## Production infrastructure without the hype

Platform engineers and SREs sharing real postmortems, multi-region Kubernetes patterns, and pragmatic observability setups that keep on-call quiet.

## Key tracks

- **Reliability** — progressive delivery, canary analysis, and blast-radius limits
- **Observability** — OpenTelemetry pipelines and high-cardinality cost control
- **Security** — workload identity, supply-chain signing, and runtime isolation

> Lunch and afternoon tea are included with every attendee pass.`,
    startsAt: new Date('2027-02-20T09:00:00+05:30'),
    ticketPriceMinor: 120000,
    availableSeats: 80,
  },
  {
    eventCode: 'EVT-DEMO05',
    name: 'AI Builders Hackathon',
    venue: 'Gachibowli Innovation Hub, Hyderabad',
    city: 'Hyderabad',
    category: 'Hackathon',
    description: `## Weekend build sprint

Ship a working AI-powered developer tool or vertical workflow in 30 hours. Teams of 1 to 4 pitch live demos directly from their laptops — no slide decks allowed.

## Rules & format

1. Form teams on Saturday morning or arrive with your crew
2. Build with any open-weight or hosted model API
3. Three-minute live demo on Sunday afternoon

All seats for this cohort are currently filled.`,
    startsAt: new Date('2027-03-06T08:30:00+05:30'),
    ticketPriceMinor: 49900,
    availableSeats: 0,
  },
  {
    eventCode: 'EVT-DEMO06',
    name: 'Systems Engineering Chennai',
    venue: 'Teynampet Auditorium, Chennai',
    city: 'Chennai',
    category: 'Conference',
    description: `## Low-level craft & performance

A full-day conference dedicated to databases, compilers, networking, and runtime internals. Speakers walk through benchmarks, flamegraphs, and memory layouts line by line.

## Featured sessions

- Writing cache-friendly data structures for modern CPUs
- Practical eBPF tracing in production Linux fleets
- Lock-free queues: when they help and when they hurt`,
    startsAt: new Date('2027-03-13T10:00:00+05:30'),
    ticketPriceMinor: 99900,
    availableSeats: 42,
  },
  {
    eventCode: 'EVT-DEMO07',
    name: 'Postgres Performance Clinic',
    venue: 'Guindy Tech Centre, Chennai',
    city: 'Chennai',
    category: 'Workshop',
    description: `## Diagnose real slow queries

Bring your toughest \`EXPLAIN (ANALYZE, BUFFERS)\` plans. This practical clinic covers indexing strategies, vacuum tuning, lock queues, and zero-downtime schema migrations.

## What we cover

- Reading query plans accurately under concurrent load
- Composite, partial, and covering indexes in practice
- Connection pooling, statement timeouts, and safe migrations

> Ideal for backend engineers running Postgres in production.`,
    startsAt: new Date('2027-03-21T10:30:00+05:30'),
    ticketPriceMinor: 79900,
    availableSeats: 16,
  },
  {
    eventCode: 'EVT-DEMO08',
    name: 'Full-Stack Pune Conf',
    venue: 'Hinjewadi Phase 2, Pune',
    city: 'Pune',
    category: 'Conference',
    description: `## End-to-end web engineering

From PostgreSQL schemas to tactile browser interactions — engineers across Pune share how small teams build reliable, fast web applications without unnecessary complexity.

## Agenda

1. **9:30 AM** — Check-in and breakfast
2. **10:15 AM** — Pragmatic monoliths vs. service boundaries
3. **1:30 PM** — Testing full-stack flows that never flake
4. **3:45 PM** — Design systems that stay fast as teams grow`,
    startsAt: new Date('2027-04-03T09:30:00+05:30'),
    ticketPriceMinor: 129900,
    availableSeats: 55,
  },
  {
    eventCode: 'EVT-DEMO09',
    name: 'Security & Auth Lightning Talks',
    venue: 'Baner Studio Loft, Pune',
    city: 'Pune',
    category: 'Lightning Talks',
    description: `## Six talks, ten minutes each

Fast-paced evening sessions covering practical application security for product engineers.

## Lineup

- Passkeys & WebAuthn without breaking recovery flows
- Hardening HttpOnly cookie sessions against CSRF
- Threat modeling payment and booking race conditions
- Automated secret scanning that developers actually keep enabled`,
    startsAt: new Date('2027-04-10T18:30:00+05:30'),
    ticketPriceMinor: 0,
    availableSeats: 35,
  },
  {
    eventCode: 'EVT-DEMO10',
    name: 'Frontend Architecture Panel',
    venue: 'Lower Parel Makerspace, Mumbai',
    city: 'Mumbai',
    category: 'Panel',
    description: `## Candid architecture conversation

Four staff frontend engineers discuss state management, design-system governance, bundle budgets, and when to adopt (or skip) new frameworks.

## Format

- **4:00 PM** — Moderated panel discussion
- **5:15 PM** — Open audience Q&A
- **6:00 PM** — Informal networking over coffee`,
    startsAt: new Date('2027-04-17T16:00:00+05:30'),
    ticketPriceMinor: 59900,
    availableSeats: 30,
  },
  {
    eventCode: 'EVT-DEMO11',
    name: 'Node.js Internals Summit 2026',
    venue: 'Bandra Kurla Complex, Mumbai',
    city: 'Mumbai',
    category: 'Conference',
    description: `## Inside the runtime

A deep dive into V8 garbage collection, libuv event-loop diagnostics, worker threads, and native fetch performance in modern Node.js.`,
    startsAt: new Date('2026-10-17T10:00:00+05:30'),
    ticketPriceMinor: 119900,
    availableSeats: 12,
  },
  {
    eventCode: 'EVT-DEMO12',
    name: 'Open Source Weekend 2026',
    venue: 'Church Street Studio, Bengaluru',
    city: 'Bangalore',
    category: 'Hackathon',
    description: `## Two days of open-source shipping

Maintainers and first-time contributors collaborating in person on bug triage, docs, benchmarks, and release tooling.`,
    startsAt: new Date('2026-08-22T09:00:00+05:30'),
    ticketPriceMinor: 0,
    availableSeats: 0,
  },
] as const;

async function main(): Promise<void> {
  loadDotEnv();
  const env = loadEnv();
  const pool = createPool(env.DATABASE_URL);

  try {
    await withTransaction(pool, async (client) => {
      const existingEvents = await client.query<{ event_code: string }>(
        'SELECT event_code FROM events WHERE event_code = ANY($1)',
        [DEMO_EVENTS.map((item) => item.eventCode)],
      );
      const existingCodes = new Set(existingEvents.rows.map((row) => row.event_code));
      let eventsCreated = 0;

      for (const item of DEMO_EVENTS) {
        if (existingCodes.has(item.eventCode)) {
          continue;
        }
        await createEvent(client, { ...item });
        eventsCreated += 1;
      }

      let demoUser = await findUserByEmail(client, DEMO_USER_EMAIL);
      let userCreated = false;

      if (!demoUser) {
        const passwordHash = await hashPassword(DEMO_USER_PASSWORD);
        demoUser = await createUser(client, {
          name: DEMO_USER_NAME,
          email: DEMO_USER_EMAIL,
          city: DEMO_USER_CITY,
          passwordHash,
        });
        userCreated = true;
      }

      const existingBookings = await client.query<{ count: string }>(
        'SELECT COUNT(*)::text AS count FROM bookings WHERE user_id = $1',
        [demoUser.id],
      );

      let bookingsCreated = 0;

      if (existingBookings.rows[0]?.count === '0') {
        const seededEvents = await client.query<{
          id: string;
          event_code: string;
          ticket_price_minor: number;
        }>('SELECT id, event_code, ticket_price_minor FROM events WHERE event_code = ANY($1)', [
          ['EVT-DEMO01', 'EVT-DEMO02', 'EVT-DEMO11'],
        ]);

        const byCode = new Map(seededEvents.rows.map((row) => [row.event_code, row]));
        const sampleBookings = [
          { code: 'EVT-DEMO01', tickets: 2, status: 'confirmed' as const },
          { code: 'EVT-DEMO02', tickets: 1, status: 'cancelled' as const },
          { code: 'EVT-DEMO11', tickets: 1, status: 'confirmed' as const },
        ];

        for (const sample of sampleBookings) {
          const event = byCode.get(sample.code);
          if (!event) continue;

          await client.query(
            `INSERT INTO bookings (user_id, event_id, tickets, total_price_minor, status)
             VALUES ($1, $2, $3, $4, $5)`,
            [
              demoUser.id,
              event.id,
              sample.tickets,
              event.ticket_price_minor * sample.tickets,
              sample.status,
            ],
          );
          bookingsCreated += 1;
        }
      }

      console.log(
        `Demo seed complete: ${eventsCreated} events created, ${userCreated ? 'demo user created' : 'demo user already exists'}, ${bookingsCreated} bookings created.`,
      );
    });
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Demo seed failed.');
  process.exitCode = 1;
});
