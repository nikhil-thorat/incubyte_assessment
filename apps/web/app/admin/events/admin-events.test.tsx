import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Event } from '@/lib/events';
import AdminEvents from './admin-events';

vi.mock('@/lib/events', () => ({
  addSeats: vi.fn(),
  createEvent: vi.fn(),
  deleteEvent: vi.fn(),
  getAllEvents: vi.fn(),
  TECH_CATEGORIES: ['Conference', 'Meetup', 'Workshop'],
  updateEvent: vi.fn(),
}));

import { addSeats, createEvent, getAllEvents } from '@/lib/events';

const existingEvent: Event = {
  id: 'evt-1',
  eventCode: 'EVT-0102030405',
  name: 'TypeScript Bengaluru',
  venue: 'Koramangala, Bengaluru',
  city: 'Bangalore',
  category: 'Conference',
  startsAt: '2031-05-01T10:00:00.000Z',
  ticketPriceMinor: 120000,
  availableSeats: 18,
};

const pastEvent: Event = {
  id: 'evt-past',
  eventCode: 'EVT-PAST000001',
  name: 'Systems Summit 2024',
  venue: 'Indiranagar, Bengaluru',
  city: 'Bangalore',
  category: 'Conference',
  startsAt: '2024-05-01T10:00:00.000Z',
  ticketPriceMinor: 50000,
  availableSeats: 4,
};

describe('admin event management', () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('creates an event using the supported event fields including zero seats', async () => {
    const createdEvent = { ...existingEvent, id: 'evt-2', name: 'React Pune', availableSeats: 0 };
    vi.mocked(getAllEvents).mockResolvedValue([]);
    vi.mocked(createEvent).mockResolvedValue(createdEvent);
    render(<AdminEvents />);

    fireEvent.click(await screen.findByRole('button', { name: 'Create event' }));
    fireEvent.change(screen.getByLabelText('Event name'), { target: { value: 'React Pune' } });
    fireEvent.change(screen.getByLabelText('Venue'), { target: { value: 'Hinjewadi, Pune' } });
    fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Pune' } });
    fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: '2031-06-12T10:30' } });
    fireEvent.change(screen.getByLabelText('Ticket price (₹)'), { target: { value: '850' } });
    fireEvent.change(screen.getByLabelText('Available seats'), { target: { value: '0' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Create event' })[1] as HTMLButtonElement);

    await waitFor(() => expect(createEvent).toHaveBeenCalledWith({
      name: 'React Pune',
      venue: 'Hinjewadi, Pune',
      city: 'Pune',
      category: 'Conference',
      startsAt: new Date('2031-06-12T10:30').toISOString(),
      ticketPriceMinor: 85000,
      availableSeats: 0,
    }));
    expect((await screen.findByRole('status')).textContent).toContain('Event created.');
  });

  it('shows upcoming and past events, filters by schedule, and adds seats', async () => {
    vi.mocked(getAllEvents).mockResolvedValue([pastEvent, existingEvent]);
    vi.mocked(addSeats).mockResolvedValue({ ...existingEvent, availableSeats: 28 });
    render(<AdminEvents />);

    expect(await screen.findByText('TypeScript Bengaluru')).toBeTruthy();
    expect(screen.getByText('Systems Summit 2024')).toBeTruthy();
    expect(screen.getByText(/EVT-PAST000001 · Conference · Past/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter by schedule'), { target: { value: 'past' } });
    expect(screen.queryByText('TypeScript Bengaluru')).toBeNull();
    expect(screen.getByText('Systems Summit 2024')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter by schedule'), { target: { value: 'upcoming' } });
    expect(screen.getByText('TypeScript Bengaluru')).toBeTruthy();
    expect(screen.queryByText('Systems Summit 2024')).toBeNull();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search events' }), { target: { value: 'no match' } });
    expect(await screen.findByText('No events match this search.')).toBeTruthy();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search events' }), { target: { value: 'TypeScript' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add seats' }));
    const seatPanel = screen.getByRole('region', { name: 'Add seats' });
    const seatInput = within(seatPanel).getByLabelText('Additional seats') as HTMLInputElement;
    fireEvent.change(seatInput, { target: { value: '10' } });
    expect(seatInput.value).toBe('10');
    fireEvent.click(within(seatPanel).getByRole('button', { name: 'Add seats' }));

    await waitFor(() => expect(addSeats).toHaveBeenCalledWith('evt-1', 10));
    expect((await screen.findByRole('status')).textContent).toContain('10 seats added to TypeScript Bengaluru.');
  });

  it('supports writing a markdown description when creating an event', async () => {
    const createdEvent = {
      ...existingEvent,
      id: 'evt-3',
      name: 'Rust Systems Day',
      description: '## Agenda\n\n- Zero-copy parsing',
    };
    vi.mocked(getAllEvents).mockResolvedValue([]);
    vi.mocked(createEvent).mockResolvedValue(createdEvent);
    render(<AdminEvents />);

    fireEvent.click(await screen.findByRole('button', { name: 'Create event' }));
    fireEvent.change(screen.getByLabelText('Event name'), { target: { value: 'Rust Systems Day' } });
    fireEvent.change(screen.getByLabelText('Venue'), { target: { value: 'Indiranagar, Bengaluru' } });
    fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Bangalore' } });
    fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: '2031-07-10T10:00' } });
    fireEvent.change(screen.getByLabelText('Ticket price (₹)'), { target: { value: '999' } });
    fireEvent.change(screen.getByLabelText('Available seats'), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Markdown' }));
    fireEvent.change(screen.getByLabelText('Event description markdown'), {
      target: { value: '## Agenda\n\n- Zero-copy parsing' },
    });
    fireEvent.click(screen.getAllByRole('button', { name: 'Create event' })[1] as HTMLButtonElement);

    await waitFor(() =>
      expect(createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Rust Systems Day',
          description: '## Agenda\n\n- Zero-copy parsing',
        }),
      ),
    );
  });
});
