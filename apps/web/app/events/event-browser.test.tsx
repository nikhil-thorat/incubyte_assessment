import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import EventBrowser from './event-browser';

const event = {
  id: 'event-1',
  eventCode: 'EVT-0102030405',
  name: 'Harbour Lights',
  venue: 'The Glasshouse',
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

describe('event browser', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows real upcoming events with readable date, price, and availability', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ events: [event] }));
    render(<EventBrowser />);

    expect((await screen.findAllByText('Harbour Lights')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('The Glasshouse').length).toBeGreaterThan(0);
    expect(screen.getAllByText('₹50.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('18 seats left').length).toBeGreaterThan(0);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/events'),
      expect.objectContaining({ credentials: 'include' }),
    );
  });

  it('uses backend filters and retains future-only event results', async () => {
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ events: [event] }))
      .mockResolvedValueOnce(jsonResponse({ events: [event] }));
    render(<EventBrowser />);
    await screen.findAllByText('Harbour Lights');

    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Music' } });
    fireEvent.change(screen.getByLabelText('Minimum price'), { target: { value: '40' } });
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2031-04-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Find events' }));
    await screen.findAllByText('Harbour Lights');

    const [url] = request.mock.calls[1] ?? [];
    const params = new URL(String(url)).searchParams;
    expect(String(url)).toContain('/api/events/search');
    expect(params.get('category')).toBe('Music');
    expect(params.get('minPriceMinor')).toBe('4000');
    expect(params.get('startsAfter')).toBe(new Date('2031-04-01T00:00:00').toISOString());
  });

  it('starts with a name search passed from the landing page', async () => {
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ events: [event] }));
    render(<EventBrowser initialName="Harbour Lights" />);

    expect((await screen.findAllByText('Harbour Lights')).length).toBeGreaterThan(0);
    expect((screen.getByLabelText('Search events') as HTMLInputElement).value).toBe('Harbour Lights');
    expect(String(request.mock.calls[1]?.[0])).toContain('/api/events/search?');
  });

  it('explains that event browsing requires sign-in', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication is required.' } },
        401,
      ),
    );
    render(<EventBrowser />);

    const gate = await screen.findByRole('region', { name: 'Sign in to see what’s coming up.' });
    expect(
      within(gate).getByRole('link', { name: 'Sign in' }).getAttribute('href'),
    ).toBe('/login');
  });

  it('rejects an inverted price range before searching', async () => {
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ events: [event] }));
    render(<EventBrowser />);
    await screen.findAllByText('Harbour Lights');

    fireEvent.change(screen.getByLabelText('Minimum price'), { target: { value: '80' } });
    fireEvent.change(screen.getByLabelText('Maximum price'), { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: 'Find events' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'The minimum price must be lower than the maximum.',
    );
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('does not send a past-only date range to the upcoming-event search', async () => {
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ events: [event] }));
    render(<EventBrowser />);
    await screen.findAllByText('Harbour Lights');

    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2020-04-30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Find events' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Choose an end date that includes an upcoming event.',
    );
    expect(request).toHaveBeenCalledTimes(1);
  });
});
