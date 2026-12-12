import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Event } from '@/lib/events';
import AdminOverview from './page';

vi.mock('@/lib/events', () => ({
  getEvents: vi.fn(),
}));

vi.mock('@/lib/users', () => ({
  listUsers: vi.fn().mockResolvedValue([]),
}));

import { getEvents } from '@/lib/events';

const events: Event[] = [
  {
    id: 'evt-1',
    eventCode: 'EVT-A1',
    name: 'TypeScript Bengaluru',
    venue: 'Koramangala, Bengaluru',
    city: 'Bangalore',
    category: 'Conference',
    startsAt: '2026-12-18T09:00:00.000Z',
    ticketPriceMinor: 120000,
    availableSeats: 17,
  },
  {
    id: 'evt-2',
    eventCode: 'EVT-A2',
    name: 'React Chennai',
    venue: 'Teynampet, Chennai',
    city: 'Chennai',
    category: 'Meetup',
    startsAt: '2026-12-20T09:00:00.000Z',
    ticketPriceMinor: 0,
    availableSeats: 0,
  },
];

describe('admin overview', () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('derives event and seat totals from the upcoming event records', async () => {
    vi.mocked(getEvents).mockResolvedValue(events);
    render(<AdminOverview />);

    const stats = await screen.findByRole('region', { name: 'Upcoming event statistics' });
    const metrics = stats.querySelectorAll('div');
    expect(within(metrics[0] as HTMLElement).getByText('2')).toBeTruthy();
    expect(within(metrics[1] as HTMLElement).getByText('1')).toBeTruthy();
    expect(within(metrics[2] as HTMLElement).getByText('17')).toBeTruthy();
    expect(within(metrics[3] as HTMLElement).getByText('1')).toBeTruthy();
    expect(screen.getByText('TypeScript Bengaluru')).toBeTruthy();
    expect(screen.getByText('React Chennai')).toBeTruthy();
  });
});
