'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, LoaderCircle, Ticket } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { bookEvent, type Event } from '@/lib/events';
import { formatPrice, hasEventStarted } from '@/lib/format';
import { useOptionalAuth } from '@/components/auth-provider';

const QUICK_TICKET_OPTIONS = [1, 2, 4] as const;
const MIN_BOOKING_ANIMATION_MS = 450;
const COOLDOWN_MS = 2800;

type BookingPhase = 'idle' | 'booking' | 'confirmed';

interface BookingControlsProps {
  event: Event;
  onBooked: (next: Event) => void;
  inputId: string;
  showTicketIcon?: boolean;
  className?: string;
}

export default function BookingControls({
  event,
  onBooked,
  inputId,
  showTicketIcon = false,
  className = 'event-book-panel',
}: BookingControlsProps) {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const shouldReduceMotion = useReducedMotion();

  const [tickets, setTickets] = useState(1);
  const [phase, setPhase] = useState<BookingPhase>('idle');
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const lockRef = useRef(false);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (cooldownTimerRef.current) {
        clearTimeout(cooldownTimerRef.current);
      }
    };
  }, []);

  const started = hasEventStarted(event.startsAt);
  const soldOut = event.availableSeats === 0;
  const busy = phase === 'booking' || phase === 'confirmed';
  const disabled = !user || started || soldOut || busy;
  const maxSelectable = Math.max(1, event.availableSeats);
  const effectiveTickets = Math.min(tickets, maxSelectable);
  const totalMinor = event.ticketPriceMinor * effectiveTickets;

  async function handleBook() {
    if (lockRef.current || disabled) return;
    lockRef.current = true;
    if (cooldownTimerRef.current) {
      clearTimeout(cooldownTimerRef.current);
      cooldownTimerRef.current = null;
    }

    setMessage(null);
    setPhase('booking');
    const startedAt = Date.now();

    try {
      const booking = await bookEvent(event.id, effectiveTickets);
      const elapsed = Date.now() - startedAt;
      const minWait = shouldReduceMotion ? 0 : MIN_BOOKING_ANIMATION_MS;
      if (elapsed < minWait) {
        await new Promise((resolve) => setTimeout(resolve, minWait - elapsed));
      }

      if (!mountedRef.current) return;

      onBooked({
        ...event,
        availableSeats: Math.max(0, event.availableSeats - booking.tickets),
      });
      setMessage({
        tone: 'ok',
        text: `Booked ${booking.tickets} ticket${booking.tickets === 1 ? '' : 's'} · ${formatPrice(booking.totalPriceMinor)}.`,
      });
      setPhase('confirmed');

      cooldownTimerRef.current = setTimeout(() => {
        if (!mountedRef.current) return;
        setPhase('idle');
        lockRef.current = false;
      }, COOLDOWN_MS);
    } catch (cause) {
      if (!mountedRef.current) return;
      setMessage({
        tone: 'error',
        text:
          cause instanceof ApiError
            ? cause.message
            : 'Booking failed. Check your connection and try again.',
      });
      setPhase('idle');
      lockRef.current = false;
    }
  }

  let helper = '';
  if (!user) helper = 'Sign in to book tickets.';
  else if (started) helper = 'This event has already started.';
  else if (soldOut && phase !== 'confirmed') helper = 'Sold out — no seats left.';

  return (
    <div className={className}>
      <div className="ticket-picker">
        <div
          className="ticket-quick-group"
          role="group"
          aria-label={`Quick ticket count for ${event.name}`}
        >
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
          <label htmlFor={inputId}>Tickets</label>
          <input
            id={inputId}
            className="qty-input"
            type="number"
            min={1}
            max={maxSelectable}
            value={effectiveTickets}
            disabled={disabled}
            onChange={(eventChange) => {
              const raw = Number(eventChange.target.value);
              setTickets(Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1);
            }}
          />
        </div>
      </div>

      <motion.button
        className="book-submit"
        data-phase={phase}
        type="button"
        disabled={disabled}
        whileTap={!disabled && !shouldReduceMotion ? { scale: 0.985 } : undefined}
        onClick={() => void handleBook()}
      >
        <AnimatePresence mode="wait" initial={false}>
          {phase === 'booking' ? (
            <motion.span
              key="booking"
              className="book-submit-content"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              <LoaderCircle className="animate-spin" size={15} aria-hidden="true" />
              Issuing pass…
            </motion.span>
          ) : phase === 'confirmed' ? (
            <motion.span
              key="confirmed"
              className="book-submit-content"
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="book-check-ring" aria-hidden="true">
                <Check size={13} strokeWidth={2.5} />
              </span>
              Pass issued
            </motion.span>
          ) : soldOut ? (
            <motion.span
              key="soldout"
              className="book-submit-content"
              initial={false}
              animate={{ opacity: 1 }}
            >
              Sold out
            </motion.span>
          ) : (
            <motion.span
              key="idle"
              className="book-submit-content"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
            >
              {showTicketIcon && <Ticket size={15} aria-hidden="true" />}
              Book seats · {formatPrice(totalMinor)}
            </motion.span>
          )}
        </AnimatePresence>

        {phase === 'booking' && !shouldReduceMotion && (
          <span className="book-submit-shimmer" aria-hidden="true" />
        )}
        {phase === 'confirmed' && !shouldReduceMotion && (
          <motion.span
            className="book-submit-cooldown"
            aria-hidden="true"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: COOLDOWN_MS / 1000, ease: 'linear' }}
          />
        )}
      </motion.button>

      {helper && <p className="field-hint">{helper}</p>}

      <AnimatePresence>
        {message && (
          <motion.div
            key={message.text}
            className="book-feedback"
            data-tone={message.tone}
            role="status"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <span>{message.text}</span>
            {message.tone === 'ok' && (
              <Link href="/bookings" className="book-feedback-link">
                View bookings <ArrowRight size={12} aria-hidden="true" />
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
