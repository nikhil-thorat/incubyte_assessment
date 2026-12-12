'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, RotateCw } from 'lucide-react';
import { EventApiError, getEvents, type Event, type EventFilters } from '@/lib/events';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';
import { EventRail } from '../featured-events';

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

function formatPrice(minor: number): string {
  if (minor === 0) return 'Free';

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(minor / 100);
}

function formatDate(date: string) {
  const value = new Date(date);

  return {
    day: new Intl.DateTimeFormat('en-IN', { day: '2-digit' }).format(value),
    month: new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(value),
    weekday: new Intl.DateTimeFormat('en-IN', { weekday: 'long' }).format(value),
    time: new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(value),
  };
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

export default function EventBrowser({ initialName = '' }: { initialName?: string }) {
  const [events, setEvents] = useState<Event[]>([]);
  const [featuredEvents, setFeaturedEvents] = useState<Event[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [filters, setFilters] = useState<Filters>({ ...emptyFilters, name: initialName });
  const [isLoading, setIsLoading] = useState(true);
  const [hasSearched, setHasSearched] = useState(Boolean(initialName));
  const [error, setError] = useState('');
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    async function initialize() {
      setIsLoading(true);
      setError('');
      setNeedsSignIn(false);
      try {
        const upcoming = await getEvents();
        setFeaturedEvents(upcoming.slice(0, 6));
        setCategories([...new Set(upcoming.map((event) => event.category))].sort((a, b) => a.localeCompare(b)));
        setEvents(initialName ? await getEvents({ name: initialName }) : upcoming);
      } catch (cause) {
        setNeedsSignIn(cause instanceof EventApiError && cause.status === 401);
        setError(cause instanceof EventApiError ? cause.message : 'Check your connection and try again.');
      } finally {
        setIsLoading(false);
      }
    }

    void initialize();
  }, [initialName]);

  const eventCount = events.length;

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

    setHasSearched(true);
    await loadEvents(asApiFilters(filters));
  }

  async function clearFilters() {
    setFilters(emptyFilters);
    setFormError('');
    setHasSearched(false);
    await loadEvents();
  }

  async function chooseCategory(category: string) {
    const next = { ...filters, category };
    setFilters(next);
    setHasSearched(Boolean(category));
    await loadEvents(asApiFilters(next));
  }

  return (
    <main className="events-page">
      <SiteHeader active="explore" />

      {needsSignIn ? (
        <section className="featured-section" aria-label="Top events">
          <div className="featured-heading">
            <div><h2>Top events</h2><p>The next few dates to look forward to.</p></div>
          </div>
          <div className="featured-gate" role="region" aria-labelledby="featured-signin-heading">
            <div>
              <h3 id="featured-signin-heading">Sign in to see what’s coming up.</h3>
              <p>Find plans to share and people to meet.</p>
            </div>
            <Link href="/login">Sign in <ArrowRight size={16} /></Link>
          </div>
        </section>
      ) : (
        <EventRail events={featuredEvents} />
      )}

      <section className="event-intro" aria-labelledby="events-heading">
        <div className="event-intro-copy">
          <h1 id="events-heading">Find your people, out there.</h1>
          <p>Start with what you like. We’ll help you find something to share.</p>
        </div>
        <Link className="event-intro-link" href="/register">Join the community <ArrowRight size={16} /></Link>
      </section>

      <form className="event-filter-form" onSubmit={handleSearch} noValidate>
        <div className="filter-primary">
          <div className="filter-field filter-name">
            <label htmlFor="filter-name">What are you looking for?</label>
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
            <label htmlFor="filter-venue">Where?</label>
            <input
              id="filter-venue"
              name="venue"
              value={filters.venue}
              onChange={(event) => handleFilterChange('venue', event.target.value)}
              placeholder="Search venues"
            />
          </div>
          <button className="filter-submit" type="submit" disabled={isLoading}>
            {isLoading && hasSearched ? 'Searching…' : 'Find events'}
            {!isLoading && <ArrowRight size={16} aria-hidden="true" />}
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
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="filter-start">From</label>
            <input id="filter-start" name="startsAfter" type="date" value={filters.startsAfter}
              onChange={(event) => handleFilterChange('startsAfter', event.target.value)} />
          </div>
          <div className="filter-field">
            <label htmlFor="filter-end">To</label>
            <input id="filter-end" name="startsBefore" type="date" value={filters.startsBefore}
              onChange={(event) => handleFilterChange('startsBefore', event.target.value)} />
          </div>
          <div className="filter-field price-filter">
            <label htmlFor="filter-min-price">Price range (₹)</label>
            <div className="price-inputs">
              <input id="filter-min-price" aria-label="Minimum price" inputMode="decimal" min="0"
                name="minPrice" onChange={(event) => handleFilterChange('minPrice', event.target.value)}
                placeholder="Min" step="0.01" type="number" value={filters.minPrice} />
              <span aria-hidden="true">to</span>
              <input aria-label="Maximum price" inputMode="decimal" min="0" name="maxPrice"
                onChange={(event) => handleFilterChange('maxPrice', event.target.value)}
                placeholder="Max" step="0.01" type="number" value={filters.maxPrice} />
            </div>
          </div>
        </div>
        {formError && (
          <p className="filter-error" role="alert">
            {formError}
          </p>
        )}
      </form>

      {categories.length > 0 && (
        <nav className="category-nav" aria-label="Browse by category">
          <button type="button" aria-pressed={!filters.category} onClick={() => void chooseCategory('')}>All events</button>
          {categories.map((category) => (
            <button key={category} type="button" aria-pressed={filters.category === category} onClick={() => void chooseCategory(category)}>
              {category}
            </button>
          ))}
        </nav>
      )}

      <section className="event-results" aria-label="Upcoming events">
        <div className="results-heading">
          <h2>{hasSearched ? 'Events for you' : 'Coming up'}</h2>
          {!isLoading && !error && (
            <p aria-live="polite">
              {eventCount} {eventCount === 1 ? 'event' : 'events'}
            </p>
          )}
        </div>

        {isLoading && (
          <p className="event-status" role="status">
            {hasSearched ? 'Searching events…' : 'Loading upcoming events…'}
          </p>
        )}

        {!isLoading && error && !needsSignIn && (
          <div className="event-message" role="alert">
            <p>{needsSignIn ? 'Sign in to browse events.' : 'Events could not be loaded.'}</p>
            <span>
              {needsSignIn ? 'Sign in or create an account to see the event list.' : error}
            </span>
            {needsSignIn ? (
              <div className="message-actions">
                <Link href="/login">Sign in</Link>
                <Link href="/register">Create an account</Link>
              </div>
            ) : (
              <button
                className="retry-button"
                type="button"
                onClick={() => void loadEvents(asApiFilters(filters))}
              >
                <RotateCw size={15} aria-hidden="true" /> Try again
              </button>
            )}
          </div>
        )}

        {!isLoading && !error && events.length === 0 && (
          <div className="event-message event-empty" role="status">
            <p>
              {hasSearched ? 'Nothing matched those filters.' : 'There are no upcoming events yet.'}
            </p>
            <span>
              {hasSearched
                ? 'Try another date, place, or price range.'
                : 'Check back soon for new events.'}
            </span>
            {hasSearched && (
              <button className="retry-button" type="button" onClick={() => void clearFilters()}>
                Clear filters
              </button>
            )}
          </div>
        )}

        {!isLoading && !error && events.length > 0 && (
          <ol className="event-grid">
            {events.map((item, index) => {
              const date = formatDate(item.startsAt);
              return (
                <li className="event-result" data-tone={index % 4} key={item.id}>
                  <article>
                    <div className="event-result-top">
                      <p className="event-category">{item.category}</p>
                      <time className="event-date" dateTime={item.startsAt}>
                        <strong>{date.day}</strong><span>{date.month}</span>
                      </time>
                    </div>
                    <h3>{item.name}</h3>
                    <p className="event-venue">{item.venue}<span>{date.weekday}, {date.time}</span></p>
                    <div className="event-result-bottom">
                      <p className={`event-seats${item.availableSeats === 0 ? ' sold-out' : ''}`}>
                        {item.availableSeats === 0 ? 'Sold out' : `${item.availableSeats.toLocaleString('en-IN')} seats left`}
                      </p>
                      <p className="event-price">{formatPrice(item.ticketPriceMinor)} <span>per ticket</span></p>
                    </div>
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
