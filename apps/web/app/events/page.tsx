import type { Metadata } from 'next';
import EventBrowser from './event-browser';

export const metadata: Metadata = {
  title: 'Browse events',
  description: 'Search upcoming events by name, venue, category, date, and price.',
};

export default function EventsPage() {
  return <EventBrowser />;
}
