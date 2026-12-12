import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { User } from '@/lib/auth';

let mockAuthUser: User | null = null;
let mockAuthProvided = false;

vi.mock('@/components/auth-provider', () => ({
  useOptionalAuth: () =>
    mockAuthProvided
      ? {
          user: mockAuthUser,
          isLoading: false,
          refresh: vi.fn(),
          setUser: vi.fn(),
          logout: vi.fn(),
        }
      : null,
}));

import FeaturedEvents from './featured-events';

function makeEvent(index: number, city = 'Bangalore') {
  return {
    id: `event-${index}`,
    eventCode: `EVT-000000000${index}`,
    name: `Tech Summit ${index}`,
    venue: `Venue ${index}, ${city}`,
    city,
    category: 'Conference',
    startsAt: `2031-05-0${Math.min(index, 9)}T19:00:00.000Z`,
    ticketPriceMinor: 5000 * index,
    availableSeats: 10 + index,
  };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('featured events', () => {
  afterEach(() => {
    cleanup();
    mockAuthUser = null;
    mockAuthProvided = false;
    vi.restoreAllMocks();
  });

  it('shows top events in the signed-in user city and limits upcoming marquee to 6 events', async () => {
    mockAuthProvided = true;
    mockAuthUser = {
      id: 'user-1',
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      city: 'Pune',
      role: 'user',
      createdAt: '2026-01-01T00:00:00.000Z',
    };

    const puneEvent = makeEvent(1, 'Pune');
    const allUpcoming = Array.from({ length: 8 }, (_, idx) => makeEvent(idx + 1, 'Bangalore'));

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('city=Pune')) {
        return jsonResponse({ events: [puneEvent] });
      }
      return jsonResponse({ events: allUpcoming });
    });

    render(<FeaturedEvents />);

    const citySection = await screen.findByRole('region', { name: 'Top events in Pune' });
    expect(within(citySection).getByText('Tech Summit 1')).toBeTruthy();
    expect(within(citySection).getByText('Venue 1, Pune')).toBeTruthy();

    const upcomingSection = screen.getByRole('region', { name: 'Upcoming events' });
    expect(within(upcomingSection).getAllByText('Tech Summit 6').length).toBeGreaterThan(0);
    expect(within(upcomingSection).queryByText('Tech Summit 7')).toBeNull();
    expect(within(upcomingSection).getByRole('button', { name: 'Pause auto-scrolling events' })).toBeTruthy();
  });

  it('invites signed-out visitors to sign in when events are protected', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ error: { message: 'Authentication is required.' } }, 401),
    );
    render(<FeaturedEvents />);

    expect(await screen.findByText('Sign in to see the lineup.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Sign in' }).getAttribute('href')).toBe('/login');
  });
});
