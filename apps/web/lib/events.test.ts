import { afterEach, describe, expect, it, vi } from 'vitest';

import { getAllEvents, getEvents, getEventsByCity } from './events';

const event = {
  id: 'event-1',
  eventCode: 'EVT-0102030405',
  name: 'Harbour Lights',
  venue: 'The Glasshouse',
  city: 'Bangalore',
  category: 'Music',
  startsAt: '2031-05-01T19:00:00.000Z',
  ticketPriceMinor: 5000,
  availableSeats: 18,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('getEvents', () => {
  afterEach(() => vi.restoreAllMocks());

  it('loads upcoming events using the session cookie', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ events: [event] }));

    await expect(getEvents()).resolves.toEqual([event]);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:4000/api/events',
      expect.objectContaining({ credentials: 'include' }),
    );
  });

  it('converts form prices to paise and sends supported filters', async () => {
    const now = new Date('2031-03-01T10:00:00.000Z');
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ events: [event] }));

    await getEvents(
      {
        name: 'Harbour',
        venue: 'Glasshouse',
        city: 'Bangalore',
        category: 'Music',
        startsAfter: '2031-04-01',
        startsBefore: '2031-04-30',
        minPrice: '40',
        maxPrice: '75.50',
      },
      now,
    );

    const [url] = request.mock.calls[0] ?? [];
    const params = new URL(String(url)).searchParams;
    expect(String(url)).toContain('/api/events/search');
    expect(params.get('name')).toBe('Harbour');
    expect(params.get('venue')).toBe('Glasshouse');
    expect(params.get('city')).toBe('Bangalore');
    expect(params.get('category')).toBe('Music');
    expect(params.get('minPriceMinor')).toBe('4000');
    expect(params.get('maxPriceMinor')).toBe('7550');
    expect(params.get('startsAfter')).toBe(new Date('2031-04-01T00:00:00').toISOString());
    expect(params.get('startsBefore')).toBe(new Date('2031-04-30T23:59:59.999').toISOString());
  });

  it('preserves backend status and message for the auth state', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ error: { message: 'Authentication is required.' } }, 401),
    );

    await expect(getEvents()).rejects.toMatchObject({
      status: 401,
      message: 'Authentication is required.',
    });
  });

  it('loads city-filtered upcoming events via /api/events?city=', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ events: [event] }));

    await expect(getEventsByCity('Bangalore')).resolves.toEqual([event]);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:4000/api/events?city=Bangalore',
      expect.objectContaining({ credentials: 'include' }),
    );
  });

  it('loads all events including past ones for admin via search endpoint', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ events: [event] }));

    await expect(getAllEvents()).resolves.toEqual([event]);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:4000/api/events/search',
      expect.objectContaining({ credentials: 'include' }),
    );
  });
});
