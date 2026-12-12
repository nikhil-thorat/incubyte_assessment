import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  cancelBooking,
  createBooking,
  findBookingById,
  findBookingByIdForUser,
  listBookingsByUser,
} from '../../src/repositories/booking-repository.js';
import { createEvent, type CreateEventInput } from '../../src/repositories/event-repository.js';
import { createUser } from '../../src/repositories/user-repository.js';
import { createPool } from '../../src/storage/db.js';
import { migrate, resetTables } from '../helpers/database.js';
import { testDatabaseUrl } from '../helpers/env.js';

const pool = createPool(testDatabaseUrl);

function eventInput(overrides: Partial<CreateEventInput> = {}): CreateEventInput {
  return {
    eventCode: 'EVT-001',
    name: 'Test Event',
    venue: 'Test Venue',
    city: 'Bangalore',
    category: 'Music',
    startsAt: new Date(Date.now() + 86_400_000),
    ticketPriceMinor: 50000,
    availableSeats: 100,
    ...overrides,
  };
}

async function createFixtures(options: { startsAt?: Date } = {}) {
  const user = await createUser(pool, {
    name: 'Booker',
    email: 'booker@example.com',
    city: 'Bangalore',
    passwordHash: 'argon2-hash',
  });
  const event = await createEvent(
    pool,
    eventInput(options.startsAt === undefined ? {} : { startsAt: options.startsAt }),
  );

  return { user, event };
}

beforeAll(async () => {
  await migrate(testDatabaseUrl, 'up');
});

beforeEach(async () => {
  await resetTables(pool);
});

afterAll(async () => {
  await pool.end();
});

describe('createBooking', () => {
  it('inserts a confirmed booking', async () => {
    const { user, event } = await createFixtures();

    const booking = await createBooking(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      totalPriceMinor: 100000,
    });

    expect(booking).toMatchObject({
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      totalPriceMinor: 100000,
      status: 'confirmed',
    });
    expect(booking.id).toEqual(expect.any(String));
    expect(booking.bookedAt).toBeInstanceOf(Date);
  });
});

describe('findBookingById', () => {
  it('returns the matching booking', async () => {
    const { user, event } = await createFixtures();
    const created = await createBooking(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 1,
      totalPriceMinor: 50000,
    });

    await expect(findBookingById(pool, created.id)).resolves.toEqual(created);
  });

  it('returns null when no booking matches', async () => {
    await expect(findBookingById(pool, '00000000-0000-0000-0000-000000000000')).resolves.toBeNull();
  });
});

describe('findBookingByIdForUser', () => {
  it('returns the booking for its owner', async () => {
    const { user, event } = await createFixtures();
    const booking = await createBooking(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 1,
      totalPriceMinor: 50000,
    });

    await expect(findBookingByIdForUser(pool, booking.id, user.id)).resolves.toEqual(booking);
  });

  it('returns null for another user booking', async () => {
    const { user, event } = await createFixtures();
    const otherUser = await createUser(pool, {
      name: 'Other User',
      email: 'other@example.com',
      city: 'Pune',
      passwordHash: 'argon2-hash',
    });
    const booking = await createBooking(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 1,
      totalPriceMinor: 50000,
    });

    await expect(findBookingByIdForUser(pool, booking.id, otherUser.id)).resolves.toBeNull();
  });

  it('returns null for a missing booking', async () => {
    const { user } = await createFixtures();

    await expect(
      findBookingByIdForUser(pool, '00000000-0000-0000-0000-000000000000', user.id),
    ).resolves.toBeNull();
  });
});

