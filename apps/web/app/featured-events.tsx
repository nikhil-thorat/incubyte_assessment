'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Pause,
  Play,
  RotateCw,
} from 'lucide-react';
import {
  EventApiError,
  getEvents,
  getEventsByCity,
  type Event,
} from '@/lib/events';
import { formatEventWhen, formatPrice } from '@/lib/format';
import { useOptionalAuth } from '@/components/auth-provider';

const UPCOMING_MARQUEE_LIMIT = 6;

function EventCard({
  event,
  tabIndex,
  compact = false,
}: {
  event: Event;
  tabIndex?: number;
  compact?: boolean;
}) {
  const date = formatEventWhen(event.startsAt);
  const soldOut = event.availableSeats === 0;

  return (
    <article className={`featured-card${compact ? ' featured-card-compact' : ''}`}>
      <div className="featured-card-art">
        <span className="featured-date">
          <strong>{date.day}</strong>
          <span>{date.month}</span>
        </span>
        <span className="featured-category">{event.category}</span>
      </div>
      <div className="featured-card-copy">
        <h3>{event.name}</h3>
        <p className="featured-card-meta">
          <span className="featured-card-venue">{event.venue}</span>
          <span className="featured-card-time">
            {event.city ? `${event.city} · ` : ''}
            {date.weekday}, {date.time}
          </span>
        </p>
        <div className="featured-card-bottom">
          <span className={soldOut ? 'featured-seats-sold-out' : 'featured-seats'}>
            {soldOut
              ? 'Sold out'
              : `${event.availableSeats.toLocaleString('en-IN')} seats left`}
          </span>
          <strong>{formatPrice(event.ticketPriceMinor)}</strong>
        </div>
        <Link
          href={`/events?name=${encodeURIComponent(event.name)}`}
          aria-label={`Open ${event.name}`}
          tabIndex={tabIndex}
        >
          {soldOut ? 'View details' : 'Reserve seat'}{' '}
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export function EventRail({ events }: { events: Event[] }) {
  const rail = useRef<HTMLDivElement>(null);

  function move(direction: -1 | 1) {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';
    rail.current?.scrollBy({ left: direction * rail.current.clientWidth * 0.78, behavior });
  }

  return (
    <section className="featured-section" aria-label="Upcoming conferences">
      <div className="featured-heading">
        <div>
          <h2 className="section-title">Coming up</h2>
          <p>Upcoming tech conferences, workshops, and meetups with seats open now.</p>
        </div>
        {events.length > 1 && (
          <div className="rail-controls" aria-label="Scroll events">
            <button type="button" aria-label="Previous events" onClick={() => move(-1)}>
              <ArrowLeft size={18} />
            </button>
            <button type="button" aria-label="Next events" onClick={() => move(1)}>
              <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
      {events.length ? (
        <div className="featured-rail" ref={rail}>
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : (
        <div className="featured-empty" role="status">
          <p>No upcoming conferences yet.</p>
          <span>Check back when organizers publish the next lineup.</span>
        </div>
      )}
    </section>
  );
}

function UpcomingMarquee({ events }: { events: Event[] }) {
  const [paused, setPaused] = useState(false);
  const limited = events.slice(0, UPCOMING_MARQUEE_LIMIT);
  const shouldAnimate = limited.length > 1;

  return (
    <section className="upcoming-section" aria-label="Upcoming events">
      <div className="featured-heading">
        <div>
          <h2 className="section-title">Upcoming events</h2>
          <p>
            Next {limited.length === 1 ? 'session' : `${limited.length} sessions`} on the
            calendar across India. Hover any card to pause.
          </p>
        </div>
        <div className="upcoming-controls">
          {shouldAnimate && (
            <button
              type="button"
              className="marquee-toggle"
              aria-pressed={paused}
              aria-label={paused ? 'Resume auto-scrolling events' : 'Pause auto-scrolling events'}
              onClick={() => setPaused((current) => !current)}
            >
              {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
              {paused ? 'Resume' : 'Pause'}
            </button>
          )}
          <Link className="section-inline-link" href="/events">
            Full lineup <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {limited.length === 0 ? (
        <div className="featured-empty" role="status">
          <p>No upcoming events on the schedule yet.</p>
          <span>Check back soon as organizers post new tech sessions.</span>
        </div>
      ) : shouldAnimate ? (
        <div
          className={`upcoming-marquee${paused ? ' is-paused' : ''}`}
          data-count={limited.length}
        >
          <div className="upcoming-marquee-track">
            <div className="upcoming-marquee-group">
              {limited.map((event) => (
                <EventCard key={event.id} event={event} compact />
              ))}
            </div>
            <div className="upcoming-marquee-group" aria-hidden="true">
              {limited.map((event) => (
                <EventCard key={`dup-${event.id}`} event={event} tabIndex={-1} compact />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="city-events-grid">
          {limited.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function FeaturedEvents() {
  const auth = useOptionalAuth();
  const userCity = auth?.user?.city?.trim() || '';

  const [cityEvents, setCityEvents] = useState<Event[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [error, setError] = useState('');

  const waitingAuth = Boolean(auth?.isLoading);
  const signedOut = Boolean(auth && !auth.isLoading && !auth.user);
  const canFetch = !auth || Boolean(!auth.isLoading && auth.user);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setNeedsSignIn(false);
    try {
      if (userCity) {
        const [localEvents, allUpcoming] = await Promise.all([
          getEventsByCity(userCity),
          getEvents(),
        ]);
        setCityEvents(localEvents);
        setUpcomingEvents(allUpcoming.slice(0, UPCOMING_MARQUEE_LIMIT));
      } else {
        const allUpcoming = await getEvents();
        setCityEvents(allUpcoming.slice(0, 3));
        setUpcomingEvents(allUpcoming.slice(0, UPCOMING_MARQUEE_LIMIT));
      }
    } catch (cause) {
      setNeedsSignIn(cause instanceof EventApiError && cause.status === 401);
      setError(
        cause instanceof EventApiError ? cause.message : 'Check your connection and try again.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [userCity]);

  useEffect(() => {
    if (!canFetch) return;
    let isActive = true;

    const task = userCity
      ? Promise.all([getEventsByCity(userCity), getEvents()]).then(
          ([localEvents, allUpcoming]) => ({
            local: localEvents,
            upcoming: allUpcoming.slice(0, UPCOMING_MARQUEE_LIMIT),
          }),
        )
      : getEvents().then((allUpcoming) => ({
          local: allUpcoming.slice(0, 3),
          upcoming: allUpcoming.slice(0, UPCOMING_MARQUEE_LIMIT),
        }));

    task
      .then(({ local, upcoming }) => {
        if (!isActive) return;
        setCityEvents(local);
        setUpcomingEvents(upcoming);
        setError('');
        setNeedsSignIn(false);
      })
      .catch((cause: unknown) => {
        if (!isActive) return;
        setNeedsSignIn(cause instanceof EventApiError && cause.status === 401);
        setError(
          cause instanceof EventApiError ? cause.message : 'Check your connection and try again.',
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [canFetch, userCity]);

  const effectiveLoading = waitingAuth || (canFetch && isLoading);
  const showSignInGate = signedOut || (!effectiveLoading && needsSignIn);

  if (!effectiveLoading && !showSignInGate && !error) {
    const cityLabel = userCity || 'your city';

    return (
      <div className="landing-events-stack">
        <section className="featured-section city-featured-section" aria-label={`Top events in ${cityLabel}`}>
          <div className="featured-heading">
            <div>
              <h2 className="section-title">
                Top events in <span className="city-heading-name">{cityLabel}</span>
              </h2>
              <p>
                {userCity
                  ? `Recommended in-person tech sessions in ${userCity} based on your pass.`
                  : 'In-person conferences, workshops, and meetups open for booking right now.'}
              </p>
            </div>
            <Link
              className="section-inline-link"
              href={userCity ? `/events?city=${encodeURIComponent(userCity)}` : '/events'}
            >
              {userCity ? `All in ${userCity}` : 'Browse lineup'}{' '}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {cityEvents.length > 0 ? (
            <div className="city-events-grid">
              {cityEvents.slice(0, 6).map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <div className="featured-empty" role="status">
              <div className="featured-empty-copy">
                <p>No upcoming events listed in {cityLabel} yet.</p>
                <span>
                  Explore live conferences and workshops across other cities while organizers
                  publish new dates in {cityLabel}.
                </span>
              </div>
              <Link className="button-secondary" href="/events">
                Explore all cities <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        <UpcomingMarquee events={upcomingEvents} />
      </div>
    );
  }

  return (
    <div className="landing-events-stack">
      <section className="featured-section city-featured-section" aria-label="Top events in your city">
        <div className="featured-heading">
          <div>
            <h2 className="section-title">
              Top events in <span className="city-heading-name">your city</span>
            </h2>
            <p>
              Sign in with your city on your pass to see upcoming conferences, workshops, and
              meetups happening near you.
            </p>
          </div>
          <Link className="section-inline-link" href="/events">
            Explore lineup <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {effectiveLoading ? (
          <div className="city-events-skeleton" role="status" aria-live="polite">
            <span className="sr-only">Loading upcoming events…</span>
            <div className="skeleton-card" aria-hidden="true" />
            <div className="skeleton-card" aria-hidden="true" />
            <div className="skeleton-card" aria-hidden="true" />
          </div>
        ) : (
          <div
            className="featured-gate"
            role={showSignInGate ? 'region' : 'alert'}
            aria-labelledby={showSignInGate ? 'featured-signin-heading' : undefined}
          >
            <div className="featured-gate-copy">
              <h3 id={showSignInGate ? 'featured-signin-heading' : undefined}>
                {showSignInGate ? 'Sign in to see the lineup.' : 'Events could not be loaded.'}
              </h3>
              <p>
                {showSignInGate
                  ? 'Add your city when you create your pass and we will surface rooms happening near you, plus the live upcoming calendar.'
                  : error}
              </p>
              {showSignInGate && (
                <span className="gate-city-meta">
                  <MapPin size={14} aria-hidden="true" /> Matched to your city · Live seat counts in INR
                </span>
              )}
            </div>
            <div className="featured-gate-actions">
              {showSignInGate ? (
                <>
                  <Link className="button-primary" href="/login">
                    Sign in <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link className="button-secondary" href="/register">
                    Create pass <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                </>
              ) : (
                <button className="retry-button" type="button" onClick={() => void load()}>
                  <RotateCw size={15} aria-hidden="true" /> Try again
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {!effectiveLoading && showSignInGate && (
        <section className="upcoming-section upcoming-signed-out" aria-label="Upcoming events">
          <div className="featured-heading">
            <div>
              <h2 className="section-title">Upcoming events</h2>
              <p>Live multi-city schedule across Conferences, Workshops, Meetups, and Hackathons.</p>
            </div>
            <Link className="section-inline-link" href="/login">
              Unlock schedule <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <div className="upcoming-tracks-strip">
            <div className="track-item">
              <strong>Conferences</strong>
              <span>Full-day engineering tracks, keynotes, and hallway conversations.</span>
            </div>
            <div className="track-item">
              <strong>Workshops</strong>
              <span>Small-room hands-on labs with real seat caps and live availability.</span>
            </div>
            <div className="track-item">
              <strong>Meetups</strong>
              <span>Evening talks and lightning demos with builders in your own city.</span>
            </div>
            <div className="track-item">
              <strong>Hackathons</strong>
              <span>Weekend build sprints — reserve your spot before registration closes.</span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
