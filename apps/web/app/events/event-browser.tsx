'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  Cpu,
  LoaderCircle,
  MapPin,
  MessageSquare,
  Presentation,
  RotateCw,
  Search,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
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
import { useOptionalAuth } from '@/components/auth-provider';

const PRICE_MIN = 0;
const PRICE_MAX = 5000;
const PRICE_STEP = 100;
const QUICK_TICKET_OPTIONS = [1, 2, 4] as const;

interface Filters {
  name: string;
  city: string;
  category: string;
  minPrice: number;
  maxPrice: number;
}

const emptyFilters: Filters = {
  name: '',
  city: '',
  category: '',
  minPrice: PRICE_MIN,
  maxPrice: PRICE_MAX,
};

function clampPrice(raw: string | null, fallback: number): number {
  if (!raw?.trim()) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(PRICE_MAX, Math.max(PRICE_MIN, Math.round(parsed / PRICE_STEP) * PRICE_STEP));
}

function filtersFromSearchParams(
  params: { get: (key: string) => string | null },
  initialName: string,
): Filters {
  const minPrice = clampPrice(params.get('min'), PRICE_MIN);
  const maxPrice = Math.max(minPrice, clampPrice(params.get('max'), PRICE_MAX));
  return {
    name: params.get('name') ?? initialName,
    city: params.get('city') ?? '',
    category: params.get('category') ?? '',
    minPrice,
    maxPrice,
  };
}

function hasAnyFilter(filters: Filters): boolean {
  return Boolean(
    filters.name.trim() ||
      filters.city.trim() ||
      filters.category.trim() ||
      filters.minPrice > PRICE_MIN ||
      filters.maxPrice < PRICE_MAX,
  );
}

function asApiFilters(filters: Filters): EventFilters {
  const next: EventFilters = {};
  if (filters.name.trim()) next.name = filters.name.trim();
  if (filters.city.trim()) next.city = filters.city.trim();
  if (filters.category.trim()) next.category = filters.category.trim();
  if (filters.minPrice > PRICE_MIN) next.minPrice = String(filters.minPrice);
  if (filters.maxPrice < PRICE_MAX) next.maxPrice = String(filters.maxPrice);
  return next;
}

function categoryKey(category: string): string {
  const normalized = category.trim().toLowerCase();
  if (normalized.includes('conference')) return 'conference';
  if (normalized.includes('workshop')) return 'workshop';
  if (normalized.includes('meetup')) return 'meetup';
  if (normalized.includes('hackathon')) return 'hackathon';
  if (normalized.includes('lightning')) return 'lightning';
  if (normalized.includes('panel')) return 'panel';
  return 'default';
}

function CategoryIcon({ category }: { category: string }) {
  const key = categoryKey(category);
  if (key === 'conference') return <Presentation size={13} aria-hidden="true" />;
  if (key === 'workshop') return <Wrench size={13} aria-hidden="true" />;
  if (key === 'meetup') return <Users size={13} aria-hidden="true" />;
  if (key === 'hackathon') return <Cpu size={13} aria-hidden="true" />;
  if (key === 'lightning') return <Zap size={13} aria-hidden="true" />;
  if (key === 'panel') return <MessageSquare size={13} aria-hidden="true" />;
  return <Calendar size={13} aria-hidden="true" />;
}

