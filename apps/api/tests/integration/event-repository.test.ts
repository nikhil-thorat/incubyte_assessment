import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  DuplicateEventCodeError,
  EventHasBookingsError,
  addSeats,
  createEvent,
  deleteEvent,
  findEventById,
  listUpcomingEvents,
  reserveSeats,
  restoreSeats,
  searchEvents,
  updateEvent,
  type CreateEventInput,
} from '../../src/repositories/event-repository.js';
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
    startsAt: new Date('2030-01-01T18:00:00.000Z'),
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
  it('inserts and returns the event', async () => {
    const event = await createEvent(pool, eventInput());

    expect(event).toMatchObject({
      eventCode: 'EVT-001',
      name: 'Test Event',
      venue: 'Test Venue',
      city: 'Bangalore',
      category: 'Music',
      startsAt: new Date('2030-01-01T18:00:00.000Z'),
      ticketPriceMinor: 50000,
      availableSeats: 100,
    });
    expect(event.id).toEqual(expect.any(String));
    expect(event.createdAt).toBeInstanceOf(Date);
    expect(event.updatedAt).toBeInstanceOf(Date);
  });

  it('rejects a duplicate event code', async () => {
    await createEvent(pool, eventInput({ eventCode: 'DUPLICATE' }));

    await expect(createEvent(pool, eventInput({ eventCode: 'DUPLICATE' }))).rejects.toBeInstanceOf(
      DuplicateEventCodeError,
    );
  });
});

describe('updateEvent', () => {
  it('updates event details without changing the code or inventory', async () => {
    const created = await createEvent(pool, eventInput({ availableSeats: 42 }));

    const updated = await updateEvent(pool, created.id, {
      name: 'Updated Event',
      venue: 'Updated Venue',
      city: 'Hyderabad',
      category: 'Theatre',
      startsAt: new Date('2031-05-01T19:00:00.000Z'),
      ticketPriceMinor: 75000,
    });

    expect(updated).toMatchObject({
      id: created.id,
      eventCode: 'EVT-001',
      name: 'Updated Event',
      venue: 'Updated Venue',
      city: 'Hyderabad',
      category: 'Theatre',
      startsAt: new Date('2031-05-01T19:00:00.000Z'),
      ticketPriceMinor: 75000,
      availableSeats: 42,
    });
    await expect(findEventById(pool, created.id)).resolves.toEqual(updated);
  });

  it('returns null when no event matches', async () => {
    await expect(
      updateEvent(pool, '00000000-0000-0000-0000-000000000000', {
        name: 'Missing',
        venue: 'Missing',
        city: 'Bangalore',
        category: 'Missing',
        startsAt: new Date('2031-05-01T19:00:00.000Z'),
        ticketPriceMinor: 100,
      }),
    ).resolves.toBeNull();
  });
});

describe('addSeats', () => {
  it('increments available seats and returns the event', async () => {
    const created = await createEvent(pool, eventInput({ availableSeats: 10 }));

    const updated = await addSeats(pool, created.id, 5);

    expect(updated).toMatchObject({ id: created.id, availableSeats: 15 });
    await expect(findEventById(pool, created.id)).resolves.toMatchObject({
      availableSeats: 15,
    });
  });

  it('returns null when no event matches', async () => {
    await expect(addSeats(pool, '00000000-0000-0000-0000-000000000000', 5)).resolves.toBeNull();
  });
});

describe('reserveSeats', () => {
  it('decrements seats and returns the booking price', async () => {
    const event = await createEvent(
      pool,
      eventInput({ availableSeats: 10, ticketPriceMinor: 50000 }),
    );

    await expect(reserveSeats(pool, event.id, 3)).resolves.toEqual({
      id: event.id,
      ticketPriceMinor: 50000,
    });
    await expect(findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 7,
    });
  });

  it('does not decrement when there are not enough seats', async () => {
    const event = await createEvent(pool, eventInput({ availableSeats: 2 }));

    await expect(reserveSeats(pool, event.id, 3)).resolves.toBeNull();
    await expect(findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 2,
    });
  });

  it('does not decrement after the event starts', async () => {
    const event = await createEvent(
      pool,
      eventInput({
        availableSeats: 10,
        startsAt: new Date(Date.now() - 86_400_000),
      }),
    );

    await expect(reserveSeats(pool, event.id, 1)).resolves.toBeNull();
    await expect(findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 10,
    });
  });

  it('returns null for a missing event', async () => {
    await expect(reserveSeats(pool, '00000000-0000-0000-0000-000000000000', 1)).resolves.toBeNull();
  });
});

