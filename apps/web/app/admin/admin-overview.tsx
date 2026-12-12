'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Plus, RotateCw, Users } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { getEvents, type Event } from '@/lib/events';
import { formatEventWhen, formatPrice } from '@/lib/format';
import { listUsers, type AdminUser } from '@/lib/users';

export default function AdminOverview() {
  const [events, setEvents] = useState<Event[]>([]);
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isActive = true;
    getEvents()
      .then((items) => {
        if (isActive) setEvents(items);
      })
      .catch((cause: unknown) => {
        if (isActive)
          setError(cause instanceof ApiError ? cause.message : 'Could not load upcoming events.');
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    listUsers()
      .then((items) => {
        if (isActive) setUsers(items);
      })
      .catch(() => {
        // Optional secondary panel; overview metrics still render from events.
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
  const recentUsers = users ? users.slice(0, 4) : [];

  return (
    <div className="admin-screen admin-overview">
      <div className="admin-title-row">
        <div>
          <h1>Overview</h1>
          <p>Live inventory across upcoming tech events, seat capacity, and registered members.</p>
        </div>
        <Link className="admin-primary-action" href="/admin/events?new=1">
          <Plus size={16} aria-hidden="true" /> Create event
        </Link>
      </div>

      {error ? (
        <div className="admin-message" role="alert">
          <p>Event inventory could not be loaded.</p>
          <span>{error}</span>
          <button
            className="admin-text-button"
            type="button"
            onClick={() => window.location.reload()}
          >
            <RotateCw size={15} aria-hidden="true" /> Try again
          </button>
        </div>
      ) : (
        <>
          <section
            className="admin-metrics"
            aria-label="Upcoming event statistics"
            aria-busy={isLoading}
          >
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

          <section className="admin-panel-card admin-table-section" aria-labelledby="next-events-title">
            <div className="admin-section-heading">
              <div>
                <h2 id="next-events-title">Next on the calendar</h2>
                <p>
                  {isLoading
                    ? 'Loading event inventory…'
                    : `${events.length} upcoming ${events.length === 1 ? 'event' : 'events'}`}
                </p>
              </div>
              <Link href="/admin/events">
                Manage events <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {isLoading ? (
              <p className="admin-inline-state" role="status">
                Loading upcoming events…
              </p>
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
                      <th scope="col" className="numeric">
                        Seats open
                      </th>
                      <th scope="col" className="numeric">
                        Ticket
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {nextEvents.map((event) => {
                      const when = formatEventWhen(event.startsAt);
                      return (
                        <tr key={event.id}>
                          <th scope="row">
                            <Link href="/admin/events" className="admin-event-name">
                              {event.name}
                            </Link>
                            <span className="admin-row-meta">
                              <span className="admin-cat-badge">{event.category}</span>
                              {event.eventCode}
                            </span>
                          </th>
                          <td>
                            {event.venue}
                            {event.city ? (
                              <span className="admin-row-meta">{event.city}</span>
                            ) : null}
                          </td>
                          <td>
                            <time dateTime={event.startsAt}>{when.long}</time>
                          </td>
                          <td className="numeric">
                            <span
                              className={event.availableSeats === 0 ? 'admin-sold-out' : 'admin-seats-ok'}
                            >
                              {event.availableSeats.toLocaleString('en-IN')}
                            </span>
                          </td>
                          <td className="numeric">{formatPrice(event.ticketPriceMinor)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {users && (
            <section className="admin-panel-card admin-users-snapshot" aria-labelledby="recent-users-title">
              <div className="admin-section-heading">
                <div>
                  <h2 id="recent-users-title">Registered members</h2>
                  <p>
                    {users.length} {users.length === 1 ? 'account' : 'accounts'} across Event++
                  </p>
                </div>
                <Link href="/admin/users">
                  <Users size={15} aria-hidden="true" /> Manage users{' '}
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>

              <div className="admin-member-pills">
                {recentUsers.map((member) => (
                  <div className="admin-member-chip" key={member.id}>
                    <span className="member-avatar" aria-hidden="true">
                      {member.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="member-chip-copy">
                      <strong>{member.name}</strong>
                      <span>
                        {member.city} · {member.role}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
