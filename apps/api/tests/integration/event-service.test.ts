import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  addSeats,
  createEvent,
  deleteEvent,
  getEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
} from '../../src/services/event-service.js';
import { createBooking } from '../../src/repositories/booking-repository.js';
import { findEventById, type Event } from '../../src/repositories/event-repository.js';
import { createUser } from '../../src/repositories/user-repository.js';
import { createPool } from '../../src/storage/db.js';
import { migrate, resetTables } from '../helpers/database.js';
import { testDatabaseUrl } from '../helpers/env.js';

const pool = createPool(testDatabaseUrl);

function eventDetails(
  overrides: Partial<Omit<Event, 'id' | 'eventCode' | 'createdAt' | 'updatedAt'>> = {},
) {
  return {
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

beforeAll(async () => {
  await migrate(testDatabaseUrl, 'up');
});

beforeEach(async () => {
  await resetTables(pool);
});

afterAll(async () => {
  await pool.end();
});

describe('createEvent', () => {
  it('creates an event with a generated code', async () => {
    const event = await createEvent(pool, eventDetails());

    expect(event.eventCode).toMatch(/^EVT-[0-9A-F]{10}$/);
    expect(event).toMatchObject({
      name: 'Test Event',
      venue: 'Test Venue',
      category: 'Music',
      ticketPriceMinor: 50000,
      availableSeats: 100,
    });
  });

  it('generates a distinct code for each event', async () => {
    const first = await createEvent(pool, eventDetails());
    const second = await createEvent(pool, eventDetails());

    expect(second.eventCode).not.toBe(first.eventCode);
  });
});

describe('listUpcomingEvents', () => {
  it('excludes events that have already started', async () => {
    const past = await createEvent(
      pool,
      eventDetails({ startsAt: new Date(Date.now() - 86_400_000) }),
    );
    const future = await createEvent(pool, eventDetails());

    const events = await listUpcomingEvents(pool);
    const ids = events.map((event) => event.id);

    expect(ids).toContain(future.id);
    expect(ids).not.toContain(past.id);
  });
});

describe('searchEvents', () => {
  it('can return past events when filters match', async () => {
    const past = await createEvent(
      pool,
      eventDetails({
        name: 'Past Jazz',
        startsAt: new Date(Date.now() - 86_400_000),
      }),
    );

    await expect(searchEvents(pool, { name: 'past jazz' })).resolves.toEqual([past]);
  });
});

describe('getEvent', () => {
  it('returns the event', async () => {
    const event = await createEvent(pool, eventDetails());

    await expect(getEvent(pool, event.id)).resolves.toEqual(event);
  });

  it('throws when the event does not exist', async () => {
    await expect(getEvent(pool, '00000000-0000-0000-0000-000000000000')).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});

describe('updateEvent', () => {
  it('updates event details without changing the code or inventory', async () => {
    const event = await createEvent(pool, eventDetails({ availableSeats: 25 }));
    const startsAt = new Date('2031-05-01T19:00:00.000Z');

    const updated = await updateEvent(pool, event.id, {
      name: 'Updated Event',
      venue: 'Updated Venue',
      city: 'Pune',
      category: 'Theatre',
      startsAt,
      ticketPriceMinor: 75000,
    });

    expect(updated).toMatchObject({
      id: event.id,
      eventCode: event.eventCode,
      name: 'Updated Event',
      venue: 'Updated Venue',
      city: 'Pune',
      category: 'Theatre',
      startsAt,
      ticketPriceMinor: 75000,
      availableSeats: 25,
    });
  });

  it('throws when the event does not exist', async () => {
    await expect(
      updateEvent(pool, '00000000-0000-0000-0000-000000000000', {
        name: 'Missing',
        venue: 'Missing',
        city: 'Bangalore',
        category: 'Missing',
        startsAt: new Date('2031-05-01T19:00:00.000Z'),
        ticketPriceMinor: 100,
      }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('deleteEvent', () => {
  it('deletes the event', async () => {
    const event = await createEvent(pool, eventDetails());

    await deleteEvent(pool, event.id);

    await expect(findEventById(pool, event.id)).resolves.toBeNull();
  });

  it('throws when the event does not exist', async () => {
    await expect(deleteEvent(pool, '00000000-0000-0000-0000-000000000000')).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('rejects deletion when the event has bookings', async () => {
    const event = await createEvent(pool, eventDetails());
    const user = await createUser(pool, {
      name: 'Booker',
      email: 'booker@example.com',
      city: 'Bangalore',
      passwordHash: 'argon2-hash',
    });
    await createBooking(pool, {
      userId: user.id,
      eventId: event.id,
      tickets: 1,
      totalPriceMinor: event.ticketPriceMinor,
    });

    await expect(deleteEvent(pool, event.id)).rejects.toMatchObject({
      statusCode: 409,
      code: 'EVENT_HAS_BOOKINGS',
    });
  });
});

describe('addSeats', () => {
  it('adds seats to the event', async () => {
    const event = await createEvent(pool, eventDetails({ availableSeats: 10 }));

    const updated = await addSeats(pool, event.id, 5);

    expect(updated.availableSeats).toBe(15);
  });

  it.each([0, -1, 1.5])('rejects invalid seat count %s', async (seats) => {
    const event = await createEvent(pool, eventDetails({ availableSeats: 10 }));

    await expect(addSeats(pool, event.id, seats)).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_SEATS',
    });
    await expect(findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 10,
    });
  });

  it('throws when the event does not exist', async () => {
    await expect(addSeats(pool, '00000000-0000-0000-0000-000000000000', 1)).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});
