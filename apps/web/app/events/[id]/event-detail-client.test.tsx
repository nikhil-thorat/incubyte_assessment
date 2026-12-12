import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

let mockParamId = 'evt-1';

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: mockParamId }),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('@/components/auth-provider', () => ({
  useAuth: () => ({
    user: {
      id: 'user-1',
      name: 'Dev User',
      email: 'dev@example.com',
      city: 'Bangalore',
      role: 'user',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    isLoading: false,
    refresh: vi.fn(),
    setUser: vi.fn(),
    logout: vi.fn(),
  }),
  useOptionalAuth: () => ({
    user: {
      id: 'user-1',
      name: 'Dev User',
      email: 'dev@example.com',
      city: 'Bangalore',
      role: 'user',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    isLoading: false,
    refresh: vi.fn(),
    setUser: vi.fn(),
    logout: vi.fn(),
  }),
}));

import EventDetailClient from './event-detail-client';

const sampleEvent = {
  id: 'evt-1',
  eventCode: 'EVT-DEMO01',
  name: 'React Day Bangalore',
  venue: 'Indiranagar Convention Hall',
  city: 'Bangalore',
  category: 'Conference',
  description: '## Agenda\n\n- **Keynote** on React architecture\n- Live profiling lab',
  startsAt: '2031-05-01T10:00:00.000Z',
  ticketPriceMinor: 150000,
  availableSeats: 20,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('event detail page', () => {
  afterEach(() => {
    cleanup();
    mockParamId = 'evt-1';
    vi.restoreAllMocks();
  });

  it('renders the event markdown description and books tickets live', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ event: sampleEvent }))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            booking: {
              id: 'b-1',
              userId: 'user-1',
              eventId: 'evt-1',
              tickets: 2,
              totalPriceMinor: 300000,
              status: 'confirmed',
              bookedAt: '2026-12-13T00:00:00.000Z',
            },
          },
          201,
        ),
      );

    render(<EventDetailClient />);

    expect(await screen.findByRole('heading', { name: 'React Day Bangalore' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Agenda' })).toBeTruthy();
    expect(screen.getByText('Live profiling lab')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '2' }));
    const bookBtn = screen.getByRole('button', { name: /Book seats/ });
    fireEvent.click(bookBtn);
    // Rapid duplicate clicks must be ignored while booking & during cooldown
    fireEvent.click(bookBtn);
    fireEvent.click(bookBtn);

    expect((await screen.findByRole('status')).textContent).toContain('Booked 2 tickets · ₹3,000.');
    expect(screen.getByText('18 seats left')).toBeTruthy();
    expect((await screen.findByRole('button', { name: /Pass issued/ })).hasAttribute('disabled')).toBe(true);
    // 1 GET event + 1 POST book only (duplicates ignored)
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('shows a clean not-found panel when the event does not exist', async () => {
    mockParamId = 'missing-id';
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      jsonResponse({ error: { code: 'NOT_FOUND', message: 'Event not found.' } }, 404),
    );

    render(<EventDetailClient />);

    expect(await screen.findByRole('heading', { name: 'Event not found' })).toBeTruthy();
  });
});
