'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  MapPin,
  RotateCw,
} from 'lucide-react';
import { EventApiError, getEvent, type Event } from '@/lib/events';
import { formatEventWhen, formatPrice } from '@/lib/format';
import { useOptionalAuth } from '@/components/auth-provider';
import BookingControls from '@/components/booking-controls';
import MarkdownContent from '@/components/markdown-content';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';

export default function EventDetailClient() {
  const params = useParams<{ id: string }>();
  const eventId = typeof params?.id === 'string' ? params.id : '';
  const auth = useOptionalAuth();

  const [event, setEvent] = useState<Event | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [error, setError] = useState('');

  const waitingAuth = Boolean(auth?.isLoading);
  const signedOut = Boolean(auth && !auth.isLoading && !auth.user);
  const canFetch = Boolean(eventId) && (!auth || Boolean(!auth.isLoading && auth.user));

  const load = useCallback(async () => {
    if (!eventId) return;
    setIsLoading(true);
    setError('');
    setNotFound(false);
    setNeedsSignIn(false);
    try {
      const loaded = await getEvent(eventId);
      setEvent(loaded);
    } catch (cause) {
      if (cause instanceof EventApiError && cause.status === 401) {
        setNeedsSignIn(true);
      } else if (cause instanceof EventApiError && (cause.status === 404 || cause.status === 400)) {
        setNotFound(true);
      } else {
        setError(
          cause instanceof EventApiError ? cause.message : 'Check your connection and try again.',
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    if (!canFetch) return;
    let active = true;
    getEvent(eventId)
      .then((loaded) => {
        if (!active) return;
        setEvent(loaded);
        setError('');
        setNotFound(false);
        setNeedsSignIn(false);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        if (cause instanceof EventApiError && cause.status === 401) {
          setNeedsSignIn(true);
        } else if (cause instanceof EventApiError && (cause.status === 404 || cause.status === 400)) {
          setNotFound(true);
        } else {
          setError(
            cause instanceof EventApiError ? cause.message : 'Check your connection and try again.',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [canFetch, eventId]);

  const effectiveLoading = waitingAuth || (canFetch && isLoading);
  const showSignInGate = signedOut || (!effectiveLoading && needsSignIn);

  const when = event ? formatEventWhen(event.startsAt) : null;
  const soldOut = event ? event.availableSeats === 0 : false;
  const lowSeats = event ? event.availableSeats > 0 && event.availableSeats <= 10 : false;

  return (
    <main className="page-shell event-detail-page">
      <SiteHeader active="explore" />

      <div className="page-body">
        <div className="event-detail-nav">
          <Link className="event-back-link" href="/events">
            <ArrowLeft size={15} aria-hidden="true" /> Explore events
          </Link>
        </div>

        {showSignInGate ? (
          <div className="featured-gate" role="region" aria-labelledby="detail-signin-heading">
            <div className="featured-gate-copy">
              <h1 id="detail-signin-heading">Sign in to view this event.</h1>
              <p>Access the full schedule, venue details, and live seat reservations.</p>
            </div>
            <div className="featured-gate-actions">
              <Link className="button-primary" href="/login">
                Sign in <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link className="button-secondary" href="/register">
                Create pass
              </Link>
            </div>
          </div>
        ) : effectiveLoading ? (
          <p className="featured-state" role="status">
            Loading event details…
          </p>
        ) : notFound ? (
          <div className="empty-panel" role="status">
            <div>
              <h1>Event not found</h1>
              <p>This event may have been removed or the link is no longer valid.</p>
            </div>
            <Link className="button-primary" href="/events">
              Browse events <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        ) : error || !event || !when ? (
          <div className="event-message" role="alert">
            <p>Event details could not be loaded.</p>
            <span>{error || 'Unexpected error.'}</span>
            <button className="retry-button" type="button" onClick={() => void load()}>
              <RotateCw size={15} aria-hidden="true" /> Try again
            </button>
          </div>
        ) : (
          <article className="event-detail-layout">
            <div className="event-detail-main">
              <header className="event-detail-header">
                <div className="event-detail-tags">
                  <span className="event-category-pill">{event.category}</span>
                  <span className="event-code-tag">{event.eventCode}</span>
                </div>

                <h1>{event.name}</h1>

                <dl className="event-detail-meta">
                  <div>
                    <dt>
                      <Calendar size={14} aria-hidden="true" /> Date
                    </dt>
                    <dd>
                      {when.weekday}, {when.day} {when.month}
                    </dd>
                  </div>
                  <div>
                    <dt>
                      <Clock size={14} aria-hidden="true" /> Time
                    </dt>
                    <dd>{when.time}</dd>
                  </div>
                  <div>
                    <dt>
                      <MapPin size={14} aria-hidden="true" /> Venue
                    </dt>
                    <dd>
                      {event.venue}
                      {event.city ? ` · ${event.city}` : ''}
                    </dd>
                  </div>
                </dl>
              </header>

              <section className="event-detail-body" aria-label="Event description">
                <MarkdownContent content={event.description ?? ''} />
              </section>
            </div>

            <aside className="event-detail-aside" aria-label="Reserve seats">
              <div className="event-detail-card">
                <div className="event-detail-card-top">
                  <div>
                    <span className="detail-card-label">Pass price</span>
                    <p className="detail-card-price">
                      {formatPrice(event.ticketPriceMinor)}
                      <span> / ticket</span>
                    </p>
                  </div>
                  <p
                    className={`event-seats${soldOut ? ' sold-out' : lowSeats ? ' low-seats' : ''}`}
                  >
                    <span className="seat-dot" aria-hidden="true" />
                    {soldOut
                      ? 'Sold out'
                      : `${event.availableSeats.toLocaleString('en-IN')} seats left`}
                  </p>
                </div>

                <div className="detail-card-summary">
                  <div>
                    <Calendar size={14} aria-hidden="true" />
                    <span>{when.long}</span>
                  </div>
                  <div>
                    <MapPin size={14} aria-hidden="true" />
                    <span>
                      {event.venue}
                      {event.city ? `, ${event.city}` : ''}
                    </span>
                  </div>
                </div>

                <BookingControls
                  event={event}
                  inputId="detail-tickets"
                  showTicketIcon
                  className="detail-card-booking"
                  onBooked={(next) => setEvent(next)}
                />

                <p className="detail-card-footnote">
                  Instant confirmation. Cancel any time before the event starts.
                </p>
              </div>
            </aside>
          </article>
        )}
      </div>

      <SiteFooter />
    </main>
  );
}
