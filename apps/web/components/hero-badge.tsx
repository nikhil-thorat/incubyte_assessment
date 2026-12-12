'use client';

import { motion, useReducedMotion } from 'motion/react';
import { MapPin } from 'lucide-react';
import { useOptionalAuth } from '@/components/auth-provider';

const BARCODE_WIDTHS = [2.5, 1.5, 2, 3.5, 1.5, 2, 1.5, 3, 2, 1.5, 3.5, 2, 1.5, 2.5, 2, 1.5, 3, 1.5];

export function deriveCityCode(city?: string): string {
  if (!city) return 'IND';
  const normalized = city.trim().toLowerCase();
  if (normalized.includes('bangalore') || normalized.includes('bengaluru')) return 'BLR';
  if (normalized.includes('hyderabad')) return 'HYD';
  if (normalized.includes('chennai')) return 'MAA';
  if (normalized.includes('pune')) return 'PNQ';
  if (normalized.includes('mumbai')) return 'BOM';
  if (normalized.includes('delhi')) return 'DEL';
  if (normalized.includes('kolkata')) return 'CCU';
  if (normalized.includes('ahmedabad')) return 'AMD';
  return normalized.replace(/[^a-z]/g, '').slice(0, 3).toUpperCase() || 'IND';
}

export interface CredentialBadgeProps {
  name?: string;
  email?: string;
  city?: string;
  tier?: string;
  status?: string;
  serial?: string;
  highlightField?: 'credentials' | 'profile' | 'done' | null;
  mutedName?: boolean;
  animated?: boolean;
  compact?: boolean;
}

export function CredentialBadge({
  name = 'Developer',
  email = 'you@eventpp.in',
  city = 'Your city',
  tier = 'Attendee',
  status = 'Active',
  serial = 'EP · IND · 2026',
  highlightField = null,
  mutedName = false,
  animated = true,
  compact = false,
}: CredentialBadgeProps) {
  const shouldReduceMotion = useReducedMotion();
  const runMotion = animated && !shouldReduceMotion;

  const badgeCard = (
    <article
      className={`conference-badge${compact ? ' conference-badge-compact' : ''}`}
      aria-label={`Event++ pass for ${name} in ${city}`}
    >
      <div className="badge-punch-slot" aria-hidden="true" />

      <div className="badge-topline">
        <span className="badge-mark" aria-hidden="true">
          Event<span>++</span>
        </span>
        <span className="badge-tier-pill">{tier}</span>
      </div>

      <motion.div
        key={highlightField === 'done' ? `verified-${name}` : 'holder'}
        className={`badge-holder${highlightField === 'profile' ? ' is-highlighted' : ''}${highlightField === 'done' ? ' is-verified' : ''}`}
        initial={highlightField === 'done' && runMotion ? { opacity: 0, y: 8 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      >
        <h2 className={`badge-name${mutedName ? ' is-muted' : ''}`}>{name}</h2>
        {email ? (
          <p className={`badge-email${highlightField === 'credentials' ? ' is-active-email' : ''}`}>
            {email}
          </p>
        ) : null}
      </motion.div>

      <dl className={`badge-meta-grid${highlightField === 'profile' ? ' is-highlighted' : ''}`}>
        <div>
          <dt>City</dt>
          <dd>
            <MapPin size={13} aria-hidden="true" />
            {city}
          </dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd className="badge-status-live">
            <span className="badge-live-dot" aria-hidden="true" />
            {status}
          </dd>
        </div>
      </dl>

      <div className="badge-footer">
        <p className="badge-number">{serial}</p>
        <div className="badge-code" aria-hidden="true">
          {BARCODE_WIDTHS.map((width, index) => (
            <i
              key={index}
              style={{ width: `${width}px` }}
              data-muted={index % 5 === 3 ? 'true' : undefined}
            />
          ))}
        </div>
      </div>
    </article>
  );

  return (
    <div className={`hero-badge-stage${compact ? ' hero-badge-stage-compact' : ''}`}>
      <div className="hero-badge-anchor" aria-hidden="true" />

      <motion.div
        className="hero-lanyard-drop"
        initial={runMotion ? { y: -140, opacity: 0 } : false}
        animate={{ y: 0, opacity: 1 }}
        transition={
          runMotion
            ? {
                y: {
                  type: 'spring',
                  stiffness: 170,
                  damping: 14,
                  mass: 1.12,
                },
                opacity: { duration: 0.32, ease: 'easeOut' },
              }
            : { duration: 0 }
        }
      >
        <motion.div
          className="hero-lanyard-pendulum"
          initial={runMotion ? { rotate: -6.5 } : false}
          animate={
            runMotion
              ? {
                  rotate: [-6.5, 4, -2.4, 1.5, -1.1, 1.1, -1.1],
                }
              : { rotate: compact ? 0 : 1 }
          }
          transition={
            runMotion
              ? {
                  rotate: {
                    duration: 7.8,
                    times: [0, 0.14, 0.28, 0.42, 0.56, 0.78, 1],
                    ease: 'easeInOut',
                    repeat: Infinity,
                    repeatType: 'mirror',
                  },
                }
              : { duration: 0 }
          }
          whileHover={
            runMotion
              ? {
                  rotate: 2.2,
                  y: -4,
                  transition: { type: 'spring', stiffness: 260, damping: 18 },
                }
              : undefined
          }
        >
          <div className="lanyard-strap" aria-hidden="true">
            <span className="lanyard-strap-weave" />
            <span className="lanyard-clasp" />
          </div>

          {badgeCard}
        </motion.div>
      </motion.div>
    </div>
  );
}

export default function HeroBadge() {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;

  const cityCode = deriveCityCode(user?.city);
  const isAdmin = user?.role === 'admin';
  const displayName = user?.name?.trim() || 'Developer';
  const displayEmail = user?.email?.trim() || 'you@eventpp.in';
  const passTier = user ? (isAdmin ? 'Organizer' : 'Attendee') : 'All-Access';
  const locationValue = user?.city?.trim() || 'Your city';
  const statusValue = user ? 'Verified' : 'Ready to claim';
  const serialCode = user
    ? `EP · ${cityCode} · ${user.id.slice(0, 4).toUpperCase()}`
    : 'EP · IND · 2026';

  return (
    <CredentialBadge
      name={displayName}
      email={displayEmail}
      city={locationValue}
      tier={passTier}
      status={statusValue}
      serial={serialCode}
    />
  );
}
