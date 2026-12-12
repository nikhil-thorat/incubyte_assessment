'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, RotateCw } from 'lucide-react';
import { EventApiError, getEvents, type Event } from '@/lib/events';
import { formatEventWhen, formatPrice } from '@/lib/format';
import { useOptionalAuth } from '@/components/auth-provider';

const FEATURED_CITIES = ['Bangalore', 'Hyderabad', 'Chennai', 'Pune', 'Mumbai'] as const;

function EventCard({ event }: { event: Event }) {
  const date = formatEventWhen(event.startsAt);

  return (
    <article className="featured-card">
      <div className="featured-card-art">
        <span className="featured-date">
          <strong>{date.day}</strong>
          <span>{date.month}</span>
        </span>
        <span className="featured-category">{event.category}</span>
      </div>
      <div className="featured-card-copy">
        <h3>{event.name}</h3>
        <p>
          {event.venue}
          <span>{date.time}</span>
        </p>
        <div className="featured-card-bottom">
          <span>
            {event.availableSeats === 0
              ? 'Sold out'
              : `${event.availableSeats.toLocaleString('en-IN')} seats left`}
          </span>
          <strong>{formatPrice(event.ticketPriceMinor)}</strong>
        </div>
        <Link href={`/events?name=${encodeURIComponent(event.name)}`} aria-label={`Open ${event.name}`}>
          Open event <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export function EventRail({
  events,
  city,
  onCityChange,
}: {
  events: Event[];
  city?: string;
  onCityChange?: (city: string) => void;
}) {
  const rail = useRef<HTMLDivElement>(null);

  function move(direction: -1 | 1) {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';
    rail.current?.scrollBy({ left: direction * rail.current.clientWidth * 0.78, behavior });
  }

  return (
    <section className={`featured-section${city ? ' city-featured-section' : ''}`} aria-label={city ? `Top events in ${city}` : 'Upcoming conferences'}>
      <div className="featured-heading">
        <div>
          <h2 className="section-title" aria-label={city ? `Top events in ${city}` : undefined}>
            {city ? (
              <>
                <span>Top events in</span>
                <span key={city} className="city-heading-name">{city}</span>
              </>
            ) : 'Coming up'}
          </h2>
          <p>{city ? 'A seat in the room changes the conversation.' : 'Upcoming tech conferences and meetups with seats still open.'}</p>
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
      {onCityChange && (
        <nav className="city-switcher" aria-label="Choose a city" onFocus={() => city && onCityChange?.(city)}>
          {FEATURED_CITIES.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={item === city}
              onClick={() => onCityChange(item)}
            >
              {item}
            </button>
          ))}
        </nav>
      )}
      {events.length ? (
        <div className="featured-rail" ref={rail}>
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : (
        <div className="featured-empty" role="status">
          <p>{city ? `The ${city} board is quiet for now.` : 'No upcoming conferences yet.'}</p>
          <span>{city ? 'Choose another city or check back when organizers post a date.' : 'Check back when organizers publish the next lineup.'}</span>
        </div>
      )}
    </section>
  );
}

export default function FeaturedEvents() {
  const auth = useOptionalAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [city, setCity] = useState<string>(FEATURED_CITIES[0]);
  const [cityLocked, setCityLocked] = useState(false);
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
      setEvents(await getEvents());
    } catch (cause) {
      setNeedsSignIn(cause instanceof EventApiError && cause.status === 401);
      setError(cause instanceof EventApiError ? cause.message : 'Check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!canFetch) return;
    let isActive = true;

    getEvents()
      .then((results) => {
        if (!isActive) return;
        setEvents(results);
        setError('');
        setNeedsSignIn(false);
      })
      .catch((cause: unknown) => {
        if (!isActive) return;
        setNeedsSignIn(cause instanceof EventApiError && cause.status === 401);
        setError(cause instanceof EventApiError ? cause.message : 'Check your connection and try again.');
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [canFetch]);

  useEffect(() => {
    if (cityLocked || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rotate = window.setInterval(() => {
      setCity((current) => {
        const index = FEATURED_CITIES.indexOf(current as (typeof FEATURED_CITIES)[number]);
        return FEATURED_CITIES[(index + 1) % FEATURED_CITIES.length];
      });
    }, 6000);
    return () => window.clearInterval(rotate);
  }, [cityLocked]);

  function chooseCity(nextCity: string) {
    setCityLocked(true);
    setCity(nextCity);
  }

  const cityEvents = events.filter((event) => {
    const venue = event.venue.toLowerCase();
    if (city === 'Bangalore') return venue.includes('bangalore') || venue.includes('bengaluru');
    return venue.includes(city.toLowerCase());
  });

  const effectiveLoading = waitingAuth || (canFetch && isLoading);
  const showSignInGate = signedOut || (!effectiveLoading && needsSignIn);

  if (!effectiveLoading && !showSignInGate && !error) {
    return <EventRail events={cityEvents} city={city} onCityChange={chooseCity} />;
  }

  return (
    <section className="featured-section" aria-label="Upcoming conferences">
      <div className="featured-heading">
        <div>
          <h2 className="section-title">Top events in {city}</h2>
          <p>A seat in the room changes the conversation.</p>
        </div>
      </div>
      <nav className="city-switcher" aria-label="Choose a city" onFocus={() => setCityLocked(true)}>
        {FEATURED_CITIES.map((item) => (
          <button key={item} type="button" aria-pressed={item === city} onClick={() => chooseCity(item)}>
            {item}
          </button>
        ))}
      </nav>
      {effectiveLoading ? (
        <p className="featured-state" role="status">
          Loading upcoming conferences…
        </p>
      ) : (
        <div
          className="featured-gate"
          role={showSignInGate ? 'region' : 'alert'}
          aria-labelledby={showSignInGate ? 'featured-signin-heading' : undefined}
        >
          <div>
            <h3 id={showSignInGate ? 'featured-signin-heading' : undefined}>
              {showSignInGate ? 'Sign in to see the lineup.' : 'Conferences could not be loaded.'}
            </h3>
            <p>
              {showSignInGate
                ? 'Create an account or sign in to browse upcoming tech events.'
                : error}
            </p>
          </div>
          {showSignInGate ? (
            <Link className="button-primary" href="/login">
              Sign in <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <button className="retry-button" type="button" onClick={() => void load()}>
              <RotateCw size={15} aria-hidden="true" /> Try again
            </button>
          )}
        </div>
      )}
    </section>
  );
}
