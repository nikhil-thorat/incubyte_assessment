import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AUTH_COOKIE_NAME } from '../../src/http/cookies.js';
import { createBooking } from '../../src/repositories/booking-repository.js';
import { createEvent } from '../../src/repositories/event-repository.js';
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

async function loginAsAdmin() {
  const seeded = await seedAdmin(pool, {
    email: 'admin@example.com',
    password: 'strong-password',
    name: 'Site Admin',
    city: 'Bangalore',
  });
  const response = await request(app).post('/api/auth/login').send({
    email: 'admin@example.com',
    password: 'strong-password',
  });

  return { cookie: cookiePair(response), user: seeded.user };
}

async function registerMember(email: string, name: string, city: string) {
  const response = await request(app).post('/api/auth/register').send({
    name,
    email,
    city,
    password: 'password123',
  });

  return { cookie: cookiePair(response), user: response.body.user as { id: string; email: string } };
}

describe('Admin user management HTTP endpoints', () => {
  it('requires authentication and admin role', async () => {
    const member = await registerMember('member@example.com', 'Member', 'Pune');

    const unauth = await request(app).get('/api/users');
    const forbidden = await request(app).get('/api/users').set('Cookie', member.cookie);

    expect(unauth.status).toBe(401);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN');
  });

  it('lists all users with booking counts and without password hashes', async () => {
    const admin = await loginAsAdmin();
    const member = await registerMember('member@example.com', 'Meera Rao', 'Hyderabad');
    const event = await createEvent(pool, {
      eventCode: 'EVT-USR001',
      name: 'Systems Conf',
      venue: 'HITEC City',
      city: 'Hyderabad',
      category: 'Conference',
      startsAt: new Date('2031-05-01T10:00:00.000Z'),
      ticketPriceMinor: 100000,
      availableSeats: 20,
    });
    await createBooking(pool, {
      userId: member.user.id,
      eventId: event.id,
      tickets: 2,
      totalPriceMinor: 200000,
    });

    const response = await request(app).get('/api/users').set('Cookie', admin.cookie);

    expect(response.status).toBe(200);
    expect(response.body.users).toHaveLength(2);
    const foundMember = response.body.users.find(
      (entry: { id: string }) => entry.id === member.user.id,
    );
    expect(foundMember).toMatchObject({
      name: 'Meera Rao',
      email: 'member@example.com',
      city: 'Hyderabad',
      role: 'user',
      bookingCount: 1,
    });
    expect(foundMember).not.toHaveProperty('passwordHash');
  });

  it('allows an admin to update a user profile and role, while preventing self-demotion', async () => {
    const admin = await loginAsAdmin();
    const member = await registerMember('member@example.com', 'Old Name', 'Chennai');

    const updated = await request(app)
      .put(`/api/users/${member.user.id}`)
      .set('Cookie', admin.cookie)
      .send({
        name: 'New Name',
        city: 'Mumbai',
        role: 'admin',
      });
    const selfDemote = await request(app)
      .put(`/api/users/${admin.user.id}`)
      .set('Cookie', admin.cookie)
      .send({
        name: 'Site Admin',
        city: 'Bangalore',
        role: 'user',
      });

    expect(updated.status).toBe(200);
    expect(updated.body.user).toMatchObject({
      id: member.user.id,
      name: 'New Name',
      city: 'Mumbai',
      role: 'admin',
    });
    expect(selfDemote.status).toBe(409);
    expect(selfDemote.body.error.code).toBe('CANNOT_DEMOTE_SELF');
  });

  it('deletes a user without bookings, and prevents self-deletion or deleting users with bookings', async () => {
    const admin = await loginAsAdmin();
    const removable = await registerMember('removable@example.com', 'Removable User', 'Pune');
    const bookedUser = await registerMember('booked@example.com', 'Booked User', 'Bangalore');
    const event = await createEvent(pool, {
      eventCode: 'EVT-USR002',
      name: 'Workshop',
      venue: 'Indiranagar',
      city: 'Bangalore',
      category: 'Workshop',
      startsAt: new Date('2031-05-01T10:00:00.000Z'),
      ticketPriceMinor: 50000,
      availableSeats: 10,
    });
    await createBooking(pool, {
      userId: bookedUser.user.id,
      eventId: event.id,
      tickets: 1,
      totalPriceMinor: 50000,
    });

    const deleted = await request(app)
      .delete(`/api/users/${removable.user.id}`)
      .set('Cookie', admin.cookie);
    const selfDelete = await request(app)
      .delete(`/api/users/${admin.user.id}`)
      .set('Cookie', admin.cookie);
    const hasBookings = await request(app)
      .delete(`/api/users/${bookedUser.user.id}`)
      .set('Cookie', admin.cookie);

    expect(deleted.status).toBe(204);
    expect(selfDelete.status).toBe(409);
    expect(selfDelete.body.error.code).toBe('CANNOT_DELETE_SELF');
    expect(hasBookings.status).toBe(409);
    expect(hasBookings.body.error.code).toBe('USER_HAS_BOOKINGS');
  });
});
