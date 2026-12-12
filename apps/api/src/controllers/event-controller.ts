import type { RequestHandler } from 'express';
import type { Pool } from 'pg';

import { UnauthorizedError } from '../errors/app-error.js';
import { parseWith } from '../http/validation.js';
import {
  addSeats as addEventSeats,
  createEvent,
  deleteEvent,
  getEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
} from '../services/event-service.js';
import { bookTickets } from '../services/booking-service.js';
import {
  addSeatsSchema,
  bookTicketsSchema,
  createEventSchema,
  eventIdParamsSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/event-validators.js';

export type EventController = {
  list: RequestHandler;
  get: RequestHandler;
  search: RequestHandler;
  create: RequestHandler;
  update: RequestHandler;
  remove: RequestHandler;
  addSeats: RequestHandler;
  book: RequestHandler;
};

export function createEventController(db: Pool): EventController {
  return {
    list: async (request, response) => {
      const { city } = parseWith(listEventsQuerySchema, request.query);
      const events = await listUpcomingEvents(db, city);
      response.status(200).json({ events });
    },

    get: async (request, response) => {
      const { id } = parseWith(eventIdParamsSchema, request.params);
      const event = await getEvent(db, id);
      response.status(200).json({ event });
    },

    search: async (request, response) => {
      const filters = parseWith(searchEventsQuerySchema, request.query);
      const events = await searchEvents(db, filters);
      response.status(200).json({ events });
    },

    create: async (request, response) => {
      const input = parseWith(createEventSchema, request.body);
      const event = await createEvent(db, input);
      response.status(201).json({ event });
    },

    update: async (request, response) => {
      const { id } = parseWith(eventIdParamsSchema, request.params);
      const input = parseWith(updateEventSchema, request.body);
      const event = await updateEvent(db, id, input);
      response.status(200).json({ event });
    },

    remove: async (request, response) => {
      const { id } = parseWith(eventIdParamsSchema, request.params);
      await deleteEvent(db, id);
      response.status(204).end();
    },

    addSeats: async (request, response) => {
      const { id } = parseWith(eventIdParamsSchema, request.params);
      const { seats } = parseWith(addSeatsSchema, request.body);
      const event = await addEventSeats(db, id, seats);
      response.status(200).json({ event });
    },

    book: async (request, response) => {
      if (!request.user) throw new UnauthorizedError();

      const { id } = parseWith(eventIdParamsSchema, request.params);
      const { tickets } = parseWith(bookTicketsSchema, request.body);
      const booking = await bookTickets(db, {
        userId: request.user.id,
        eventId: id,
        tickets,
      });

      response.status(201).json({ booking });
    },
  };
}
