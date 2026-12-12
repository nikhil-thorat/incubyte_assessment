import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AUTH_COOKIE_NAME } from '../../src/http/cookies.js';
import { createBooking } from '../../src/repositories/booking-repository.js';
import { createUser } from '../../src/repositories/user-repository.js';
import { seedAdmin } from '../../src/services/admin-seed-service.js';
import { createPool } from '../../src/storage/db.js';
import { createTestApp } from '../helpers/app.js';
import { migrate, resetTables } from '../helpers/database.js';
import { testDatabaseUrl } from '../helpers/env.js';

const pool = createPool(testDatabaseUrl);
const app = createTestApp(pool);

beforeAll(async () => {
  await migrate(testDatabaseUrl, 'up');
});

beforeEach(async () => {
  await resetTables(pool);
});

afterAll(async () => {
  await pool.end();
});

function cookiePair(response: { headers: Record<string, string | string[] | undefined> }): string {
  const header = response.headers['set-cookie'];
  const cookies = Array.isArray(header) ? header : header ? [header] : [];
  const authCookie = cookies.find((cookie) => cookie.startsWith(`${AUTH_COOKIE_NAME}=`));

  if (!authCookie) {
    throw new Error('Expected an authentication cookie.');
  }

  return authCookie.split(';')[0] ?? '';
}

async function loginAsAdmin(): Promise<string> {
  await seedAdmin(pool, { email: 'admin@example.com', password: 'strong-password' });
  const response = await request(app).post('/api/auth/login').send({
    email: 'admin@example.com',
    password: 'strong-password',
  });

  return cookiePair(response);
}

async function loginAsUser(): Promise<string> {
  const response = await request(app).post('/api/auth/register').send({
    name: 'Regular User',
    email: 'user@example.com',
    city: 'Bangalore',
    password: 'password123',
  });

  return cookiePair(response);
}

const eventInput = {
  name: 'Assessment Concert',
  venue: 'City Hall',
  city: 'Bangalore',
  category: 'Music',
  startsAt: '2031-05-01T19:00:00.000Z',
  ticketPriceMinor: 5000,
  availableSeats: 20,
};

async function createEvent(
  cookie: string,
  input: typeof eventInput & { description?: string } = eventInput,
) {
  return request(app).post('/api/events').set('Cookie', cookie).send(input);
}

describe('GET /api/events', () => {
  it('requires authentication', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('lists upcoming events for an authenticated user', async () => {
    const admin = await loginAsAdmin();
    const user = await loginAsUser();
    const created = await createEvent(admin);

    const response = await request(app).get('/api/events').set('Cookie', user);

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { id: string }) => event.id)).toContain(
      created.body.event.id,
    );
  });

  it('filters upcoming events by city when city query parameter is provided', async () => {
    const admin = await loginAsAdmin();
    const user = await loginAsUser();
    const blr = await createEvent(admin, { ...eventInput, name: 'BLR Conf', city: 'Bangalore' });
    await createEvent(admin, { ...eventInput, name: 'HYD Conf', city: 'Hyderabad' });

    const response = await request(app).get('/api/events?city=Bangalore').set('Cookie', user);

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { id: string }) => event.id)).toEqual([
      blr.body.event.id,
    ]);
  });
  it('returns a single event with its markdown description via GET /api/events/:id', async () => {
    const admin = await loginAsAdmin();
    const user = await loginAsUser();
    const created = await createEvent(admin, {
      ...eventInput,
      description: '## Overview\n\nLive talks and workshops.',
    });

    const found = await request(app)
      .get(`/api/events/${created.body.event.id}`)
      .set('Cookie', user);
    const missing = await request(app)
      .get('/api/events/00000000-0000-4000-8000-000000000000')
      .set('Cookie', user);
    const invalid = await request(app)
      .get('/api/events/not-a-uuid')
      .set('Cookie', user);

    expect(found.status).toBe(200);
    expect(found.body.event).toMatchObject({
      id: created.body.event.id,
      name: 'Assessment Concert',
      description: '## Overview\n\nLive talks and workshops.',
    });
    expect(missing.status).toBe(404);
    expect(invalid.status).toBe(400);
  });
});

describe('POST /api/events', () => {
  it('allows an admin to create an event with a generated code and city', async () => {
    const cookie = await loginAsAdmin();
    const response = await createEvent(cookie);

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      eventCode: expect.stringMatching(/^EVT-[0-9A-F]{10}$/),
      name: 'Assessment Concert',
      city: 'Bangalore',
      availableSeats: 20,
    });
  });

  it('rejects regular users and invalid event data', async () => {
    const user = await loginAsUser();
    const forbidden = await createEvent(user);
    const admin = await loginAsAdmin();
    const invalid = await createEvent(admin, { ...eventInput, availableSeats: -1 });

    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN');
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('event search and administration', () => {
  it('searches using event fields and rejects an inverted price range', async () => {
    const admin = await loginAsAdmin();
    const user = await loginAsUser();
    await createEvent(admin);

    const response = await request(app)
      .get('/api/events/search?name=assessment&city=bangalore&minPriceMinor=1000&maxPriceMinor=7000')
      .set('Cookie', user);
    const otherCity = await request(app)
      .get('/api/events/search?city=mumbai')
      .set('Cookie', user);
    const invalid = await request(app)
      .get('/api/events/search?minPriceMinor=9000&maxPriceMinor=1000')
      .set('Cookie', user);

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(otherCity.status).toBe(200);
    expect(otherCity.body.events).toHaveLength(0);
    expect(invalid.status).toBe(400);
  });

  it('updates and adds seats for an admin, and prevents deletion when bookings exist', async () => {
    const admin = await loginAsAdmin();
    const created = await createEvent(admin);
    const update = await request(app)
      .put(`/api/events/${created.body.event.id}`)
      .set('Cookie', admin)
      .send({
        name: 'Updated Concert',
        venue: eventInput.venue,
        city: 'Pune',
        category: eventInput.category,
        description: '## Updated agenda\n\n- Session 1',
        startsAt: eventInput.startsAt,
        ticketPriceMinor: eventInput.ticketPriceMinor,
      });
    const addSeats = await request(app)
      .post(`/api/events/${created.body.event.id}/add-seats`)
      .set('Cookie', admin)
      .send({ seats: 5 });
    const booker = await createUser(pool, {
      name: 'Booker',
      email: 'booker@example.com',
      city: 'Bangalore',
      passwordHash: 'test-hash',
    });
    await createBooking(pool, {
      userId: booker.id,
      eventId: created.body.event.id,
      tickets: 1,
      totalPriceMinor: 5000,
    });
    const deletion = await request(app)
      .delete(`/api/events/${created.body.event.id}`)
      .set('Cookie', admin);

    expect(update.status).toBe(200);
    expect(update.body.event.name).toBe('Updated Concert');
    expect(update.body.event.city).toBe('Pune');
    expect(update.body.event.description).toBe('## Updated agenda\n\n- Session 1');
    expect(addSeats.body.event.availableSeats).toBe(25);
    expect(deletion.status).toBe(409);
    expect(deletion.body.error.code).toBe('EVENT_HAS_BOOKINGS');
  });
});
