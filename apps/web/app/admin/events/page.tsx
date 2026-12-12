import { Suspense } from 'react';
import type { Metadata } from 'next';
import AdminEvents from './admin-events';

export const instant = false;

export const metadata: Metadata = {
  title: 'Events',
};

async function AdminEventsContent({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const params = await searchParams;
  return <AdminEvents startInCreateMode={params.new === '1'} />;
}

export default function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <p className="admin-inline-state" role="status">
          Loading events…
        </p>
      }
    >
      <AdminEventsContent searchParams={searchParams} />
    </Suspense>
  );
}