describe('restoreSeats', () => {
  it('increments seats', async () => {
    const event = await createEvent(pool, eventInput({ availableSeats: 10 }));

    await expect(restoreSeats(pool, event.id, 3)).resolves.toBe(true);
    await expect(findEventById(pool, event.id)).resolves.toMatchObject({
      availableSeats: 13,
    });
  });

  it('returns false for a missing event', async () => {
    await expect(restoreSeats(pool, '00000000-0000-0000-0000-000000000000', 1)).resolves.toBe(
      false,
    );
  });
});

describe('deleteEvent', () => {
  it('deletes an event', async () => {
    const created = await createEvent(pool, eventInput());

    await expect(deleteEvent(pool, created.id)).resolves.toBe(true);
    await expect(findEventById(pool, created.id)).resolves.toBeNull();
  });

  it('returns false when no event matches', async () => {
    await expect(deleteEvent(pool, '00000000-0000-0000-0000-000000000000')).resolves.toBe(false);
  });

  it('rejects deletion when a booking references the event', async () => {
    const created = await createEvent(pool, eventInput());
    const userId = '00000000-0000-0000-0000-000000000001';

    await pool.query(
      'INSERT INTO users (id, name, email, city, password_hash) VALUES ($1, $2, $3, $4, $5)',
      [userId, 'Booker', 'booker@example.com', 'Bangalore', 'hash'],
    );
    await pool.query(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price_minor)
       VALUES ($1, $2, $3, $4)`,
      [userId, created.id, 1, created.ticketPriceMinor],
    );

    await expect(deleteEvent(pool, created.id)).rejects.toBeInstanceOf(EventHasBookingsError);
    await expect(findEventById(pool, created.id)).resolves.toMatchObject({
      id: created.id,
    });
  });
});

describe('findEventById', () => {
  it('returns the matching event', async () => {
    const created = await createEvent(pool, eventInput());

    await expect(findEventById(pool, created.id)).resolves.toEqual(created);
  });

  it('returns null when no event matches', async () => {
    await expect(findEventById(pool, '00000000-0000-0000-0000-000000000000')).resolves.toBeNull();
  });
});

describe('listUpcomingEvents', () => {
  it('returns only future events in start-time order', async () => {
    const past = await createEvent(
      pool,
      eventInput({
        eventCode: 'PAST',
        startsAt: new Date(Date.now() - 86_400_000),
      }),
    );
    const later = await createEvent(
      pool,
      eventInput({
        eventCode: 'LATER',
        startsAt: new Date(Date.now() + 2 * 86_400_000),
      }),
    );
    const sooner = await createEvent(
      pool,
      eventInput({
        eventCode: 'SOONER',
        startsAt: new Date(Date.now() + 86_400_000),
      }),
    );

    const events = await listUpcomingEvents(pool);

    expect(events.map((event) => event.id)).toEqual([sooner.id, later.id]);
    expect(events.map((event) => event.id)).not.toContain(past.id);
  });

  it('filters upcoming events by city case-insensitively', async () => {
    const blr = await createEvent(
      pool,
      eventInput({
        eventCode: 'BLR',
        city: 'Bangalore',
        startsAt: new Date(Date.now() + 86_400_000),
      }),
    );
    await createEvent(
      pool,
      eventInput({
        eventCode: 'HYD',
        city: 'Hyderabad',
        startsAt: new Date(Date.now() + 86_400_000),
      }),
    );

    const events = await listUpcomingEvents(pool, 'bangalore');

    expect(events.map((event) => event.id)).toEqual([blr.id]);
  });
});

describe('searchEvents', () => {
  it('filters by name, case-insensitively and partially', async () => {
    const jazz = await createEvent(pool, eventInput({ eventCode: 'JAZZ', name: 'Jazz Night' }));
    await createEvent(pool, eventInput({ eventCode: 'ROCK', name: 'Rock Fest' }));

    await expect(searchEvents(pool, { name: 'jazz' })).resolves.toEqual([jazz]);
  });

  it('filters by venue and orders results by start time', async () => {
    const jazz = await createEvent(
      pool,
      eventInput({
        eventCode: 'JAZZ',
        name: 'Jazz Night',
        venue: 'Blue Hall',
        startsAt: new Date('2030-01-10T18:00:00.000Z'),
      }),
    );
    await createEvent(
      pool,
      eventInput({
        eventCode: 'ROCK',
        name: 'Rock Fest',
        venue: 'Red Arena',
        startsAt: new Date('2030-02-10T18:00:00.000Z'),
      }),
    );
    const comedy = await createEvent(
      pool,
      eventInput({
        eventCode: 'COMEDY',
        name: 'Comedy Hour',
        venue: 'Blue Hall',
        category: 'Comedy',
        startsAt: new Date('2030-03-10T18:00:00.000Z'),
      }),
    );

    const events = await searchEvents(pool, { venue: 'blue' });

    expect(events.map((event) => event.id)).toEqual([jazz.id, comedy.id]);
  });

  it('filters by category', async () => {
    await createEvent(pool, eventInput({ eventCode: 'JAZZ', category: 'Music' }));
    const comedy = await createEvent(pool, eventInput({ eventCode: 'COMEDY', category: 'Comedy' }));

    await expect(searchEvents(pool, { category: 'Comedy' })).resolves.toEqual([comedy]);
  });

  it('filters by city case-insensitively', async () => {
    const pune = await createEvent(pool, eventInput({ eventCode: 'PUNE', city: 'Pune' }));
    await createEvent(pool, eventInput({ eventCode: 'MUM', city: 'Mumbai' }));

    await expect(searchEvents(pool, { city: 'pune' })).resolves.toEqual([pune]);
  });

  it('filters by an inclusive start-time range', async () => {
    const jazz = await createEvent(
      pool,
      eventInput({
        eventCode: 'JAZZ',
        startsAt: new Date('2030-01-10T18:00:00.000Z'),
      }),
    );
    const rock = await createEvent(
      pool,
      eventInput({
        eventCode: 'ROCK',
        startsAt: new Date('2030-02-10T18:00:00.000Z'),
      }),
    );
    await createEvent(
      pool,
      eventInput({
        eventCode: 'COMEDY',
        startsAt: new Date('2030-03-10T18:00:00.000Z'),
      }),
    );

    const events = await searchEvents(pool, {
      startsAfter: new Date('2030-01-10T18:00:00.000Z'),
      startsBefore: new Date('2030-02-10T18:00:00.000Z'),
    });

    expect(events.map((event) => event.id)).toEqual([jazz.id, rock.id]);
  });

  it('filters by an inclusive price range', async () => {
    const cheap = await createEvent(
      pool,
      eventInput({
        eventCode: 'CHEAP',
        startsAt: new Date('2030-01-10T18:00:00.000Z'),
        ticketPriceMinor: 30000,
      }),
    );
    const mid = await createEvent(
      pool,
      eventInput({
        eventCode: 'MID',
        startsAt: new Date('2030-02-10T18:00:00.000Z'),
        ticketPriceMinor: 50000,
      }),
    );
    await createEvent(
      pool,
      eventInput({
        eventCode: 'EXPENSIVE',
        startsAt: new Date('2030-03-10T18:00:00.000Z'),
        ticketPriceMinor: 100000,
      }),
    );

    const events = await searchEvents(pool, {
      minPriceMinor: 30000,
      maxPriceMinor: 50000,
    });

    expect(events.map((event) => event.id)).toEqual([cheap.id, mid.id]);
  });

  it('combines filters', async () => {
    await createEvent(
      pool,
      eventInput({
        eventCode: 'JAZZ',
        name: 'Jazz Night',
        venue: 'Blue Hall',
        category: 'Music',
        ticketPriceMinor: 50000,
      }),
    );
    const rock = await createEvent(
      pool,
      eventInput({
        eventCode: 'ROCK',
        name: 'Rock Fest',
        venue: 'Red Arena',
        category: 'Music',
        ticketPriceMinor: 100000,
      }),
    );

    const events = await searchEvents(pool, {
      category: 'music',
      venue: 'red',
      maxPriceMinor: 100000,
    });

    expect(events.map((event) => event.id)).toEqual([rock.id]);
  });

  it('returns all events in start-time order when no filters are given', async () => {
    const later = await createEvent(
      pool,
      eventInput({
        eventCode: 'LATER',
        startsAt: new Date('2030-02-10T18:00:00.000Z'),
      }),
    );
    const sooner = await createEvent(
      pool,
      eventInput({
        eventCode: 'SOONER',
        startsAt: new Date('2030-01-10T18:00:00.000Z'),
      }),
    );

    const events = await searchEvents(pool);

    expect(events.map((event) => event.id)).toEqual([sooner.id, later.id]);
  });
});
