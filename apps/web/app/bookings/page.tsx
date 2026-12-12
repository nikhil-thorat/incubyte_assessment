import type { Metadata } from 'next';
import BookingsClient from './bookings-client';

export const metadata: Metadata = {
  title: 'My bookings',
};

export default function BookingsPage() {
  return <BookingsClient />;
}