function formatSliderLabel(min: number, max: number): string {
  const minText = min === 0 ? 'Free' : `₹${min.toLocaleString('en-IN')}`;
  const maxText = max >= PRICE_MAX ? `₹${PRICE_MAX.toLocaleString('en-IN')}+` : `₹${max.toLocaleString('en-IN')}`;
  if (min === 0 && max >= PRICE_MAX) return 'Any price';
  if (min === 0 && max === 0) return 'Free only';
  return `${minText} – ${maxText}`;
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
  const maxSelectable = Math.max(1, event.availableSeats);
  const effectiveTickets = Math.min(tickets, maxSelectable);
  const totalMinor = event.ticketPriceMinor * effectiveTickets;

  async function handleBook() {
    setMessage(null);
    setIsBooking(true);
    try {
      const booking = await bookEvent(event.id, effectiveTickets);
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
      <div className="ticket-picker">
        <div className="ticket-quick-group" role="group" aria-label={`Quick ticket count for ${event.name}`}>
          {QUICK_TICKET_OPTIONS.map((preset) => {
            const presetDisabled = disabled || event.availableSeats < preset;
            return (
              <button
                key={preset}
                type="button"
                className="ticket-preset"
                aria-pressed={effectiveTickets === preset && !soldOut}
                disabled={presetDisabled}
                onClick={() => setTickets(preset)}
              >
                {preset}
              </button>
            );
          })}
        </div>
        <div className="ticket-exact">
          <label htmlFor={`tickets-${event.id}`}>Tickets</label>
          <input
            id={`tickets-${event.id}`}
            className="qty-input"
            type="number"
            min={1}
            max={maxSelectable}
            value={effectiveTickets}
            disabled={disabled && !isBooking}
            onChange={(eventChange) => {
              const raw = Number(eventChange.target.value);
              setTickets(Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1);
            }}
          />
        </div>
      </div>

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
        ) : soldOut ? (
          'Sold out'
        ) : (
          <>
            Book seats · {formatPrice(totalMinor)}
          </>
        )}
      </button>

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
  const [categories, setCategories] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasSearched, setHasSearched] = useState(() => hasAnyFilter(filters));
  const [error, setError] = useState('');
  const [needsSignIn, setNeedsSignIn] = useState(false);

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
          setCategories(
            [...new Set(upcoming.map((item) => item.category))].sort((a, b) => a.localeCompare(b)),
          );
          setEvents(matched);
        } else {
          const upcoming = await getEvents();
          if (!active) return;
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
    if (next.city.trim()) params.set('city', next.city.trim());
    if (next.category.trim()) params.set('category', next.category.trim());
    if (next.minPrice > PRICE_MIN) params.set('min', String(next.minPrice));
    if (next.maxPrice < PRICE_MAX) params.set('max', String(next.maxPrice));
    const query = params.toString();
    router.replace(query ? `/events?${query}` : '/events');
  }

  function handleTextChange(key: 'name' | 'city' | 'category', value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function handleMinPriceChange(raw: number) {
    setFilters((current) => ({
      ...current,
      minPrice: Math.min(raw, current.maxPrice),
    }));
  }

  function handleMaxPriceChange(raw: number) {
    setFilters((current) => ({
      ...current,
      maxPrice: Math.max(raw, current.minPrice),
    }));
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHasSearched(hasAnyFilter(filters));
    syncUrl(filters);
    await loadEvents(asApiFilters(filters));
  }

  async function clearFilters() {
    setFilters(emptyFilters);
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
  const filtersActive = hasAnyFilter(filters);

  const minPercent = ((filters.minPrice - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100;
  const maxPercent = ((filters.maxPrice - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100;

  return (
    <main className="page-shell events-page">
      <SiteHeader active="explore" />

      <div className="page-body">
        <section className="page-intro" aria-labelledby="events-heading">
          <div>
            <h1 id="events-heading">Explore the lineup</h1>
            <p>Discover offline tech conferences, workshops, meetups, and hackathons across India.</p>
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

        {showSignInGate ? (
          <div className="featured-gate" role="region" aria-labelledby="featured-signin-heading">
            <div className="featured-gate-copy">
              <h3 id="featured-signin-heading">Sign in to explore tech events.</h3>
              <p>Browse conferences, filter by city or budget, and lock your seats in real time.</p>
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
        ) : (
          <>
            <form className="event-filter-form" onSubmit={handleSearch} noValidate>
              <div className="filter-bar">
                <div className="filter-field filter-name">
                  <label htmlFor="filter-name">Search events</label>
                  <div className="filter-input-icon">
                    <Search size={15} aria-hidden="true" />
                    <input
                      id="filter-name"
                      name="name"
                      value={filters.name}
                      onChange={(event) => handleTextChange('name', event.target.value)}
                      placeholder="Conference, workshop, or topic"
                      aria-label="Search events"
                    />
                  </div>
                </div>

                <div className="filter-field filter-city">
                  <label htmlFor="filter-city">City</label>
                  <div className="filter-input-icon">
                    <MapPin size={15} aria-hidden="true" />
                    <input
                      id="filter-city"
                      name="city"
                      value={filters.city}
                      onChange={(event) => handleTextChange('city', event.target.value)}
                      placeholder="All cities"
                    />
                  </div>
                </div>

                <div className="filter-field filter-price-slider">
                  <div className="price-slider-header">
                    <label htmlFor="filter-min-price">Price range</label>
                    <span className="price-slider-readout" aria-live="polite">
                      {formatSliderLabel(filters.minPrice, filters.maxPrice)}
                    </span>
                  </div>
                  <div className="dual-range">
                    <div className="dual-range-track" aria-hidden="true">
                      <span
                        className="dual-range-fill"
                        style={{ left: `${minPercent}%`, width: `${Math.max(0, maxPercent - minPercent)}%` }}
                      />
                    </div>
                    <input
                      id="filter-min-price"
                      type="range"
                      min={PRICE_MIN}
                      max={PRICE_MAX}
                      step={PRICE_STEP}
                      value={filters.minPrice}
                      aria-label="Minimum price"
                      onChange={(event) => handleMinPriceChange(Number(event.target.value))}
                    />
                    <input
                      id="filter-max-price"
                      type="range"
                      min={PRICE_MIN}
                      max={PRICE_MAX}
                      step={PRICE_STEP}
                      value={filters.maxPrice}
                      aria-label="Maximum price"
                      onChange={(event) => handleMaxPriceChange(Number(event.target.value))}
                    />
                  </div>
                </div>

                <div className="filter-actions">
                  <button className="filter-submit" type="submit" disabled={effectiveLoading}>
                    {effectiveLoading && hasSearched ? 'Searching…' : 'Apply'}
                    {!effectiveLoading && <ArrowRight size={15} aria-hidden="true" />}
                  </button>
                  {filtersActive && (
                    <button
                      type="button"
                      className="filter-reset"
                      onClick={() => void clearFilters()}
                      aria-label="Clear filters"
                    >
                      <X size={15} aria-hidden="true" /> Reset
                    </button>
                  )}
                </div>
              </div>
            </form>

            {categoryOptions.length > 0 && (
              <nav className="category-nav" aria-label="Browse by category">
                <button
                  type="button"
                  aria-pressed={!filters.category}
                  onClick={() => void chooseCategory('')}
                >
                  All formats
                </button>
                {categoryOptions.map((category) => (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={filters.category === category}
                    onClick={() => void chooseCategory(category)}
                  >
                    <CategoryIcon category={category} />
                    {category}
                  </button>
                ))}
              </nav>
            )}

            <section className="event-results" aria-label="Upcoming events">
              <div className="results-heading">
                <h2>{hasSearched ? 'Matching events' : 'Upcoming events'}</h2>
                {!effectiveLoading && !error && (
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

              {!effectiveLoading && error && (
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

              {!effectiveLoading && !error && events.length === 0 && (
                <div className="event-message" role="status">
                  <p>{hasSearched ? 'Nothing matched those filters.' : 'No upcoming events yet.'}</p>
                  <span>
                    {hasSearched
                      ? 'Try widening your price range, switching city, or clearing the search.'
                      : 'Check back when organizers publish new conferences.'}
                  </span>
                  {hasSearched && (
                    <button className="retry-button" type="button" onClick={() => void clearFilters()}>
                      Clear filters
                    </button>
                  )}
                </div>
              )}

              {!effectiveLoading && !error && events.length > 0 && (
                <ol className="event-grid">
                  {events.map((item) => {
                    const date = formatEventWhen(item.startsAt);
                    const catTheme = categoryKey(item.category);
                    const soldOut = item.availableSeats === 0;
                    const lowSeats = item.availableSeats > 0 && item.availableSeats <= 10;

                    return (
                      <li className="event-result" data-theme={catTheme} key={item.id}>
                        <article className="event-pass-row">
                          <time className="event-date-spine" dateTime={item.startsAt}>
                            <span className="spine-weekday">{date.weekday}</span>
                            <strong className="spine-day">{date.day}</strong>
                            <span className="spine-month">{date.month}</span>
                            <span className="spine-time">{date.time}</span>
                          </time>

                          <div className="event-pass-details">
                            <div className="event-pass-meta">
                              <span className="event-category-pill">
                                <CategoryIcon category={item.category} />
                                {item.category}
                              </span>
                              <span className="event-code-tag">{item.eventCode}</span>
                            </div>

                            <h3>{item.name}</h3>

                            <p className="event-venue">
                              <MapPin size={14} aria-hidden="true" />
                              <span>{item.venue}</span>
                              {item.city ? <span className="event-city-pill">{item.city}</span> : null}
                            </p>

                            <div className="event-result-bottom">
                              <p
                                className={`event-seats${soldOut ? ' sold-out' : lowSeats ? ' low-seats' : ''}`}
                              >
                                <span className="seat-dot" aria-hidden="true" />
                                {soldOut
                                  ? 'Sold out'
                                  : `${item.availableSeats.toLocaleString('en-IN')} seats left`}
                              </p>
                              <p className="event-price">
                                {formatPrice(item.ticketPriceMinor)} <span>/ ticket</span>
                              </p>
                            </div>
                          </div>

                          <EventBookingControls
                            event={item}
                            onBooked={(next) => {
                              setEvents((current) =>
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

            <p className="price-note">Prices are shown per ticket in Indian rupees (INR).</p>
          </>
        )}
      </div>

      <SiteFooter />
    </main>
  );
}
