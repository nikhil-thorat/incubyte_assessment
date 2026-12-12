import type { Pool } from 'pg';

import { ConflictError, NotFoundError, ValidationError } from '../errors/app-error.js';
import * as bookingRepository from '../repositories/booking-repository.js';
import type { Booking, CancelledBooking } from '../repositories/booking-repository.js';
import * as eventRepository from '../repositories/event-repository.js';
import { withTransaction } from '../storage/transaction.js';

export type BookTicketsInput = {
  userId: string;
  eventId: string;
  tickets: number;
};

export type CancelBookingInput = {
  userId: string;
  bookingId: string;
};

export async function bookTickets(pool: Pool, input: BookTicketsInput): Promise<Booking> {
  if (!Number.isInteger(input.tickets) || input.tickets < 1) {
    throw new ValidationError('INVALID_TICKETS', 'Tickets must be a positive whole number.');
  }

  return withTransaction(pool, async (client) => {
    const reservation = await eventRepository.reserveSeats(client, input.eventId, input.tickets);

    if (!reservation) {
      const event = await eventRepository.findEventById(client, input.eventId);

      if (!event) {
        throw new NotFoundError('Event not found.');
      }

      if (event.availableSeats < input.tickets) {
        throw new ConflictError('INSUFFICIENT_SEATS', 'Not enough seats are available.');
      }

      throw new ConflictError('EVENT_ALREADY_STARTED', 'This event has already started.');
    }

    return bookingRepository.createBooking(client, {
      userId: input.userId,
      eventId: reservation.id,
      tickets: input.tickets,
      totalPriceMinor: reservation.ticketPriceMinor * input.tickets,
    });
  });
}

export async function cancelBooking(
  pool: Pool,
  input: CancelBookingInput,
): Promise<CancelledBooking> {
  return withTransaction(pool, async (client) => {
    const cancelled = await bookingRepository.cancelBooking(client, input.bookingId, input.userId);

    if (!cancelled) {
      const booking = await bookingRepository.findBookingByIdForUser(
        client,
        input.bookingId,
        input.userId,
      );

      if (!booking) {
        throw new NotFoundError('Booking not found.');
      }

      if (booking.status === 'cancelled') {
        throw new ConflictError('BOOKING_ALREADY_CANCELLED', 'This booking is already cancelled.');
      }

      throw new ConflictError('EVENT_ALREADY_STARTED', 'This event has already started.');
    }

    const restored = await eventRepository.restoreSeats(
      client,
      cancelled.eventId,
      cancelled.tickets,
    );

    if (!restored) {
      throw new Error('Failed to restore seats for the cancelled booking.');
    }

    return cancelled;
  });
}
