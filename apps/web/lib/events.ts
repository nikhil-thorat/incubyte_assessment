export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPriceMinor: number;
  availableSeats: number;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: string;
  startsAfter?: string;
  startsBefore?: string;
  minPrice?: string;
  maxPrice?: string;
}

export class EventApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'EventApiError';
  }
}

const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export async function getEvents(filters: EventFilters = {}, now = new Date()): Promise<Event[]> {
  const hasFilters = Object.values(filters).some((value) => value?.trim());
  const url = hasFilters ? createSearchUrl(filters, now) : `${apiBase}/api/events`;
  const response = await fetch(url, { credentials: 'include' });
  const body = (await response.json()) as {
    events?: Event[];
    error?: { message?: string };
  };

  if (!response.ok) {
    throw new EventApiError(response.status, body.error?.message ?? 'Could not load events.');
  }

  return body.events ?? [];
}

function createSearchUrl(filters: EventFilters, now: Date): string {
  const params = new URLSearchParams();
  const name = filters.name?.trim();
  const venue = filters.venue?.trim();
  const category = filters.category?.trim();

  if (name) params.set('name', name);
  if (venue) params.set('venue', venue);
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

  return `${apiBase}/api/events/search?${params.toString()}`;
}