describe('listBookingsByUser', () => {
  it('returns only the user bookings with event details, newest first', async () => {
    const { user, event } = await createFixtures();
    const otherUser = await createUser(pool, {
      name: 'Other User',
      email: 'other@example.com',
      city: 'Pune',
      passwordHash: 'argon2-hash',
    });
    const secondEvent = await createEvent(
      pool,
      eventInput({
        eventCode: 'EVT-002',
        name: 'Second Event',
        venue: 'Second Venue',
        city: 'Mumbai',
        category: 'Comedy',
        startsAt: new Date(Date.now() + 2 * 86_400_000),
        ticketPriceMinor: 30000,
        availableSeats: 50,
      }),
    );

    const older = await createBooking(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 1,
      totalPriceMinor: 50000,
    });
    const newer = await createBooking(pool, {
      userId: user.id,
      eventId: secondEvent.id,
      tickets: 2,
      totalPriceMinor: 60000,
    });
    await createBooking(pool, {
      userId: otherUser.id,
      eventId: event.id,
      tickets: 1,
      totalPriceMinor: 50000,
    });

    await pool.query('UPDATE bookings SET booked_at = $1 WHERE id = $2', [
      new Date('2030-01-01T00:00:00.000Z'),
      older.id,
    ]);
    await pool.query('UPDATE bookings SET booked_at = $1 WHERE id = $2', [
      new Date('2030-01-02T00:00:00.000Z'),
      newer.id,
    ]);

    const bookings = await listBookingsByUser(pool, user.id);

    expect(bookings.map((booking) => booking.id)).toEqual([newer.id, older.id]);
    expect(bookings[0]).toEqual({
      id: newer.id,
      tickets: 2,
      totalPriceMinor: 60000,
      status: 'confirmed',
      bookedAt: new Date('2030-01-02T00:00:00.000Z'),
      event: {
        id: secondEvent.id,
        eventCode: 'EVT-002',
        name: 'Second Event',
        venue: 'Second Venue',
        city: 'Mumbai',
        category: 'Comedy',
        startsAt: secondEvent.startsAt,
      },
    });
  });

  it('returns an empty list when the user has no bookings', async () => {
    const { user } = await createFixtures();

    await expect(listBookingsByUser(pool, user.id)).resolves.toEqual([]);
  });
});

describe('cancelBooking', () => {
  it('cancels a confirmed booking before the event starts', async () => {
    const { user, event } = await createFixtures();
    const booking = await createBooking(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      totalPriceMinor: 150000,
    });

    const cancelled = await cancelBooking(pool, booking.id, user.id);

    expect(cancelled).toEqual({
      bookingId: booking.id,
      eventId: event.id,
      tickets: 3,
    });
    await expect(findBookingById(pool, booking.id)).resolves.toMatchObject({
      status: 'cancelled',
    });
  });

  it('does not cancel another user booking', async () => {
    const { user, event } = await createFixtures();
    const otherUser = await createUser(pool, {
      name: 'Other User',
      email: 'other@example.com',
      city: 'Pune',
      passwordHash: 'argon2-hash',
    });
    const booking = await createBooking(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 1,
      totalPriceMinor: 50000,
    });

    await expect(cancelBooking(pool, booking.id, otherUser.id)).resolves.toBeNull();
    await expect(findBookingById(pool, booking.id)).resolves.toMatchObject({
      status: 'confirmed',
    });
  });

  it('does not cancel an already cancelled booking', async () => {
    const { user, event } = await createFixtures();
    const booking = await createBooking(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 1,
      totalPriceMinor: 50000,
    });

    await cancelBooking(pool, booking.id, user.id);

    await expect(cancelBooking(pool, booking.id, user.id)).resolves.toBeNull();
  });

  it('does not cancel after the event starts', async () => {
    const { user, event } = await createFixtures({
      startsAt: new Date(Date.now() - 86_400_000),
    });
    const booking = await createBooking(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 1,
      totalPriceMinor: 50000,
    });

    await expect(cancelBooking(pool, booking.id, user.id)).resolves.toBeNull();
    await expect(findBookingById(pool, booking.id)).resolves.toMatchObject({
      status: 'confirmed',
    });
  });

  it('does not cancel a missing booking', async () => {
    const { user } = await createFixtures();

    await expect(
      cancelBooking(pool, '00000000-0000-0000-0000-000000000000', user.id),
    ).resolves.toBeNull();
  });

  it('allows only one concurrent cancellation to transition', async () => {
    const { user, event } = await createFixtures();
    const booking = await createBooking(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      totalPriceMinor: 100000,
    });

    const results = await Promise.all([
      cancelBooking(pool, booking.id, user.id),
      cancelBooking(pool, booking.id, user.id),
    ]);

    expect(results.filter((result) => result !== null)).toHaveLength(1);
    await expect(findBookingById(pool, booking.id)).resolves.toMatchObject({
      status: 'cancelled',
    });
  });
});
