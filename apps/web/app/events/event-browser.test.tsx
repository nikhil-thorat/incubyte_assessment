import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const replaceMock = vi.fn();
let currentSearchParams = new URLSearchParams();
let mockAuthUser: {
  id: string;
  name: string;
  email: string;
  city: string;
  role: 'user' | 'admin';
  createdAt: string;
} | null = null;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => currentSearchParams,
}));

vi.mock('@/components/auth-provider', () => ({
  useAuth: () => ({
    user: mockAuthUser,
    isLoading: false,
    refresh: vi.fn(),
    setUser: vi.fn(),
    logout: vi.fn(),
  }),
  useOptionalAuth: () => ({
    user: mockAuthUser,
    isLoading: false,
    refresh: vi.fn(),
    setUser: vi.fn(),
    logout: vi.fn(),
  }),
}));

import EventBrowser from './event-browser';

const event = {
  id: 'event-1',
  eventCode: 'EVT-0102030405',
  name: 'Harbour Lights',
  venue: 'The Glasshouse',
  city: 'Bangalore',
  category: 'Conference',
  startsAt: '2031-05-01T19:00:00.000Z',
  ticketPriceMinor: 50000,
  availableSeats: 18,
};

const signedInUser = {
  id: 'user-1',
  name: 'Dev User',
  email: 'dev@example.com',
  city: 'Bangalore',
  role: 'user' as const,
  createdAt: '2026-01-01T00:00:00.000Z',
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
    currentSearchParams = new URLSearchParams();
    mockAuthUser = signedInUser;
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('shows real upcoming events without a redundant Coming up rail', async () => {
    mockAuthUser = signedInUser;
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ events: [event] }));
    render(<EventBrowser />);

    expect(await screen.findByText('Harbour Lights')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Coming up' })).toBeNull();
    expect(screen.getByText('The Glasshouse')).toBeTruthy();
    expect(screen.getByText('₹500')).toBeTruthy();
    expect(screen.getByText('18 seats left')).toBeTruthy();
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/events'),
      expect.objectContaining({ credentials: 'include' }),
    );
  });

  it('filters using city, category pills, and dual-handle price range slider', async () => {
    mockAuthUser = signedInUser;
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ events: [event] }))
      .mockResolvedValueOnce(jsonResponse({ events: [event] }));
    render(<EventBrowser />);
    await screen.findByText('Harbour Lights');

    fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Bangalore' } });
    fireEvent.change(screen.getByLabelText('Minimum price'), { target: { value: '400' } });
    fireEvent.change(screen.getByLabelText('Maximum price'), { target: { value: '1200' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await screen.findByText('Harbour Lights');

    const [url] = request.mock.calls[1] ?? [];
    const params = new URL(String(url)).searchParams;
    expect(String(url)).toContain('/api/events/search');
    expect(params.get('city')).toBe('Bangalore');
    expect(params.get('minPriceMinor')).toBe('40000');
    expect(params.get('maxPriceMinor')).toBe('120000');
  });

  it('starts with URL search filters and passes them to the search endpoint', async () => {
    mockAuthUser = signedInUser;
    currentSearchParams = new URLSearchParams('name=Harbour+Lights&city=Bangalore&min=400');
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => jsonResponse({ events: [event] }));
    render(<EventBrowser initialName="Harbour Lights" />);

    expect(await screen.findByText('Harbour Lights')).toBeTruthy();
    expect((screen.getByLabelText('Search events') as HTMLInputElement).value).toBe('Harbour Lights');
    expect((screen.getByLabelText('City') as HTMLInputElement).value).toBe('Bangalore');
    expect((screen.getByLabelText('Minimum price') as HTMLInputElement).value).toBe('400');
    expect(
      request.mock.calls.some(([url]) => String(url).includes('/api/events/search?')),
    ).toBe(true);
  });

  it('explains that event browsing requires sign-in', async () => {
    mockAuthUser = null;
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication is required.' } },
        401,
      ),
    );
    render(<EventBrowser />);

    const gate = await screen.findByRole('region', { name: 'Sign in to explore tech events.' });
    expect(within(gate).getByRole('link', { name: 'Sign in' }).getAttribute('href')).toBe('/login');
  });

  it('supports quick ticket presets (1, 2, 4) and exact booking input', async () => {
    mockAuthUser = signedInUser;
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ events: [event] }))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            booking: {
              id: 'booking-1',
              userId: 'user-1',
              eventId: 'event-1',
              tickets: 4,
              totalPriceMinor: 200000,
              status: 'confirmed',
              bookedAt: '2026-12-12T12:00:00.000Z',
            },
          },
          201,
        ),
      );

    render(<EventBrowser />);
    await screen.findByText('Harbour Lights');

    fireEvent.click(screen.getByRole('button', { name: '4' }));
    expect((screen.getByLabelText('Tickets') as HTMLInputElement).value).toBe('4');
    fireEvent.click(screen.getByRole('button', { name: /Book seats/ }));

    expect((await screen.findByRole('status')).textContent).toContain('Booked 4 tickets · ₹2,000.');
    expect(screen.getByText('14 seats left')).toBeTruthy();
  });
});
