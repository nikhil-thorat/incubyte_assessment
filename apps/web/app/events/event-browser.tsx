'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, LoaderCircle, RotateCw } from 'lucide-react';
import {
  EventApiError,
  TECH_CATEGORIES,
  bookEvent,
  getEvents,
  type Event,
  type EventFilters,
} from '@/lib/events';
import { ApiError } from '@/lib/api';
import { formatEventWhen, formatPrice, hasEventStarted } from '@/lib/format';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';
import { EventRail } from '../featured-events';
import { useOptionalAuth } from '@/components/auth-provider';

interface Filters {
  name: string;
  venue: string;
  category: string;
  startsAfter: string;
  startsBefore: string;
  minPrice: string;
  maxPrice: string;
}

const emptyFilters: Filters = {
  name: '',
  venue: '',
  category: '',
  startsAfter: '',
  startsBefore: '',
  minPrice: '',
  maxPrice: '',
};

function filtersFromSearchParams(
  params: { get: (key: string) => string | null },
  initialName: string,
): Filters {
  return {
    name: params.get('name') ?? initialName,
    venue: params.get('venue') ?? '',
    category: params.get('category') ?? '',
    startsAfter: params.get('from') ?? '',
    startsBefore: params.get('to') ?? '',
    minPrice: params.get('min') ?? '',
    maxPrice: params.get('max') ?? '',
  };
}

function hasAnyFilter(filters: Filters): boolean {
  return Object.values(filters).some((value) => Boolean(value.trim()));
}

function asApiFilters(filters: Filters): EventFilters {
  return {
    name: filters.name,
    venue: filters.venue,
    category: filters.category,
    startsAfter: filters.startsAfter,
    startsBefore: filters.startsBefore,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
  };
}

function EventBookingControls({
  event,
  onBooked,
}: {
  event: Event;
  onBooked: (next: Event) => void;
}) {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const [tickets, setTickets] = useState(1);
  const [isBooking, setIsBooking] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const started = hasEventStarted(event.startsAt);
  const soldOut = event.availableSeats === 0;
  const disabled = !user || started || soldOut || isBooking;

  async function handleBook() {
    setMessage(null);
    setIsBooking(true);
    try {
      const booking = await bookEvent(event.id, tickets);
      onBooked({
        ...event,
        availableSeats: Math.max(0, event.availableSeats - booking.tickets),
      });
      setMessage({
        tone: 'ok',
        text: `Booked ${booking.tickets} ticket${booking.tickets === 1 ? '' : 's'} · ${formatPrice(booking.totalPriceMinor)}.`,
      });
    } catch (cause) {
      setMessage({
        tone: 'error',
        text:
          cause instanceof ApiError
            ? cause.message
            : 'Booking failed. Check your connection and try again.',
      });
    } finally {
      setIsBooking(false);
    }
  }

  let helper = '';
  if (!user) helper = 'Sign in to book tickets.';
  else if (started) helper = 'This event has already started.';
  else if (soldOut) helper = 'Sold out — no seats left.';

  return (
    <div className="event-book-panel">
      <div className="qty-row">
        <label htmlFor={`tickets-${event.id}`}>Tickets</label>
        <input
          id={`tickets-${event.id}`}
          className="qty-input"
          type="number"
          min={1}
          max={Math.max(1, event.availableSeats)}
          value={tickets}
          disabled={disabled && !isBooking}
          onChange={(eventChange) => setTickets(Math.max(1, Number(eventChange.target.value) || 1))}
        />
        <button
          className="book-submit"
          type="button"
          disabled={disabled}
          onClick={() => void handleBook()}
        >
          {isBooking ? (
            <>
              <LoaderCircle className="animate-spin" size={16} aria-hidden="true" /> Booking…
            </>
          ) : (
            'Book seats'
          )}
        </button>
      </div>
      {helper && <p className="field-hint">{helper}</p>}
      {message && (
        <p className="book-feedback" data-tone={message.tone} role="status">
          {message.text}{' '}
          {message.tone === 'ok' && (
            <Link href="/bookings" className="text-action">
              View bookings
            </Link>
          )}
        </p>
      )}
    </div>
  );
}

