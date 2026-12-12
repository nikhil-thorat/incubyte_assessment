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

    expect(await screen.findByText('Harbour Lights')).toBeTruthy();
    expect(screen.getByText('The Glasshouse')).toBeTruthy();
    expect(screen.getByText('₹50.00')).toBeTruthy();
    expect(screen.getByText('18 seats left')).toBeTruthy();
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
    await screen.findByText('Harbour Lights');

    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Music' } });
    fireEvent.change(screen.getByLabelText('Minimum price'), { target: { value: '40' } });
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2031-04-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
    await screen.findByText('Harbour Lights');

    const [url] = request.mock.calls[1] ?? [];
    const params = new URL(String(url)).searchParams;
    expect(String(url)).toContain('/api/events/search');
    expect(params.get('category')).toBe('Music');
    expect(params.get('minPriceMinor')).toBe('4000');
    expect(params.get('startsAfter')).toBe(new Date('2031-04-01T00:00:00').toISOString());
  });

  it('explains that event browsing requires sign-in', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication is required.' } },
        401,
      ),
    );
    render(<EventBrowser />);

    expect((await screen.findByRole('alert')).textContent).toContain('Sign in to browse events.');
    expect(
      within(screen.getByRole('alert')).getByRole('link', { name: 'Sign in' }).getAttribute('href'),
    ).toBe('/login');
  });

  it('rejects an inverted price range before searching', async () => {
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ events: [event] }));
    render(<EventBrowser />);
    await screen.findByText('Harbour Lights');

    fireEvent.change(screen.getByLabelText('Minimum price'), { target: { value: '80' } });
    fireEvent.change(screen.getByLabelText('Maximum price'), { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));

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
    await screen.findByText('Harbour Lights');

    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2020-04-30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Choose an end date that includes an upcoming event.',
    );
    expect(request).toHaveBeenCalledTimes(1);
  });
});
