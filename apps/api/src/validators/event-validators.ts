import { z } from 'zod';

import type { EventSearchFilters } from '../repositories/event-repository.js';

const nameSchema = z.string().trim().min(1).max(200);
const venueSchema = z.string().trim().min(1).max(200);
const citySchema = z.string().trim().min(1).max(100);
const categorySchema = z.string().trim().min(1).max(100);
const descriptionSchema = z.string().max(10_000).transform((value) => value.trim());
const startsAtSchema = z.iso.datetime({ offset: true }).transform((value) => new Date(value));
const nonNegativeIntegerSchema = z.number().int().min(0);
const positiveIntegerSchema = z.number().int().min(1);

const nonNegativeIntegerQuerySchema = z
  .string()
  .trim()
  .min(1, 'must not be empty')
  .transform((value) => Number(value))
  .pipe(nonNegativeIntegerSchema);

export const createEventSchema = z.strictObject({
  name: nameSchema,
  venue: venueSchema,
  city: citySchema,
  category: categorySchema,
  description: descriptionSchema.default(''),
  startsAt: startsAtSchema,
  ticketPriceMinor: nonNegativeIntegerSchema,
  availableSeats: nonNegativeIntegerSchema,
});

export const updateEventSchema = z.strictObject({
  name: nameSchema,
  venue: venueSchema,
  city: citySchema,
  category: categorySchema,
  description: descriptionSchema.optional(),
  startsAt: startsAtSchema,
  ticketPriceMinor: nonNegativeIntegerSchema,
});

export const listEventsQuerySchema = z.strictObject({
  city: citySchema.optional(),
});

export const addSeatsSchema = z.strictObject({
  seats: positiveIntegerSchema,
});

export const bookTicketsSchema = z.strictObject({
  tickets: positiveIntegerSchema,
});

export const eventIdParamsSchema = z.strictObject({
  id: z.uuid(),
});

export const searchEventsQuerySchema = z
  .strictObject({
    name: nameSchema.optional(),
    venue: venueSchema.optional(),
    city: citySchema.optional(),
    category: categorySchema.optional(),
    startsAfter: startsAtSchema.optional(),
    startsBefore: startsAtSchema.optional(),
    minPriceMinor: nonNegativeIntegerQuerySchema.optional(),
    maxPriceMinor: nonNegativeIntegerQuerySchema.optional(),
  })
  .superRefine((value, context) => {
    if (
      value.startsAfter !== undefined &&
      value.startsBefore !== undefined &&
      value.startsAfter > value.startsBefore
    ) {
      context.addIssue({
        code: 'custom',
        path: ['startsAfter'],
        message: 'must not be after startsBefore',
      });
    }

    if (
      value.minPriceMinor !== undefined &&
      value.maxPriceMinor !== undefined &&
      value.minPriceMinor > value.maxPriceMinor
    ) {
      context.addIssue({
        code: 'custom',
        path: ['minPriceMinor'],
        message: 'must not exceed maxPriceMinor',
      });
    }
  })
  .transform((value): EventSearchFilters => {
    const filters: EventSearchFilters = {};

    if (value.name !== undefined) filters.name = value.name;
    if (value.venue !== undefined) filters.venue = value.venue;
    if (value.city !== undefined) filters.city = value.city;
    if (value.category !== undefined) filters.category = value.category;
    if (value.startsAfter !== undefined) filters.startsAfter = value.startsAfter;
    if (value.startsBefore !== undefined) filters.startsBefore = value.startsBefore;
    if (value.minPriceMinor !== undefined) filters.minPriceMinor = value.minPriceMinor;
    if (value.maxPriceMinor !== undefined) filters.maxPriceMinor = value.maxPriceMinor;

    return filters;
  });

export type CreateEventRequest = z.infer<typeof createEventSchema>;
export type UpdateEventRequest = z.infer<typeof updateEventSchema>;