export default function EventBrowser({ initialName = '' }: { initialName?: string }) {
  const auth = useOptionalAuth();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [filters, setFilters] = useState<Filters>(() =>
    filtersFromSearchParams(searchParams, initialName),
  );
  const initialFiltersRef = useRef<Filters>(filters);

  const [events, setEvents] = useState<Event[]>([]);
  const [featuredEvents, setFeaturedEvents] = useState<Event[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasSearched, setHasSearched] = useState(() => hasAnyFilter(filters));
  const [error, setError] = useState('');
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [formError, setFormError] = useState('');

  const waitingAuth = Boolean(auth?.isLoading);
  const signedOut = Boolean(auth && !auth.isLoading && !auth.user);
  const canFetch = !auth || Boolean(!auth.isLoading && auth.user);

  const categoryOptions = useMemo(() => {
    const merged = new Set<string>([...TECH_CATEGORIES, ...categories]);
    return [...merged].sort((a, b) => a.localeCompare(b));
  }, [categories]);

  useEffect(() => {
    if (!canFetch) return;
    let active = true;
    const bootFilters = initialFiltersRef.current;

    async function initialize() {
      try {
        if (hasAnyFilter(bootFilters)) {
          const [upcoming, matched] = await Promise.all([
            getEvents(),
            getEvents(asApiFilters(bootFilters)),
          ]);
          if (!active) return;
          setFeaturedEvents(upcoming.slice(0, 6));
          setCategories(
            [...new Set(upcoming.map((item) => item.category))].sort((a, b) => a.localeCompare(b)),
          );
          setEvents(matched);
        } else {
          const upcoming = await getEvents();
          if (!active) return;
          setFeaturedEvents(upcoming.slice(0, 6));
          setCategories(
            [...new Set(upcoming.map((item) => item.category))].sort((a, b) => a.localeCompare(b)),
          );
          setEvents(upcoming);
        }
        setError('');
        setNeedsSignIn(false);
      } catch (cause) {
        if (!active) return;
        setNeedsSignIn(cause instanceof EventApiError && cause.status === 401);
        setError(
          cause instanceof EventApiError ? cause.message : 'Check your connection and try again.',
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, [canFetch]);

  async function loadEvents(query: EventFilters = {}) {
    setIsLoading(true);
    setError('');
    setNeedsSignIn(false);

    try {
      const results = await getEvents(query);
      setEvents(results);
      setCategories((current) =>
        current.length > 0
          ? current
          : [...new Set(results.map((event) => event.category))].sort((a, b) => a.localeCompare(b)),
      );
    } catch (cause) {
      setNeedsSignIn(cause instanceof EventApiError && cause.status === 401);
      setError(
        cause instanceof EventApiError ? cause.message : 'Check your connection and try again.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  function syncUrl(next: Filters) {
    const params = new URLSearchParams();
    if (next.name.trim()) params.set('name', next.name.trim());
    if (next.venue.trim()) params.set('venue', next.venue.trim());
    if (next.category.trim()) params.set('category', next.category.trim());
    if (next.startsAfter) params.set('from', next.startsAfter);
    if (next.startsBefore) params.set('to', next.startsBefore);
    if (next.minPrice.trim()) params.set('min', next.minPrice.trim());
    if (next.maxPrice.trim()) params.set('max', next.maxPrice.trim());
    const query = params.toString();
    router.replace(query ? `/events?${query}` : '/events');
  }

  function handleFilterChange(key: keyof Filters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
    setFormError('');
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (filters.startsAfter && filters.startsBefore && filters.startsBefore < filters.startsAfter) {
      setFormError('Choose an end date that is after the start date.');
      return;
    }
    if (filters.startsBefore && new Date(`${filters.startsBefore}T23:59:59.999`) < new Date()) {
      setFormError('Choose an end date that includes an upcoming event.');
      return;
    }

    const minimum = filters.minPrice === '' ? undefined : Number(filters.minPrice);
    const maximum = filters.maxPrice === '' ? undefined : Number(filters.maxPrice);
    if (
      (minimum !== undefined && (!Number.isFinite(minimum) || minimum < 0)) ||
      (maximum !== undefined && (!Number.isFinite(maximum) || maximum < 0))
    ) {
      setFormError('Prices can’t be below zero.');
      return;
    }
    if (minimum !== undefined && maximum !== undefined && minimum > maximum) {
      setFormError('The minimum price must be lower than the maximum.');
      return;
    }

    setHasSearched(hasAnyFilter(filters));
    syncUrl(filters);
    await loadEvents(asApiFilters(filters));
  }

  async function clearFilters() {
    setFilters(emptyFilters);
    setFormError('');
    setHasSearched(false);
    router.replace('/events');
    await loadEvents();
  }

  async function chooseCategory(category: string) {
    const next = { ...filters, category };
    setFilters(next);
    setHasSearched(hasAnyFilter(next));
    syncUrl(next);
    await loadEvents(asApiFilters(next));
  }

  const effectiveLoading = waitingAuth || (canFetch && isLoading);
  const showSignInGate = signedOut || (!effectiveLoading && needsSignIn);
  const eventCount = events.length;

  return (
    <main className="page-shell events-page">
      <SiteHeader active="explore" />

      {showSignInGate ? (
        <section className="featured-section" aria-label="Top conferences">
          <div className="featured-heading">
            <div>
              <h2 className="section-title">Top conferences</h2>
              <p>Sign in to load the live catalog.</p>
            </div>
          </div>
          <div className="featured-gate" role="region" aria-labelledby="featured-signin-heading">
            <div>
              <h3 id="featured-signin-heading">Sign in to explore tech events.</h3>
              <p>Browse conferences, filter the lineup, and book seats.</p>
            </div>
            <Link className="button-primary" href="/login">
              Sign in <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : (
        <EventRail events={featuredEvents} />
      )}

      <section className="page-intro" aria-labelledby="events-heading">
        <div>
          <h1 id="events-heading">Explore the lineup</h1>
          <p>Search offline tech conferences, meetups, workshops, and hackathons.</p>
        </div>
        {auth?.user ? (
          <Link className="text-action" href="/bookings">
            My bookings <ArrowRight size={16} aria-hidden="true" />
          </Link>
        ) : (
          <Link className="text-action" href="/register">
            Get your badge <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}
      </section>

      <form className="event-filter-form" onSubmit={handleSearch} noValidate>
        <div className="filter-primary">
          <div className="filter-field filter-name">
            <label htmlFor="filter-name">Conference or talk</label>
            <input
              id="filter-name"
              name="name"
              value={filters.name}
              onChange={(event) => handleFilterChange('name', event.target.value)}
              placeholder="Search event names"
              aria-label="Search events"
            />
          </div>
          <div className="filter-field filter-venue">
            <label htmlFor="filter-venue">Venue</label>
            <input
              id="filter-venue"
              name="venue"
              value={filters.venue}
              onChange={(event) => handleFilterChange('venue', event.target.value)}
              placeholder="Search venues"
            />
          </div>
          <button className="filter-submit" type="submit" disabled={effectiveLoading}>
            {effectiveLoading && hasSearched ? 'Searching…' : 'Find events'}
            {!effectiveLoading && <ArrowRight size={16} aria-hidden="true" />}
          </button>
        </div>
        <div className="filter-more">
          <div className="filter-field filter-category">
            <label htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              name="category"
              value={filters.category}
              onChange={(event) => handleFilterChange('category', event.target.value)}
            >
              <option value="">Every category</option>
              {categoryOptions.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="filter-start">From</label>
            <input
              id="filter-start"
              name="startsAfter"
              type="date"
              value={filters.startsAfter}
              onChange={(event) => handleFilterChange('startsAfter', event.target.value)}
            />
          </div>
          <div className="filter-field">
            <label htmlFor="filter-end">To</label>
            <input
              id="filter-end"
              name="startsBefore"
              type="date"
              value={filters.startsBefore}
              onChange={(event) => handleFilterChange('startsBefore', event.target.value)}
            />
          </div>
          <div className="filter-field price-filter">
            <label htmlFor="filter-min-price">Price range (₹)</label>
            <div className="price-inputs">
              <input
                id="filter-min-price"
                aria-label="Minimum price"
                inputMode="decimal"
                min="0"
                name="minPrice"
                onChange={(event) => handleFilterChange('minPrice', event.target.value)}
                placeholder="Min"
                step="0.01"
                type="number"
                value={filters.minPrice}
              />
              <span aria-hidden="true">to</span>
              <input
                aria-label="Maximum price"
                inputMode="decimal"
                min="0"
                name="maxPrice"
                onChange={(event) => handleFilterChange('maxPrice', event.target.value)}
                placeholder="Max"
                step="0.01"
                type="number"
                value={filters.maxPrice}
              />
            </div>
          </div>
        </div>
        {formError && (
          <p className="filter-error" role="alert">
            {formError}
          </p>
        )}
      </form>

      {categoryOptions.length > 0 && (
        <nav className="category-nav" aria-label="Browse by category">
          <button type="button" aria-pressed={!filters.category} onClick={() => void chooseCategory('')}>
            All events
          </button>
          {categoryOptions.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={filters.category === category}
              onClick={() => void chooseCategory(category)}
            >
              {category}
            </button>
          ))}
        </nav>
      )}

      <section className="event-results" aria-label="Upcoming events">
        <div className="results-heading">
          <h2>{hasSearched ? 'Matches' : 'Upcoming'}</h2>
          {!effectiveLoading && !showSignInGate && !error && (
            <p aria-live="polite">
              {eventCount} {eventCount === 1 ? 'event' : 'events'}
            </p>
          )}
        </div>

        {effectiveLoading && (
          <p className="featured-state" role="status">
            {hasSearched ? 'Searching events…' : 'Loading upcoming events…'}
          </p>
        )}

        {!effectiveLoading && error && !showSignInGate && (
          <div className="event-message" role="alert">
            <p>Events could not be loaded.</p>
            <span>{error}</span>
            <button
              className="retry-button"
              type="button"
              onClick={() => void loadEvents(asApiFilters(filters))}
            >
              <RotateCw size={15} aria-hidden="true" /> Try again
            </button>
          </div>
        )}

        {!effectiveLoading && !showSignInGate && !error && events.length === 0 && (
          <div className="event-message" role="status">
            <p>{hasSearched ? 'Nothing matched those filters.' : 'No upcoming events yet.'}</p>
            <span>
              {hasSearched
                ? 'Try another date, venue, category, or price range.'
                : 'Check back when organizers publish new conferences.'}
            </span>
            {hasSearched && (
              <button className="retry-button" type="button" onClick={() => void clearFilters()}>
                Clear filters
              </button>
            )}
          </div>
        )}

        {!effectiveLoading && !showSignInGate && !error && events.length > 0 && (
          <ol className="event-grid">
            {events.map((item) => {
              const date = formatEventWhen(item.startsAt);
              return (
                <li className="event-result" key={item.id}>
                  <article>
                    <div className="event-result-top">
                      <p className="event-category">{item.category}</p>
                      <time className="event-date" dateTime={item.startsAt}>
                        <strong>{date.day}</strong>
                        <span>{date.month}</span>
                      </time>
                    </div>
                    <h3>{item.name}</h3>
                    <p className="event-venue">
                      {item.venue}
                      <span>
                        {date.weekday}, {date.time}
                      </span>
                    </p>
                    <div className="event-result-bottom">
                      <p className={`event-seats${item.availableSeats === 0 ? ' sold-out' : ''}`}>
                        {item.availableSeats === 0
                          ? 'Sold out'
                          : `${item.availableSeats.toLocaleString('en-IN')} seats left`}
                      </p>
                      <p className="event-price">
                        {formatPrice(item.ticketPriceMinor)} <span>per ticket</span>
                      </p>
                    </div>
                    <EventBookingControls
                      event={item}
                      onBooked={(next) => {
                        setEvents((current) =>
                          current.map((event) => (event.id === next.id ? next : event)),
                        );
                        setFeaturedEvents((current) =>
                          current.map((event) => (event.id === next.id ? next : event)),
                        );
                      }}
                    />
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <p className="price-note">Prices are shown per ticket in Indian rupees.</p>
      <SiteFooter />
    </main>
  );
}
