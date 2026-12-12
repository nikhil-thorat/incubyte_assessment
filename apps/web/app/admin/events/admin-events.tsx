'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { LoaderCircle, Plus, RotateCw, Search } from 'lucide-react';
import { ApiError } from '@/lib/api';
import {
  addSeats,
  createEvent,
  deleteEvent,
  getAllEvents,
  TECH_CATEGORIES,
  updateEvent,
  type Event,
} from '@/lib/events';
import { formatEventWhen, formatPrice, hasEventStarted } from '@/lib/format';
import MarkdownEditor from '@/components/markdown-editor';

interface EventFormValues {
  name: string;
  venue: string;
  city: string;
  category: string;
  description: string;
  startsAt: string;
  price: string;
  seats: string;
}

const blankForm: EventFormValues = {
  name: '',
  venue: '',
  city: '',
  category: 'Conference',
  description: '',
  startsAt: '',
  price: '0',
  seats: '1',
};

function localDateTime(value: string) {
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export default function AdminEvents({ startInCreateMode = false }: { startInCreateMode?: boolean }) {
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [schedule, setSchedule] = useState<'all' | 'upcoming' | 'past'>('all');
  const [editing, setEditing] = useState<Event | null>(null);
  const [showForm, setShowForm] = useState(startInCreateMode);
  const [form, setForm] = useState<EventFormValues>(blankForm);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [noticeTone, setNoticeTone] = useState<'success' | 'error'>('success');
  const [seatTarget, setSeatTarget] = useState<Event | null>(null);
  const [seatCount, setSeatCount] = useState('');
  const [seatError, setSeatError] = useState('');
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;
    getAllEvents()
      .then((items) => {
        if (isActive) setEvents(items);
      })
      .catch((cause: unknown) => {
        if (isActive) setLoadError(cause instanceof ApiError ? cause.message : 'Could not load event inventory.');
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });
    return () => {
      isActive = false;
    };
  }, []);

  const categories = useMemo(
    () => [...new Set([...TECH_CATEGORIES, ...events.map((event) => event.category)])].sort(),
    [events],
  );
  const visibleEvents = events.filter((event) => {
    const search = query.trim().toLowerCase();
    const matchesSearch = !search || `${event.name} ${event.venue} ${event.city} ${event.eventCode}`.toLowerCase().includes(search);
    const past = hasEventStarted(event.startsAt);
    const matchesSchedule =
      schedule === 'all' || (schedule === 'upcoming' ? !past : past);
    return matchesSearch && (!category || event.category === category) && matchesSchedule;
  });

  function beginCreate() {
    setEditing(null);
    setForm(blankForm);
    setFormError('');
    setNotice('');
    setShowForm(true);
  }

  function beginEdit(event: Event) {
    setEditing(event);
    setForm({
      name: event.name,
      venue: event.venue,
      city: event.city,
      category: event.category,
      description: event.description ?? '',
      startsAt: localDateTime(event.startsAt),
      price: (event.ticketPriceMinor / 100).toFixed(2),
      seats: '1',
    });
    setFormError('');
    setNotice('');
    setShowForm(true);
  }

  async function saveEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    setNotice('');
    const name = form.name.trim();
    const venue = form.venue.trim();
    const city = form.city.trim();
    const parsedDate = form.startsAt ? new Date(form.startsAt) : null;
    const price = Number(form.price);
    const seats = Number(form.seats);
    if (!name || !venue || !city) {
      setFormError('Enter an event name, venue, and city.');
      return;
    }
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
      setFormError('Enter a valid event date and time.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Enter a ticket price of zero or more.');
      return;
    }
    if (!editing && (!Number.isInteger(seats) || seats < 0)) {
      setFormError('Enter zero or more available seats.');
      return;
    }

    setIsSaving(true);
    try {
      const trimmedDescription = form.description.trim();
      const input = {
        name,
        venue,
        city,
        category: form.category,
        ...(editing || trimmedDescription ? { description: trimmedDescription } : {}),
        startsAt: parsedDate.toISOString(),
        ticketPriceMinor: Math.round(price * 100),
      };
      const saved = editing
        ? await updateEvent(editing.id, input)
        : await createEvent({ ...input, availableSeats: seats });
      setEvents((current) => {
        const withoutSaved = current.filter((item) => item.id !== saved.id);
        return [...withoutSaved, saved].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
      });
      setNoticeTone('success');
      setNotice(editing ? 'Event details saved.' : 'Event created.');
      setShowForm(false);
      setEditing(null);
    } catch (cause) {
      setFormError(cause instanceof ApiError ? cause.message : 'Event could not be saved. Try again.');
    } finally {
      setIsSaving(false);
    }
  }

  async function saveSeats(event: Event) {
    const amount = Number(seatCount);
    if (!Number.isInteger(amount) || amount < 1) {
      setSeatError('Enter a whole number of at least one.');
      return;
    }

    setPendingAction(`seats-${event.id}`);
    setSeatError('');
    try {
      const saved = await addSeats(event.id, amount);
      setEvents((current) => current.map((item) => item.id === saved.id ? saved : item));
      setNoticeTone('success');
      setNotice(`${amount} ${amount === 1 ? 'seat' : 'seats'} added to ${event.name}.`);
      setSeatTarget(null);
      setSeatCount('');
    } catch (cause) {
      setSeatError(cause instanceof ApiError ? cause.message : 'Seats could not be added. Try again.');
    } finally {
      setPendingAction(null);
    }
  }

  async function removeEvent(event: Event) {
    if (!window.confirm(`Delete “${event.name}”?`)) return;
    setPendingAction(`delete-${event.id}`);
    setNotice('');
    try {
      await deleteEvent(event.id);
      setEvents((current) => current.filter((item) => item.id !== event.id));
      setNoticeTone('success');
      setNotice('Event deleted.');
    } catch (cause) {
      setNoticeTone('error');
      setNotice(cause instanceof ApiError ? cause.message : 'Event could not be deleted. Try again.');
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <div className={`admin-screen admin-event-manager${showForm || seatTarget ? ' has-admin-panel' : ''}`}>
      <div className="admin-title-row">
        <div>
          <h1>Events</h1>
          <p>Create, edit, and manage seat inventory.</p>
        </div>
        <button className="admin-primary-action" type="button" onClick={beginCreate}>
          <Plus size={16} aria-hidden="true" /> Create event
        </button>
      </div>

      {notice && <p className={`admin-notice${noticeTone === 'error' ? ' is-error' : ''}`} role={noticeTone === 'error' ? 'alert' : 'status'}>{notice}</p>}

      {showForm && (
        <section className="admin-form-section" aria-labelledby="event-form-title">
          <div className="admin-section-heading">
            <div>
              <h2 id="event-form-title">{editing ? 'Edit event' : 'New event'}</h2>
              <p>{editing ? 'Update the event details.' : 'Add a date to the developer calendar.'}</p>
            </div>
            <button className="admin-text-button" type="button" onClick={() => setShowForm(false)}>Close</button>
          </div>
          <form className="admin-event-form" onSubmit={(event) => void saveEvent(event)}>
            <label>
              Event name
              <input required maxLength={200} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </label>
            <label>
              Venue
              <input required maxLength={200} value={form.venue} onChange={(event) => setForm({ ...form, venue: event.target.value })} />
            </label>
            <label>
              City
              <input required maxLength={100} placeholder="e.g. Bangalore" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
            </label>
            <label>
              Category
              <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                {categories.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              Date and time
              <input required type="datetime-local" value={form.startsAt} onChange={(event) => setForm({ ...form, startsAt: event.target.value })} />
            </label>
            <label>
              Ticket price (₹)
              <input required min="0" step="0.01" type="number" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} />
            </label>
            {!editing && (
              <label>
                Available seats
                <input required min="0" step="1" type="number" value={form.seats} onChange={(event) => setForm({ ...form, seats: event.target.value })} />
              </label>
            )}
            <div className="admin-editor-field">
              <span className="admin-field-label">Description</span>
              <MarkdownEditor
                value={form.description}
                onChange={(nextDescription) => setForm((current) => ({ ...current, description: nextDescription }))}
              />
            </div>
            {formError && <p className="admin-form-error" role="alert">{formError}</p>}
            <div className="admin-form-actions">
              <button className="admin-primary-action" type="submit" disabled={isSaving}>
                {isSaving ? <><LoaderCircle className="animate-spin" size={15} aria-hidden="true" /> Saving…</> : editing ? 'Save event' : 'Create event'}
              </button>
              <button className="admin-text-button" type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </section>
      )}

      {seatTarget && (
        <section className="admin-form-section admin-seat-section" aria-labelledby="seat-form-title">
          <div className="admin-section-heading">
            <div>
              <h2 id="seat-form-title">Add seats</h2>
              <p>{seatTarget.name} currently has {seatTarget.availableSeats.toLocaleString('en-IN')} seats available.</p>
            </div>
            <button className="admin-text-button" type="button" onClick={() => setSeatTarget(null)}>Close</button>
          </div>
          <div className="admin-seat-form">
            <label htmlFor="additional-seats">Additional seats</label>
            <input id="additional-seats" min="1" step="1" type="number" value={seatCount} onChange={(event) => setSeatCount(event.target.value)} />
            <button className="admin-primary-action" type="button" disabled={pendingAction === `seats-${seatTarget.id}`} onClick={() => void saveSeats(seatTarget)}>
              {pendingAction === `seats-${seatTarget.id}` ? 'Adding…' : 'Add seats'}
            </button>
            {seatError && <p className="admin-form-error" role="alert">{seatError}</p>}
          </div>
        </section>
      )}

      <section className="admin-panel-card admin-table-section" aria-labelledby="event-list-title">
        <div className="admin-section-heading">
          <div>
            <h2 id="event-list-title">Event inventory</h2>
            <p>{isLoading ? 'Loading events…' : `${visibleEvents.length} of ${events.length} events`}</p>
          </div>
        </div>

        <div className="admin-toolbar">
          <label className="admin-search">
            <span className="sr-only">Search events</span>
            <Search size={15} className="admin-search-icon" aria-hidden="true" />
            <input type="search" placeholder="Search name, city, venue, or event code" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <label className="admin-category-filter">
            <span className="sr-only">Filter by category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="admin-category-filter">
            <span className="sr-only">Filter by schedule</span>
            <select
              aria-label="Filter by schedule"
              value={schedule}
              onChange={(event) => setSchedule(event.target.value as 'all' | 'upcoming' | 'past')}
            >
              <option value="all">All dates</option>
              <option value="upcoming">Upcoming</option>
              <option value="past">Past</option>
            </select>
          </label>
        </div>

        {loadError ? (
          <div className="admin-message" role="alert">
            <p>Event inventory could not be loaded.</p>
            <span>{loadError}</span>
            <button className="admin-text-button" type="button" onClick={() => window.location.reload()}><RotateCw size={15} aria-hidden="true" /> Try again</button>
          </div>
        ) : isLoading ? (
          <p className="admin-inline-state" role="status">Loading events…</p>
        ) : visibleEvents.length === 0 ? (
          <div className="admin-inline-state">
            <p>{events.length ? 'No events match this search.' : 'No events are listed.'}</p>
            <span>{events.length ? 'Try another name, category, or date filter.' : 'Create an event to open the next booking.'}</span>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-events-table">
              <thead>
                <tr>
                  <th scope="col">Event</th>
                  <th scope="col">Venue</th>
                  <th scope="col">Starts</th>
                  <th scope="col" className="numeric">Seats open</th>
                  <th scope="col" className="numeric">Ticket</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {visibleEvents.map((event) => {
                  const when = formatEventWhen(event.startsAt);
                  const past = hasEventStarted(event.startsAt);
                  return (
                    <tr key={event.id}>
                      <th scope="row">
                        <span className="admin-event-name">{event.name}</span>
                        <span className="admin-row-meta">
                          {event.eventCode} · {event.category}
                          {past ? ' · Past' : ''}
                        </span>
                      </th>
                      <td>
                        {event.venue}
                        {event.city ? <span className="admin-row-meta">{event.city}</span> : null}
                      </td>
                      <td><time dateTime={event.startsAt}>{when.long}</time></td>
                      <td className="numeric"><span className={event.availableSeats === 0 ? 'admin-sold-out' : 'admin-seats-ok'}>{event.availableSeats.toLocaleString('en-IN')}</span></td>
                      <td className="numeric">{formatPrice(event.ticketPriceMinor)}</td>
                      <td className="admin-row-actions">
                        <button className="admin-text-button" type="button" onClick={() => beginEdit(event)}>Edit</button>
                        <button className="admin-text-button" type="button" onClick={() => { setSeatTarget(event); setSeatCount(''); setSeatError(''); }}>Add seats</button>
                        <button className="admin-text-button admin-delete-button" type="button" disabled={pendingAction === `delete-${event.id}`} onClick={() => void removeEvent(event)}>
                          {pendingAction === `delete-${event.id}` ? 'Deleting…' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
