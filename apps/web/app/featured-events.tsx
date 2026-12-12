'use client';

import { useCallback, useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, RotateCw } from 'lucide-react';
import { EventApiError, getEvents, type Event } from '@/lib/events';

function formatPrice(minor: number): string {
  if (minor === 0) return 'Free';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(minor / 100);
}

function EventCard({ event, index }: { event: Event; index: number }) {
  const date = new Date(event.startsAt);
  const day = new Intl.DateTimeFormat('en-IN', { day: '2-digit' }).format(date);
  const month = new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(date);
  const time = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(date);

  return (
    <article className="featured-card" data-tone={index % 4}>
      <div className="featured-card-art">
        <span className="featured-date"><strong>{day}</strong><span>{month}</span></span>
        <span className="featured-category">{event.category}</span>
      </div>
      <div className="featured-card-copy">
        <h3>{event.name}</h3>
        <p>{event.venue}<span>{time}</span></p>
        <div className="featured-card-bottom">
          <span>{event.availableSeats === 0 ? 'Sold out' : `${event.availableSeats} seats left`}</span>
          <strong>{formatPrice(event.ticketPriceMinor)}</strong>
        </div>
        <Link href={`/events?name=${encodeURIComponent(event.name)}`} aria-label={`Explore ${event.name}`}>
          Explore event <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export function EventRail({ events }: { events: Event[] }) {
  const rail = useRef<HTMLDivElement>(null);

  function move(direction: -1 | 1) {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    rail.current?.scrollBy({ left: direction * rail.current.clientWidth * 0.78, behavior });
  }

  return (
    <section className="featured-section" aria-label="Top events">
      <div className="featured-heading">
        <div>
          <h2>Top events</h2>
          <p>The next few dates to look forward to.</p>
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
          {events.map((event, index) => (
            <EventCard key={event.id} event={event} index={index} />
          ))}
        </div>
      ) : (
        <div className="featured-empty" role="status">
          <p>No events to show just yet.</p>
          <span>Check back when the next plans are added.</span>
        </div>
      )}
    </section>
  );
}

export default function FeaturedEvents() {
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setNeedsSignIn(false);
    try {
      setEvents((await getEvents()).slice(0, 8));
    } catch (cause) {
      setNeedsSignIn(cause instanceof EventApiError && cause.status === 401);
      setError(cause instanceof EventApiError ? cause.message : 'Check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    getEvents()
      .then((results) => {
        if (isActive) setEvents(results.slice(0, 8));
      })
      .catch((cause: unknown) => {
        if (!isActive) return;
        setNeedsSignIn(cause instanceof EventApiError && cause.status === 401);
        setError(cause instanceof EventApiError ? cause.message : 'Check your connection and try again.');
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => { isActive = false; };
  }, []);

  if (!isLoading && !error) return <EventRail events={events} />;

  return (
    <section className="featured-section" aria-label="Top events">
      <div className="featured-heading">
        <div>
          <h2>Top events</h2>
          <p>The next few dates to look forward to.</p>
        </div>
      </div>
      {isLoading ? (
        <p className="featured-state" role="status">
          Loading upcoming events…
        </p>
      ) : error ? (
        <div className="featured-gate" role={needsSignIn ? 'region' : 'alert'} aria-labelledby={needsSignIn ? 'featured-signin-heading' : undefined}>
          <div>
            <h3 id={needsSignIn ? 'featured-signin-heading' : undefined}>
              {needsSignIn ? 'Sign in to see what’s coming up.' : 'We couldn’t load the events.'}
            </h3>
            <p>{needsSignIn ? 'Find plans to share and people to meet.' : error}</p></div>
          {needsSignIn ? (
            <Link href="/login">Sign in <ArrowRight size={16} /></Link>
          ) : (
            <button type="button" onClick={() => void load()}><RotateCw size={15} /> Try again</button>
          )}
        </div>
      ) : null}
    </section>
  );
}
