'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, LoaderCircle, RotateCw } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { cancelBooking, listMyBookings, type BookingWithEvent } from '@/lib/bookings';
import { formatEventWhen, formatPrice, hasEventStarted } from '@/lib/format';
import { useAuth } from '@/components/auth-provider';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';

export default function BookingsClient() {
  const { user, isLoading: authLoading } = useAuth();
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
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

  return (
    <main className="page-shell">
      <SiteHeader active="bookings" />

      <section className="page-intro" aria-labelledby="bookings-heading">
        <div>
          <h1 id="bookings-heading">My bookings</h1>
          <p>Confirmed and cancelled tickets for tech events you booked.</p>
        </div>
        <Link className="text-action" href="/events">
          Explore lineup <ArrowRight size={16} aria-hidden="true" />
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
            <p>Your confirmed tickets and cancellations appear here after you book.</p>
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
            <p>When you book a conference seat, it will show up here.</p>
          </div>
          <Link className="button-primary" href="/events">
            Find a conference
          </Link>
        </div>
      ) : (
        <>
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
          <ul className="booking-grid">
            {bookings.map((booking) => {
              const when = formatEventWhen(booking.event.startsAt);
              const canCancel =
                booking.status === 'confirmed' && !hasEventStarted(booking.event.startsAt);

              return (
                <li className="booking-card" key={booking.id}>
                  <div className="event-result-top">
                    <p className="event-category">{booking.event.category}</p>
                    <span className="status-pill" data-status={booking.status}>
                      {booking.status}
                    </span>
                  </div>
                  <h3>{booking.event.name}</h3>
                  <p className="booking-meta">
                    <span>{booking.event.venue}</span>
                    <span>{when.long}</span>
                  </p>
                  <div className="booking-actions">
                    <div>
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
                          ? 'Already cancelled'
                          : 'Cancellation closed after start'}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <SiteFooter />
    </main>
  );
}
