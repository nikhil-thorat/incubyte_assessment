'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, RotateCw, Ticket } from 'lucide-react';
import { EventApiError, getEvents, type Event, type EventFilters } from '@/lib/events';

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

export default function EventBrowser() {
  const [events, setEvents] = useState<Event[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [isLoading, setIsLoading] = useState(true);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState('');
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    void loadEvents();
  }, []);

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

  return (
    <main className="events-page">
      <header className="event-header">
        <Link className="event-wordmark" href="/" aria-label="Events home">
          <span className="brand-ticket" aria-hidden="true" />
          <span>Events</span>
        </Link>
        <nav aria-label="Main navigation">
          <Link aria-current="page" href="/events">
            Browse
          </Link>
          <Link href="/login">Sign in</Link>
        </nav>
      </header>

      <section className="event-intro" aria-labelledby="events-heading">
        <div className="event-intro-copy">
          <h1 id="events-heading">Upcoming events</h1>
          <p>Search by event, venue, category, date, or ticket price.</p>
        </div>
        <Ticket className="event-intro-mark" strokeWidth={1.2} aria-hidden="true" />
      </section>

      <form className="event-filter-form" onSubmit={handleSearch} noValidate>
        <div className="filter-field filter-name">
          <label htmlFor="filter-name">Event name</label>
          <input
            id="filter-name"
            name="name"
            value={filters.name}
            onChange={(event) => handleFilterChange('name', event.target.value)}
            placeholder="Search by name"
          />
        </div>
        <div className="filter-field filter-venue">
          <label htmlFor="filter-venue">Venue</label>
          <input
            id="filter-venue"
            name="venue"
            value={filters.venue}
            onChange={(event) => handleFilterChange('venue', event.target.value)}
            placeholder="Search venue"
          />
        </div>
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
        <button className="filter-submit" type="submit" disabled={isLoading}>
          {isLoading && hasSearched ? 'Searching…' : 'Apply filters'}
          {!isLoading && <ArrowRight size={16} aria-hidden="true" />}
        </button>
        {formError && (
          <p className="filter-error" role="alert">
            {formError}
          </p>
        )}
      </form>

      <section className="event-results" aria-label="Upcoming events">
        <div className="results-heading">
          <h2>{hasSearched ? 'Matching events' : 'Coming up'}</h2>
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

        {!isLoading && error && (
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
          <ol className="event-list">
            {events.map((item) => {
              const date = formatDate(item.startsAt);
              return (
                <li className="event-row" key={item.id}>
                  <time className="event-date" dateTime={item.startsAt}>
                    <span>{date.weekday}</span>
                    <strong>{date.day}</strong>
                    <span>{date.month}</span>
                  </time>
                  <div className="event-description">
                    <p className="event-category">{item.category}</p>
                    <h3>{item.name}</h3>
                    <p className="event-venue">
                      {item.venue}
                      <span>{date.time}</span>
                    </p>
                  </div>
                  <p className={`event-seats${item.availableSeats === 0 ? ' sold-out' : ''}`}>
                    {item.availableSeats === 0
                      ? 'Sold out'
                      : `${item.availableSeats.toLocaleString('en-IN')} seats left`}
                  </p>
                  <p className="event-price">{formatPrice(item.ticketPriceMinor)}</p>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <footer className="events-footer">
        <Link href="/">Home</Link>
        <span>Prices are shown per ticket.</span>
      </footer>
    </main>
  );
}
