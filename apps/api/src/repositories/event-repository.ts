import type { Queryable } from '../storage/db.js';
import { isForeignKeyViolation, isUniqueViolation } from '../storage/pg-errors.js';

export type Event = {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  city: string;
  category: string;
  description: string;
  startsAt: Date;
  ticketPriceMinor: number;
  availableSeats: number;
  createdAt: Date;
  updatedAt: Date;
};

export type CreateEventInput = {
  eventCode: string;
  name: string;
  venue: string;
  city: string;
  category: string;
  description?: string;
  startsAt: Date;
  ticketPriceMinor: number;
  availableSeats: number;
};

export type UpdateEventInput = {
  name: string;
  venue: string;
  city: string;
  category: string;
  description?: string;
  startsAt: Date;
  ticketPriceMinor: number;
};

export type EventSearchFilters = {
  name?: string;
  venue?: string;
  city?: string;
  category?: string;
  startsAfter?: Date;
  startsBefore?: Date;
  minPriceMinor?: number;
  maxPriceMinor?: number;
};

export type SeatReservation = {
  id: string;
  ticketPriceMinor: number;
};

export class DuplicateEventCodeError extends Error {
  constructor() {
    super('An event with this code already exists.');
    this.name = 'DuplicateEventCodeError';
  }
}

export class EventHasBookingsError extends Error {
  constructor() {
    super('An event with existing bookings cannot be deleted.');
    this.name = 'EventHasBookingsError';
  }
}

type EventRow = {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  city: string;
  category: string;
  description: string;
  starts_at: Date;
  ticket_price_minor: number;
  available_seats: number;
  created_at: Date;
  updated_at: Date;
};

const eventColumns =
  'id, event_code, name, venue, city, category, description, starts_at, ticket_price_minor, available_seats, created_at, updated_at';

export async function createEvent(db: Queryable, input: CreateEventInput): Promise<Event> {
  try {
    const result = await db.query<EventRow>(
      `INSERT INTO events (event_code, name, venue, city, category, description, starts_at, ticket_price_minor, available_seats)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING ${eventColumns}`,
      [
        input.eventCode,
        input.name,
        input.venue,
        input.city,
        input.category,
        input.description ?? '',
        input.startsAt,
        input.ticketPriceMinor,
        input.availableSeats,
      ],
    );

    const row = result.rows[0];

    if (!row) {
      throw new Error('Event insert did not return a row.');
    }

    return toEvent(row);
  } catch (error) {
    if (isUniqueViolation(error, 'events_event_code_key')) {
      throw new DuplicateEventCodeError();
    }

    throw error;
  }
}

export async function updateEvent(
  db: Queryable,
  id: string,
  input: UpdateEventInput,
): Promise<Event | null> {
  const result = await db.query<EventRow>(
    `UPDATE events
        SET name = $1,
            venue = $2,
            city = $3,
            category = $4,
            description = COALESCE($5, description),
            starts_at = $6,
            ticket_price_minor = $7,
            updated_at = CURRENT_TIMESTAMP
      WHERE id = $8
      RETURNING ${eventColumns}`,
    [
      input.name,
      input.venue,
      input.city,
      input.category,
      input.description ?? null,
      input.startsAt,
      input.ticketPriceMinor,
      id,
    ],
  );

  const row = result.rows[0];
  return row ? toEvent(row) : null;
}

export async function addSeats(db: Queryable, id: string, seats: number): Promise<Event | null> {
  const result = await db.query<EventRow>(
    `UPDATE events
        SET available_seats = available_seats + $1,
            updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING ${eventColumns}`,
    [seats, id],
  );

  const row = result.rows[0];
  return row ? toEvent(row) : null;
}

