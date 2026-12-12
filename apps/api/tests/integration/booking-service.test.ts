import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import * as bookingRepository from '../../src/repositories/booking-repository.js';
import * as eventRepository from '../../src/repositories/event-repository.js';
import { createUser } from '../../src/repositories/user-repository.js';
import { bookTickets, cancelBooking } from '../../src/services/booking-service.js';
import { createPool } from '../../src/storage/db.js';
import { migrate, resetTables } from '../helpers/database.js';
import { testDatabaseUrl } from '../helpers/env.js';

const pool = createPool(testDatabaseUrl);

async function createFixtures(
  options: {
    availableSeats?: number;
    startsAt?: Date;
    ticketPriceMinor?: number;
  } = {},
) {
  const user = await createUser(pool, {
    name: 'Booker',
    email: 'booker@example.com',
    city: 'Bangalore',
    passwordHash: 'argon2-hash',
  });
  const event = await eventRepository.createEvent(pool, {
    eventCode: 'EVT-001',
    name: 'Test Event',
    venue: 'Test Venue',
    city: 'Bangalore',
    category: 'Music',
    startsAt: options.startsAt ?? new Date(Date.now() + 86_400_000),
    ticketPriceMinor: options.ticketPriceMinor ?? 50000,
    availableSeats: options.availableSeats ?? 10,
  });

  return { user, event };
}

async function countBookings(): Promise<number> {
  const result = await pool.query<{ count: number }>('SELECT count(*)::int AS count FROM bookings');

  return result.rows[0]?.count ?? 0;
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

describe('bookTickets', () => {
  it('creates a confirmed booking and decrements available seats', async () => {
    const { user, event } = await createFixtures({
      availableSeats: 10,
      ticketPriceMinor: 50000,
    });

    const booking = await bookTickets(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 3,
    });

    expect(booking).toMatchObject({
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      totalPriceMinor: 150000,
      status: 'confirmed',
    });
    await expect(eventRepository.findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 7,
    });
  });

  it.each([0, -1, 1.5])('rejects an invalid ticket count %s', async (tickets) => {
    const { user, event } = await createFixtures({ availableSeats: 10 });

    await expect(
      bookTickets(pool, { userId: user.id, eventId: event.id, tickets }),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_TICKETS',
    });
    await expect(eventRepository.findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 10,
    });
    await expect(countBookings()).resolves.toBe(0);
  });

  it('rejects a booking with insufficient seats without changing inventory', async () => {
    const { user, event } = await createFixtures({ availableSeats: 2 });

    await expect(
      bookTickets(pool, { userId: user.id, eventId: event.id, tickets: 3 }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'INSUFFICIENT_SEATS',
    });
    await expect(eventRepository.findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 2,
    });
    await expect(countBookings()).resolves.toBe(0);
  });

  it('rejects a booking after the event starts', async () => {
    const { user, event } = await createFixtures({
      availableSeats: 10,
      startsAt: new Date(Date.now() - 86_400_000),
    });

    await expect(
      bookTickets(pool, { userId: user.id, eventId: event.id, tickets: 1 }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'EVENT_ALREADY_STARTED',
    });
    await expect(eventRepository.findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 10,
    });
    await expect(countBookings()).resolves.toBe(0);
  });

  it('rejects a booking for a missing event', async () => {
    const { user } = await createFixtures();

    await expect(
      bookTickets(pool, {
        userId: user.id,
        eventId: '00000000-0000-0000-0000-000000000000',
        tickets: 1,
      }),
    ).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('captures the ticket price at booking time', async () => {
    const { user, event } = await createFixtures({ ticketPriceMinor: 50000 });

    const booking = await bookTickets(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 2,
    });

    await eventRepository.updateEvent(pool, event.id, {
      name: event.name,
      venue: event.venue,
      city: event.city,
      category: event.category,
      startsAt: event.startsAt,
      ticketPriceMinor: 80000,
    });

    await expect(bookingRepository.findBookingById(pool, booking.id)).resolves.toMatchObject({
      totalPriceMinor: 100000,
    });
  });

  it('rolls back the seat decrement when booking creation fails', async () => {
    const { event } = await createFixtures({ availableSeats: 10 });

    await expect(
      bookTickets(pool, {
        userId: '00000000-0000-0000-0000-000000000000',
        eventId: event.id,
        tickets: 2,
      }),
    ).rejects.toThrow();

    await expect(eventRepository.findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 10,
    });
    await expect(countBookings()).resolves.toBe(0);
  });

  it('never oversells under concurrent booking', async () => {
    const { user, event } = await createFixtures({ availableSeats: 10 });

    const results = await Promise.allSettled(
      Array.from({ length: 100 }, () =>
        bookTickets(pool, {
          userId: user.id,
          eventId: event.id,
          tickets: 1,
        }),
      ),
    );

    const fulfilled = results.filter((result) => result.status === 'fulfilled');

    expect(fulfilled).toHaveLength(10);
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(90);

    await expect(eventRepository.findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 0,
    });

    const bookings = await pool.query<{ tickets: number }>(
      'SELECT tickets FROM bookings WHERE event_id = $1',
      [event.id],
    );

    expect(bookings.rows).toHaveLength(10);
    expect(bookings.rows.reduce((total, row) => total + row.tickets, 0)).toBe(10);
  });

  it('never exceeds inventory with concurrent oversized requests', async () => {
    const { user, event } = await createFixtures({ availableSeats: 5 });

    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () =>
        bookTickets(pool, {
          userId: user.id,
          eventId: event.id,
          tickets: 2,
        }),
      ),
    );

    const fulfilled = results.filter((result) => result.status === 'fulfilled');

    expect(fulfilled).toHaveLength(2);
    await expect(eventRepository.findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 1,
    });

    const bookings = await pool.query<{ tickets: number }>(
      'SELECT tickets FROM bookings WHERE event_id = $1',
      [event.id],
    );

    expect(bookings.rows).toHaveLength(2);
    expect(bookings.rows.reduce((total, row) => total + row.tickets, 0)).toBe(4);
  });
});

