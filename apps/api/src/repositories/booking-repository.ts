import type { Queryable } from '../storage/db.js';

export type BookingStatus = 'confirmed' | 'cancelled';

export type Booking = {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPriceMinor: number;
  status: BookingStatus;
  bookedAt: Date;
};

export type CreateBookingInput = {
  userId: string;
  eventId: string;
  tickets: number;
  totalPriceMinor: number;
};

export type BookingWithEvent = {
  id: string;
  tickets: number;
  totalPriceMinor: number;
  status: BookingStatus;
  bookedAt: Date;
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    city: string;
    category: string;
    startsAt: Date;
  };
};

export type CancelledBooking = {
  bookingId: string;
  eventId: string;
  tickets: number;
};

type BookingRow = {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price_minor: number;
  status: BookingStatus;
  booked_at: Date;
};

type BookingWithEventRow = {
  id: string;
  tickets: number;
  total_price_minor: number;
  status: BookingStatus;
  booked_at: Date;
  event_id: string;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_city: string;
  event_category: string;
  event_starts_at: Date;
};

type CancelledBookingRow = {
  id: string;
  event_id: string;
  tickets: number;
};

const bookingColumns = 'id, user_id, event_id, tickets, total_price_minor, status, booked_at';

export async function createBooking(db: Queryable, input: CreateBookingInput): Promise<Booking> {
  const result = await db.query<BookingRow>(
    `INSERT INTO bookings (user_id, event_id, tickets, total_price_minor)
     VALUES ($1, $2, $3, $4)
     RETURNING ${bookingColumns}`,
    [input.userId, input.eventId, input.tickets, input.totalPriceMinor],
  );

  const row = result.rows[0];

  if (!row) {
    throw new Error('Booking insert did not return a row.');
  }

  return toBooking(row);
}

export async function findBookingById(db: Queryable, id: string): Promise<Booking | null> {
  const result = await db.query<BookingRow>(
    `SELECT ${bookingColumns} FROM bookings WHERE id = $1`,
    [id],
  );

  const row = result.rows[0];
  return row ? toBooking(row) : null;
}

export async function findBookingByIdForUser(
  db: Queryable,
  id: string,
  userId: string,
): Promise<Booking | null> {
  const result = await db.query<BookingRow>(
    `SELECT ${bookingColumns} FROM bookings WHERE id = $1 AND user_id = $2`,
    [id, userId],
  );

  const row = result.rows[0];
  return row ? toBooking(row) : null;
}

export async function listBookingsByUser(
  db: Queryable,
  userId: string,
): Promise<BookingWithEvent[]> {
  const result = await db.query<BookingWithEventRow>(
    `SELECT b.id,
            b.tickets,
            b.total_price_minor,
            b.status,
            b.booked_at,
            e.id AS event_id,
            e.event_code,
            e.name AS event_name,
            e.venue AS event_venue,
            e.city AS event_city,
            e.category AS event_category,
            e.starts_at AS event_starts_at
       FROM bookings b
       JOIN events e ON e.id = b.event_id
      WHERE b.user_id = $1
      ORDER BY b.booked_at DESC, b.id DESC`,
    [userId],
  );

  return result.rows.map(toBookingWithEvent);
}

export async function cancelBooking(
  db: Queryable,
  bookingId: string,
  userId: string,
): Promise<CancelledBooking | null> {
  const result = await db.query<CancelledBookingRow>(
    `UPDATE bookings
        SET status = 'cancelled'
      WHERE id = $1
        AND user_id = $2
        AND status = 'confirmed'
        AND EXISTS (
          SELECT 1
            FROM events
           WHERE events.id = bookings.event_id
             AND events.starts_at > CURRENT_TIMESTAMP
        )
      RETURNING id, event_id, tickets`,
    [bookingId, userId],
  );

  const row = result.rows[0];

  if (!row) {
    return null;
  }

  return {
    bookingId: row.id,
    eventId: row.event_id,
    tickets: row.tickets,
  };
}

function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPriceMinor: row.total_price_minor,
    status: row.status,
    bookedAt: row.booked_at,
  };
}

function toBookingWithEvent(row: BookingWithEventRow): BookingWithEvent {
  return {
    id: row.id,
    tickets: row.tickets,
    totalPriceMinor: row.total_price_minor,
    status: row.status,
    bookedAt: row.booked_at,
    event: {
      id: row.event_id,
      eventCode: row.event_code,
      name: row.event_name,
      venue: row.event_venue,
      city: row.event_city,
      category: row.event_category,
      startsAt: row.event_starts_at,
    },
  };
}
