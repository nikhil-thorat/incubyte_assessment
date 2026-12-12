import { Suspense } from 'react';
import type { Metadata } from 'next';
import EventBrowser from './event-browser';

export const metadata: Metadata = {
  title: 'Explore',
};

async function EventsContent({
  searchParams,
}: {
  searchParams: Promise<{ name?: string }>;
}) {
  const params = await searchParams;
  return <EventBrowser initialName={params.name ?? ''} />;
}

export default function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="page-shell">
          <p className="featured-state" role="status">
            Loading conferences…
          </p>
        </main>
      }
    >
      <EventsContent searchParams={searchParams} />
    </Suspense>
  );
}