describe('cancelBooking', () => {
  it('cancels a booking and restores its seats', async () => {
    const { user, event } = await createFixtures({ availableSeats: 10 });
    const booking = await bookTickets(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 3,
    });

    const result = await cancelBooking(pool, {
      userId: user.id,
      bookingId: booking.id,
    });

    expect(result).toEqual({
      bookingId: booking.id,
      eventId: event.id,
      tickets: 3,
    });
    await expect(bookingRepository.findBookingById(pool, booking.id)).resolves.toMatchObject({
      status: 'cancelled',
    });
    await expect(eventRepository.findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 10,
    });
  });

  it('does not let another user cancel the booking', async () => {
    const { user, event } = await createFixtures({ availableSeats: 10 });
    const otherUser = await createUser(pool, {
      name: 'Other User',
      email: 'other@example.com',
      city: 'Pune',
      passwordHash: 'argon2-hash',
    });
    const booking = await bookTickets(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 2,
    });

    await expect(
      cancelBooking(pool, {
        userId: otherUser.id,
        bookingId: booking.id,
      }),
    ).rejects.toMatchObject({
      statusCode: 404,
    });
    await expect(bookingRepository.findBookingById(pool, booking.id)).resolves.toMatchObject({
      status: 'confirmed',
    });
    await expect(eventRepository.findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 8,
    });
  });

  it('rejects a second cancellation without restoring seats again', async () => {
    const { user, event } = await createFixtures({ availableSeats: 10 });
    const booking = await bookTickets(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 2,
    });

    await cancelBooking(pool, {
      userId: user.id,
      bookingId: booking.id,
    });

    await expect(
      cancelBooking(pool, {
        userId: user.id,
        bookingId: booking.id,
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'BOOKING_ALREADY_CANCELLED',
    });
    await expect(eventRepository.findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 10,
    });
  });

  it('rejects cancellation after the event starts', async () => {
    const { user, event } = await createFixtures({
      availableSeats: 10,
      startsAt: new Date(Date.now() - 86_400_000),
    });
    const booking = await bookingRepository.createBooking(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      totalPriceMinor: 100000,
    });

    await expect(
      cancelBooking(pool, {
        userId: user.id,
        bookingId: booking.id,
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'EVENT_ALREADY_STARTED',
    });
    await expect(bookingRepository.findBookingById(pool, booking.id)).resolves.toMatchObject({
      status: 'confirmed',
    });
    await expect(eventRepository.findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 10,
    });
  });

  it('rejects cancellation of a missing booking', async () => {
    const { user } = await createFixtures();

    await expect(
      cancelBooking(pool, {
        userId: user.id,
        bookingId: '00000000-0000-0000-0000-000000000000',
      }),
    ).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('restores seats exactly once under concurrent cancellation', async () => {
    const { user, event } = await createFixtures({ availableSeats: 10 });
    const booking = await bookTickets(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 2,
    });

    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        cancelBooking(pool, {
          userId: user.id,
          bookingId: booking.id,
        }),
      ),
    );

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    await expect(bookingRepository.findBookingById(pool, booking.id)).resolves.toMatchObject({
      status: 'cancelled',
    });
    await expect(eventRepository.findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 10,
    });
  });
});
