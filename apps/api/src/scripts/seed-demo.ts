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