export async function reserveSeats(
  db: Queryable,
  id: string,
  tickets: number,
): Promise<SeatReservation | null> {
  const result = await db.query<{
    id: string;
    ticket_price_minor: number;
  }>(
    `UPDATE events
        SET available_seats = available_seats - $1,
            updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
        AND available_seats >= $1
        AND starts_at > CURRENT_TIMESTAMP
      RETURNING id, ticket_price_minor`,
    [tickets, id],
  );

  const row = result.rows[0];

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    ticketPriceMinor: row.ticket_price_minor,
  };
}

export async function restoreSeats(db: Queryable, id: string, tickets: number): Promise<boolean> {
  const result = await db.query(
    `UPDATE events
        SET available_seats = available_seats + $1,
            updated_at = CURRENT_TIMESTAMP
      WHERE id = $2`,
    [tickets, id],
  );

  return result.rowCount === 1;
}

export async function deleteEvent(db: Queryable, id: string): Promise<boolean> {
  try {
    const result = await db.query('DELETE FROM events WHERE id = $1', [id]);
    return result.rowCount === 1;
  } catch (error) {
    if (isForeignKeyViolation(error, 'bookings_event_id_fkey')) {
      throw new EventHasBookingsError();
    }

    throw error;
  }
}

export async function findEventById(db: Queryable, id: string): Promise<Event | null> {
  const result = await db.query<EventRow>(`SELECT ${eventColumns} FROM events WHERE id = $1`, [id]);

  const row = result.rows[0];
  return row ? toEvent(row) : null;
}

export async function listUpcomingEvents(db: Queryable, city?: string): Promise<Event[]> {
  if (city !== undefined) {
    const result = await db.query<EventRow>(
      `SELECT ${eventColumns}
         FROM events
        WHERE starts_at > CURRENT_TIMESTAMP
          AND LOWER(city) = LOWER($1)
        ORDER BY starts_at, id`,
      [city],
    );

    return result.rows.map(toEvent);
  }

  const result = await db.query<EventRow>(
    `SELECT ${eventColumns}
       FROM events
      WHERE starts_at > CURRENT_TIMESTAMP
      ORDER BY starts_at, id`,
  );

  return result.rows.map(toEvent);
}

export async function searchEvents(
  db: Queryable,
  filters: EventSearchFilters = {},
): Promise<Event[]> {
  const conditions: string[] = [];
  const values: (string | number | Date)[] = [];

  if (filters.name !== undefined) {
    values.push(`%${filters.name}%`);
    conditions.push(`name ILIKE $${values.length}`);
  }

  if (filters.venue !== undefined) {
    values.push(`%${filters.venue}%`);
    conditions.push(`venue ILIKE $${values.length}`);
  }

  if (filters.city !== undefined) {
    values.push(`%${filters.city}%`);
    conditions.push(`city ILIKE $${values.length}`);
  }

  if (filters.category !== undefined) {
    values.push(`%${filters.category}%`);
    conditions.push(`category ILIKE $${values.length}`);
  }

  if (filters.startsAfter !== undefined) {
    values.push(filters.startsAfter);
    conditions.push(`starts_at >= $${values.length}`);
  }

  if (filters.startsBefore !== undefined) {
    values.push(filters.startsBefore);
    conditions.push(`starts_at <= $${values.length}`);
  }

  if (filters.minPriceMinor !== undefined) {
    values.push(filters.minPriceMinor);
    conditions.push(`ticket_price_minor >= $${values.length}`);
  }

  if (filters.maxPriceMinor !== undefined) {
    values.push(filters.maxPriceMinor);
    conditions.push(`ticket_price_minor <= $${values.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const result = await db.query<EventRow>(
    `SELECT ${eventColumns} FROM events ${where} ORDER BY starts_at, id`,
    values,
  );

  return result.rows.map(toEvent);
}

function toEvent(row: EventRow): Event {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    city: row.city,
    category: row.category,
    description: row.description,
    startsAt: row.starts_at,
    ticketPriceMinor: row.ticket_price_minor,
    availableSeats: row.available_seats,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
