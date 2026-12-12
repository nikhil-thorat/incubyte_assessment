'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, LoaderCircle, MapPin, RotateCw } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { cancelBooking, listMyBookings, type BookingWithEvent } from '@/lib/bookings';
import { formatEventWhen, formatPrice, hasEventStarted } from '@/lib/format';
import { useAuth } from '@/components/auth-provider';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';

type BookingTab = 'all' | 'cancelled';

export default function BookingsClient() {
  const { user, isLoading: authLoading } = useAuth();
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [activeTab, setActiveTab] = useState<BookingTab>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      setBookings(await listMyBookings());
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not load bookings.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;
    listMyBookings()
      .then((items) => {
        if (active) {
          setBookings(items);
          setError('');
        }
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof ApiError ? cause.message : 'Could not load bookings.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, user]);

  async function handleCancel(id: string) {
    const confirmed = window.confirm('Cancel this booking? Seats will return to the event.');
    if (!confirmed) return;

    setPendingId(id);
    setActionError('');
    setNotice('');
    try {
      await cancelBooking(id);
      await load();
      setNotice('Booking cancelled and seats restored.');
    } catch (cause) {
      setActionError(cause instanceof ApiError ? cause.message : 'Cancellation failed.');
    } finally {
      setPendingId(null);
    }
  }

  const cancelledBookings = bookings.filter((booking) => booking.status === 'cancelled');
  const displayedBookings = activeTab === 'cancelled' ? cancelledBookings : bookings;

  return (
    <main className="page-shell bookings-page">
      <SiteHeader active="bookings" />

      <div className="page-body">
        <section className="page-intro" aria-labelledby="bookings-heading">
          <div>
            <h1 id="bookings-heading">My bookings</h1>
            <p>Confirmed seats and past cancellations.</p>
          </div>
          <Link className="text-action" href="/events">
            Explore events <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>

        {authLoading || (user && isLoading) ? (
          <p className="featured-state" role="status">
            Loading your bookings…
          </p>
        ) : !user ? (
          <div className="empty-panel" role="region" aria-labelledby="bookings-signin">
            <div>
              <h2 id="bookings-signin">Sign in to see your bookings</h2>
              <p>Confirmed passes and cancellations appear here.</p>
            </div>
            <Link className="button-primary" href="/login">
              Sign in <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        ) : error ? (
          <div className="event-message" role="alert">
            <p>Bookings could not be loaded.</p>
            <span>{error}</span>
            <button className="retry-button" type="button" onClick={() => void load()}>
              <RotateCw size={15} aria-hidden="true" /> Try again
            </button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="empty-panel" role="status">
            <div>
              <h2>No bookings yet</h2>
              <p>Reserved seats will appear here.</p>
            </div>
            <Link className="button-primary" href="/events">
              Find an event <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="bookings-workspace">
            <div className="bookings-tabs" role="tablist" aria-label="Booking sections">
              <button
                type="button"
                role="tab"
                id="tab-all-bookings"
                aria-selected={activeTab === 'all'}
                aria-controls="panel-bookings"
                onClick={() => setActiveTab('all')}
              >
                All bookings
                <span className="tab-count">{bookings.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                id="tab-cancelled-bookings"
                aria-selected={activeTab === 'cancelled'}
                aria-controls="panel-bookings"
                onClick={() => setActiveTab('cancelled')}
              >
                Cancelled bookings
                <span className="tab-count">{cancelledBookings.length}</span>
              </button>
            </div>

            {notice && (
              <p className="book-feedback" data-tone="ok" role="status">
                {notice}
              </p>
            )}
            {actionError && (
              <p className="form-error" role="alert">
                {actionError}
              </p>
            )}

            <section
              id="panel-bookings"
              role="tabpanel"
              aria-labelledby={
                activeTab === 'cancelled' ? 'tab-cancelled-bookings' : 'tab-all-bookings'
              }
            >
              {displayedBookings.length === 0 ? (
                <div className="empty-panel" role="status">
                  <div>
                    <h2>No cancelled bookings</h2>
                    <p>Cancelled reservations will appear here.</p>
                  </div>
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => setActiveTab('all')}
                  >
                    View all bookings
                  </button>
                </div>
              ) : (
                <ul className="booking-grid">
                  {displayedBookings.map((booking) => {
                    const when = formatEventWhen(booking.event.startsAt);
                    const canCancel =
                      booking.status === 'confirmed' && !hasEventStarted(booking.event.startsAt);

                    return (
                      <li
                        className={`booking-card${booking.status === 'cancelled' ? ' is-cancelled' : ''}`}
                        key={booking.id}
                      >
                        <div className="booking-card-spine">
                          <span className="spine-weekday">{when.weekday}</span>
                          <strong className="spine-day">{when.day}</strong>
                          <span className="spine-month">{when.month}</span>
                          <span className="spine-time">{when.time}</span>
                        </div>

                        <div className="booking-card-body">
                          <div className="event-result-top">
                            <span className="event-category">{booking.event.category}</span>
                            <span className="status-pill" data-status={booking.status}>
                              {booking.status}
                            </span>
                          </div>
                          <h3>
                            <Link className="event-title-link" href={`/events/${booking.event.id}`}>
                              {booking.event.name}
                            </Link>
                          </h3>
                          <p className="booking-meta">
                            <span>
                              <MapPin size={13} aria-hidden="true" /> {booking.event.venue}
                              {booking.event.city ? ` · ${booking.event.city}` : ''}
                            </span>
                            <span className="booking-code">{booking.event.eventCode}</span>
                          </p>

                          <div className="booking-actions">
                            <div className="booking-totals">
                              <p className="event-seats">
                                {booking.tickets} ticket{booking.tickets === 1 ? '' : 's'}
                              </p>
                              <p className="event-price">{formatPrice(booking.totalPriceMinor)}</p>
                            </div>
                            {canCancel ? (
                              <button
                                className="button-danger"
                                type="button"
                                disabled={pendingId === booking.id}
                                onClick={() => void handleCancel(booking.id)}
                              >
                                {pendingId === booking.id ? (
                                  <>
                                    <LoaderCircle className="animate-spin" size={15} aria-hidden="true" />{' '}
                                    Cancelling…
                                  </>
                                ) : (
                                  'Cancel booking'
                                )}
                              </button>
                            ) : (
                              <span className="field-hint">
                                {booking.status === 'cancelled'
                                  ? 'Cancelled · seats returned'
                                  : 'Cancellation closed after start'}
                              </span>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>

      <SiteFooter />
    </main>
  );
}
