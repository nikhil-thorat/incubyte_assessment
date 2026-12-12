import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AUTH_COOKIE_NAME } from '../../src/http/cookies.js';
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

async function login(email: string, password: string): Promise<string> {
  const response = await request(app).post('/api/auth/login').send({ email, password });
  return cookiePair(response);
}

async function createEvent(adminCookie: string): Promise<string> {
  const response = await request(app).post('/api/events').set('Cookie', adminCookie).send({
    name: 'Booking Concert',
    venue: 'City Hall',
    city: 'Bangalore',
    category: 'Music',
    startsAt: '2031-05-01T19:00:00.000Z',
    ticketPriceMinor: 5000,
    availableSeats: 10,
  });

  return response.body.event.id as string;
}

beforeEach(async () => {
  await seedAdmin(pool, { email: 'admin@example.com', password: 'strong-password' });
  await request(app).post('/api/auth/register').send({
    name: 'Booker User',
    email: 'booker@example.com',
    city: 'Bangalore',
    password: 'password123',
  });
  await request(app).post('/api/auth/register').send({
    name: 'Other User',
    email: 'other@example.com',
    city: 'Pune',
    password: 'password123',
  });
});

describe('booking HTTP endpoints', () => {
  it('books tickets and lists the authenticated user’s bookings', async () => {
    const admin = await login('admin@example.com', 'strong-password');
    const booker = await login('booker@example.com', 'password123');
    const other = await login('other@example.com', 'password123');
    const eventId = await createEvent(admin);

    const booking = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Cookie', booker)
      .send({ tickets: 2 });
    const mine = await request(app).get('/api/bookings/me').set('Cookie', booker);
    const others = await request(app).get('/api/bookings/me').set('Cookie', other);

    expect(booking.status).toBe(201);
    expect(booking.body.booking).toMatchObject({ tickets: 2, totalPriceMinor: 10000 });
    expect(mine.body.bookings).toHaveLength(1);
    expect(mine.body.bookings[0].id).toBe(booking.body.booking.id);
    expect(others.body.bookings).toEqual([]);
  });

  it('requires authentication and rejects invalid ticket quantities', async () => {
    const admin = await login('admin@example.com', 'strong-password');
    const eventId = await createEvent(admin);
    const unauthenticated = await request(app)
      .post(`/api/events/${eventId}/book`)
      .send({ tickets: 1 });
    const booker = await login('booker@example.com', 'password123');
    const invalid = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Cookie', booker)
      .send({ tickets: 0 });

    expect(unauthenticated.status).toBe(401);
    expect(invalid.status).toBe(400);
  });

  it('cancels only the owner’s booking and restores inventory once', async () => {
    const admin = await login('admin@example.com', 'strong-password');
    const booker = await login('booker@example.com', 'password123');
    const other = await login('other@example.com', 'password123');
    const eventId = await createEvent(admin);
    const booking = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Cookie', booker)
      .send({ tickets: 2 });
    const bookingId = booking.body.booking.id as string;

    const forbidden = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Cookie', other);
    const cancelled = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Cookie', booker);
    const duplicate = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Cookie', booker);
    const mine = await request(app).get('/api/bookings/me').set('Cookie', booker);

    expect(forbidden.status).toBe(404);
    expect(cancelled.status).toBe(200);
    expect(duplicate.status).toBe(409);
    expect(mine.body.bookings[0].status).toBe('cancelled');
    await expect(pool.query('SELECT available_seats FROM events WHERE id = $1', [eventId]))
      .resolves.toMatchObject({ rows: [{ available_seats: 10 }] });
  });
});
