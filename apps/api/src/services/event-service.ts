import { randomBytes } from 'node:crypto';

import { ConflictError, NotFoundError, ValidationError } from '../errors/app-error.js';
import * as eventRepository from '../repositories/event-repository.js';
import type { Event, EventSearchFilters } from '../repositories/event-repository.js';
import type { Queryable } from '../storage/db.js';

export type CreateEventInput = {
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

const eventCodeAttempts = 3;

export async function createEvent(db: Queryable, input: CreateEventInput): Promise<Event> {
  for (let attempt = 1; attempt <= eventCodeAttempts; attempt += 1) {
    try {
      return await eventRepository.createEvent(db, {
        ...input,
        eventCode: generateEventCode(),
      });
    } catch (error) {
      if (error instanceof eventRepository.DuplicateEventCodeError && attempt < eventCodeAttempts) {
        continue;
      }

      throw error;
    }
  }

  throw new Error('Failed to generate a unique event code.');
}

export async function listUpcomingEvents(db: Queryable, city?: string): Promise<Event[]> {
  return eventRepository.listUpcomingEvents(db, city);
}

export async function searchEvents(
  db: Queryable,
  filters: EventSearchFilters = {},
): Promise<Event[]> {
  return eventRepository.searchEvents(db, filters);
}

export async function getEvent(db: Queryable, id: string): Promise<Event> {
  const event = await eventRepository.findEventById(db, id);

  if (!event) {
    throw new NotFoundError('Event not found.');
  }

  return event;
}

export async function updateEvent(
  db: Queryable,
  id: string,
  input: UpdateEventInput,
): Promise<Event> {
  const event = await eventRepository.updateEvent(db, id, input);

  if (!event) {
    throw new NotFoundError('Event not found.');
  }

  return event;
}

export async function deleteEvent(db: Queryable, id: string): Promise<void> {
  let deleted: boolean;

  try {
    deleted = await eventRepository.deleteEvent(db, id);
  } catch (error) {
    if (error instanceof eventRepository.EventHasBookingsError) {
      throw new ConflictError(
        'EVENT_HAS_BOOKINGS',
        'This event has bookings and cannot be deleted.',
      );
    }

    throw error;
  }

  if (!deleted) {
    throw new NotFoundError('Event not found.');
  }
}

export async function addSeats(db: Queryable, id: string, seats: number): Promise<Event> {
  if (!Number.isInteger(seats) || seats < 1) {
    throw new ValidationError('INVALID_SEATS', 'Seats must be a positive whole number.');
  }

  const event = await eventRepository.addSeats(db, id, seats);

  if (!event) {
    throw new NotFoundError('Event not found.');
  }

  return event;
}

function generateEventCode(): string {
  return `EVT-${randomBytes(5).toString('hex').toUpperCase()}`;
}
