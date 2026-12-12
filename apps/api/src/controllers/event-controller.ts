import type { RequestHandler } from 'express';

import { parseWith } from '../http/validation.js';
import {
  addSeats as addEventSeats,
  createEvent,
  deleteEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
} from '../services/event-service.js';
import type { Queryable } from '../storage/db.js';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamsSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/event-validators.js';

export type EventController = {
  list: RequestHandler;
  search: RequestHandler;
  create: RequestHandler;
  update: RequestHandler;
  remove: RequestHandler;
  addSeats: RequestHandler;
};

export function createEventController(db: Queryable): EventController {
  return {
    list: async (_request, response) => {
      const events = await listUpcomingEvents(db);
      response.status(200).json({ events });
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
  };
}
