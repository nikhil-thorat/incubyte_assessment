'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, RotateCw } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { getEvents, type Event } from '@/lib/events';
import { formatEventWhen, formatPrice } from '@/lib/format';

export default function AdminOverview() {
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isActive = true;
    getEvents()
      .then((items) => {
        if (isActive) setEvents(items);
      })
      .catch((cause: unknown) => {
        if (isActive) setError(cause instanceof ApiError ? cause.message : 'Could not load upcoming events.');
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, []);

  const openEvents = events.filter((event) => event.availableSeats > 0);
  const soldOutEvents = events.length - openEvents.length;
  const availableSeats = events.reduce((sum, event) => sum + event.availableSeats, 0);
  const nextEvents = [...events]
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 5);

  return (
    <div className="admin-screen admin-overview">
      <div className="admin-title-row">
        <div>
          <h1>Overview</h1>
          <p>Upcoming developer events and their available seats.</p>
        </div>
        <Link className="admin-primary-action" href="/admin/events?new=1">
          Create event <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {error ? (
        <div className="admin-message" role="alert">
          <p>Event inventory could not be loaded.</p>
          <span>{error}</span>
          <button className="admin-text-button" type="button" onClick={() => window.location.reload()}>
            <RotateCw size={15} aria-hidden="true" /> Try again
          </button>
        </div>
      ) : (
        <>
          <section className="admin-metrics" aria-label="Upcoming event statistics" aria-busy={isLoading}>
            <div>
              <span>Upcoming events</span>
              <strong>{isLoading ? '—' : events.length}</strong>
            </div>
            <div>
              <span>Booking open</span>
              <strong>{isLoading ? '—' : openEvents.length}</strong>
            </div>
            <div>
              <span>Seats available</span>
              <strong>{isLoading ? '—' : availableSeats.toLocaleString('en-IN')}</strong>
            </div>
            <div>
              <span>Sold out</span>
              <strong>{isLoading ? '—' : soldOutEvents}</strong>
            </div>
          </section>

          <section className="admin-table-section" aria-labelledby="next-events-title">
            <div className="admin-section-heading">
              <div>
                <h2 id="next-events-title">Next on the calendar</h2>
                <p>{isLoading ? 'Loading event inventory…' : `${events.length} upcoming ${events.length === 1 ? 'event' : 'events'}`}</p>
              </div>
              <Link href="/admin/events">All events <ArrowRight size={15} aria-hidden="true" /></Link>
            </div>

            {isLoading ? (
              <p className="admin-inline-state" role="status">Loading upcoming events…</p>
            ) : nextEvents.length === 0 ? (
              <div className="admin-inline-state">
                <p>No upcoming events are listed.</p>
                <Link href="/admin/events?new=1">Create the first event</Link>
              </div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table admin-overview-table">
                  <thead>
                    <tr>
                      <th scope="col">Event</th>
                      <th scope="col">Venue</th>
                      <th scope="col">Starts</th>
                      <th scope="col" className="numeric">Seats open</th>
                      <th scope="col" className="numeric">Ticket</th>
                    </tr>
                  </thead>
                  <tbody>
                    {nextEvents.map((event) => {
                      const when = formatEventWhen(event.startsAt);
                      return (
                        <tr key={event.id}>
                          <th scope="row">
                            <Link href="/admin/events" className="admin-event-name">{event.name}</Link>
                            <span className="admin-row-meta">{event.category}</span>
                          </th>
                          <td>{event.venue}</td>
                          <td><time dateTime={event.startsAt}>{when.long}</time></td>
                          <td className="numeric">{event.availableSeats.toLocaleString('en-IN')}</td>
                          <td className="numeric">{formatPrice(event.ticketPriceMinor)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <p className="admin-data-note">Overview totals come from upcoming event records. The current API does not provide organization-wide user or booking totals.</p>
        </>
      )}
    </div>
  );
}
