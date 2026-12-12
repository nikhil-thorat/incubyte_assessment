import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import FeaturedEvents from './featured-events';

const event = {
  id: 'event-1',
  eventCode: 'EVT-0102030405',
  name: 'Harbour Lights',
  venue: 'Indiranagar, Bengaluru',
  category: 'Conference',
  startsAt: '2031-05-01T19:00:00.000Z',
  ticketPriceMinor: 5000,
  availableSeats: 18,
};

describe('featured events', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows upcoming event details in a horizontally navigable rail', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ events: [event] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    render(<FeaturedEvents />);

    expect(await screen.findByText('Harbour Lights')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Top events in Bangalore' })).toBeTruthy();
    expect(screen.getByText('Indiranagar, Bengaluru')).toBeTruthy();
    expect(screen.getByText('₹50')).toBeTruthy();
  });

  it('invites signed-out visitors to sign in when events are protected', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'Authentication is required.' } }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    render(<FeaturedEvents />);

    expect(await screen.findByText('Sign in to see the lineup.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Sign in' }).getAttribute('href')).toBe('/login');
  });
});
