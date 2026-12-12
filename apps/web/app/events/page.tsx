import type { Metadata } from 'next';
import { Suspense } from 'react';
import EventBrowser from './event-browser';
import SiteHeader from '@/components/site-header';

export const metadata: Metadata = {
  title: 'Browse events',
  description: 'Search upcoming events by name, venue, category, date, and price.',
};

export default function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<EventsLoading />}>
      <EventsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function EventsContent({
  searchParams,
}: {
  searchParams: Promise<{ name?: string | string[] }>;
}) {
  const params = await searchParams;
  const name = Array.isArray(params.name) ? params.name[0] : params.name;

  return <EventBrowser initialName={name?.trim() ?? ''} />;
}

function EventsLoading() {
  return (
    <main className="events-page">
      <SiteHeader active="explore" />
      <p className="event-status" role="status">Preparing event search…</p>
    </main>
  );
}
