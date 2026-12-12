import type { Metadata } from 'next';
import { Suspense } from 'react';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';
import EventDetailClient from './event-detail-client';

export const metadata: Metadata = {
  title: 'Event details',
  description: 'Read the full agenda and reserve your seats.',
};

function EventDetailFallback() {
  return (
    <main className="page-shell event-detail-page">
      <SiteHeader active="explore" />
      <div className="page-body">
        <p className="featured-state" role="status">
          Loading event…
        </p>
      </div>
      <SiteFooter />
    </main>
  );
}

export default function EventDetailPage() {
  return (
    <Suspense fallback={<EventDetailFallback />}>
      <EventDetailClient />
    </Suspense>
  );
}
