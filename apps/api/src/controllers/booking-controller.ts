import type { RequestHandler } from 'express';
import type { Pool } from 'pg';

import { UnauthorizedError } from '../errors/app-error.js';
import { parseWith } from '../http/validation.js';
import { cancelBooking } from '../services/booking-service.js';
import { listBookingsByUser } from '../repositories/booking-repository.js';
import { eventIdParamsSchema } from '../validators/event-validators.js';

export type BookingController = {
  listMine: RequestHandler;
  cancel: RequestHandler;
};

export function createBookingController(db: Pool): BookingController {
  return {
    listMine: async (request, response) => {
      if (!request.user) throw new UnauthorizedError();

      const bookings = await listBookingsByUser(db, request.user.id);
      response.status(200).json({ bookings });
    },

    cancel: async (request, response) => {
      if (!request.user) throw new UnauthorizedError();

      const { id } = parseWith(eventIdParamsSchema, request.params);
      const cancelled = await cancelBooking(db, {
        userId: request.user.id,
        bookingId: id,
      });

      response.status(200).json({
        booking: {
          id: cancelled.bookingId,
          eventId: cancelled.eventId,
          tickets: cancelled.tickets,
          status: 'cancelled',
        },
      });
    },
  };
}
