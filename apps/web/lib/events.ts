import { apiFetch, ApiError } from './api';

export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  city: string;
  category: string;
  description?: string;
  startsAt: string;
  ticketPriceMinor: number;
  availableSeats: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  city?: string;
  category?: string;
  startsAfter?: string;
  startsBefore?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface CreateEventInput {
  name: string;
  venue: string;
  city: string;
  category: string;
  description?: string;
  startsAt: string;
  ticketPriceMinor: number;
  availableSeats: number;
}

export interface UpdateEventInput {
  name: string;
  venue: string;
  city: string;
  category: string;
  description?: string;
  startsAt: string;
  ticketPriceMinor: number;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPriceMinor: number;
  status: 'confirmed' | 'cancelled';
  bookedAt: string;
}

export class EventApiError extends ApiError {
  constructor(status: number, message: string, code?: string) {
    super(status, message, code);
    this.name = 'EventApiError';
  }
}

export const TECH_CATEGORIES = [
  'Conference',
  'Meetup',
  'Workshop',
  'Hackathon',
  'Lightning Talks',
  'Panel',
] as const;

export async function getEvents(filters: EventFilters = {}, now = new Date()): Promise<Event[]> {
  try {
    const hasFilters = Object.values(filters).some((value) => value?.trim());
    const path = hasFilters ? createSearchPath(filters, now) : '/api/events';
    const body = await apiFetch<{ events: Event[] }>(path);
    return body.events ?? [];
  } catch (error) {
    if (error instanceof ApiError) {
      throw new EventApiError(error.status, error.message, error.code);
    }
    throw error;
  }
}

export async function getEventsByCity(city: string): Promise<Event[]> {
  try {
    const trimmed = city.trim();
    const path = trimmed ? `/api/events?city=${encodeURIComponent(trimmed)}` : '/api/events';
    const body = await apiFetch<{ events: Event[] }>(path);
    return body.events ?? [];
  } catch (error) {
    if (error instanceof ApiError) {
      throw new EventApiError(error.status, error.message, error.code);
    }
    throw error;
  }
}

export async function getEvent(id: string): Promise<Event> {
  try {
    const body = await apiFetch<{ event: Event }>(`/api/events/${encodeURIComponent(id)}`);
    return body.event;
  } catch (error) {
    if (error instanceof ApiError) {
      throw new EventApiError(error.status, error.message, error.code);
    }
    throw error;
  }
}

export async function getAllEvents(): Promise<Event[]> {
  try {
    const body = await apiFetch<{ events: Event[] }>('/api/events/search');
    return body.events ?? [];
  } catch (error) {
    if (error instanceof ApiError) {
      throw new EventApiError(error.status, error.message, error.code);
    }
    throw error;
  }
}

export async function bookEvent(eventId: string, tickets: number): Promise<Booking> {
  const body = await apiFetch<{ booking: Booking }>(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: JSON.stringify({ tickets }),
  });
  return body.booking;
}

export async function createEvent(input: CreateEventInput): Promise<Event> {
  const body = await apiFetch<{ event: Event }>('/api/events', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return body.event;
}

export async function updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
  const body = await apiFetch<{ event: Event }>(`/api/events/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return body.event;
}

export async function deleteEvent(id: string): Promise<void> {
  await apiFetch<void>(`/api/events/${id}`, { method: 'DELETE' });
}

export async function addSeats(id: string, seats: number): Promise<Event> {
  const body = await apiFetch<{ event: Event }>(`/api/events/${id}/add-seats`, {
    method: 'POST',
    body: JSON.stringify({ seats }),
  });
  return body.event;
}

function createSearchPath(filters: EventFilters, now: Date): string {
  const params = new URLSearchParams();
  const name = filters.name?.trim();
  const venue = filters.venue?.trim();
  const city = filters.city?.trim();
  const category = filters.category?.trim();

  if (name) params.set('name', name);
  if (venue) params.set('venue', venue);
  if (city) params.set('city', city);
  if (category) params.set('category', category);

  const selectedStart = filters.startsAfter ? new Date(`${filters.startsAfter}T00:00:00`) : now;
  const startsAfter = selectedStart > now ? selectedStart : now;
  params.set('startsAfter', startsAfter.toISOString());

  if (filters.startsBefore) {
    params.set('startsBefore', new Date(`${filters.startsBefore}T23:59:59.999`).toISOString());
  }

  if (filters.minPrice?.trim()) {
    params.set('minPriceMinor', String(Math.round(Number(filters.minPrice) * 100)));
  }

  if (filters.maxPrice?.trim()) {
    params.set('maxPriceMinor', String(Math.round(Number(filters.maxPrice) * 100)));
  }

  return `/api/events/search?${params.toString()}`;
}
