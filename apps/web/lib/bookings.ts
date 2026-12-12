import { apiFetch } from './api';

export interface BookingEventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  city: string;
  category: string;
  startsAt: string;
}

export interface BookingWithEvent {
  id: string;
  tickets: number;
  totalPriceMinor: number;
  status: 'confirmed' | 'cancelled';
  bookedAt: string;
  event: BookingEventSummary;
}

export async function listMyBookings(): Promise<BookingWithEvent[]> {
  const body = await apiFetch<{ bookings: BookingWithEvent[] }>('/api/bookings/me');
  return body.bookings;
}

export async function cancelBooking(id: string): Promise<void> {
  await apiFetch(`/api/bookings/${id}/cancel`, { method: 'POST' });
}
