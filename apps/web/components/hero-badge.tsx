'use client';

import { motion, useReducedMotion } from 'motion/react';
import { MapPin } from 'lucide-react';
import { useOptionalAuth } from '@/components/auth-provider';

const BARCODE_WIDTHS = [3, 1.5, 2, 4, 1.5, 2.5, 1.5, 3.5, 2, 1.5, 4, 2, 1.5, 3, 2, 1.5, 3.5, 2];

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
  access?: string;
  serial?: string;
  kindLabel?: string;
  highlightField?: 'credentials' | 'profile' | 'done' | null;
  animated?: boolean;
  compact?: boolean;
}

export function CredentialBadge({
  name = 'Builder Pass',
  email = 'attendee@eventpp.in',
  city = 'Across India',
  tier = 'All-access attendee',
  status = 'Ready to claim',
  access = 'Conferences · Workshops',
  serial = 'EP / 2026 / IND / PASS',
  kindLabel = 'Attendee credential',
  highlightField = null,
  animated = true,
  compact = false,
}: CredentialBadgeProps) {
  const shouldReduceMotion = useReducedMotion();
  const runMotion = animated && !shouldReduceMotion;

  const badgeCard = (
    <article
      className={`conference-badge${compact ? ' conference-badge-compact' : ''}`}
      aria-label={`Event++ attendee pass for ${name} in ${city}`}
    >
      <div className="badge-punch-slot" aria-hidden="true" />
      <div className="badge-accent-bar" aria-hidden="true" />

      <div className="badge-topline">
        <span className="badge-org">Event++ / in-person</span>
        <span className="badge-mark" aria-hidden="true">
          E<span>++</span>
        </span>
      </div>

      <div className={`badge-holder${highlightField === 'profile' ? ' is-highlighted' : ''}`}>
        <p className="badge-event-kind">{kindLabel}</p>
        <h2 className="badge-name">{name}</h2>
        {email ? (
          <p className={`badge-email${highlightField === 'credentials' ? ' is-active-email' : ''}`}>
            {email}
          </p>
        ) : null}
        <p className="badge-role">{tier}</p>
      </div>

      <dl className={`badge-meta-grid${highlightField === 'profile' ? ' is-highlighted' : ''}`}>
        <div>
          <dt>CITY</dt>
          <dd>
            <MapPin size={13} aria-hidden="true" />
            {city}
          </dd>
        </div>
        <div>
          <dt>STATUS</dt>
          <dd className="badge-status-live">
            <span className="badge-live-dot" aria-hidden="true" />
            {status}
          </dd>
        </div>
        <div>
          <dt>ROOMS</dt>
          <dd>{access}</dd>
        </div>
        <div>
          <dt>CHECK-IN</dt>
          <dd>Live seat lock</dd>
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
        initial={runMotion ? { y: -150, opacity: 0 } : false}
        animate={{ y: 0, opacity: 1 }}
        transition={
          runMotion
            ? {
                y: {
                  type: 'spring',
                  stiffness: 175,
                  damping: 13,
                  mass: 1.15,
                },
                opacity: { duration: 0.32, ease: 'easeOut' },
              }
            : { duration: 0 }
        }
      >
        <motion.div
          className="hero-lanyard-pendulum"
          initial={runMotion ? { rotate: -7 } : false}
          animate={
            runMotion
              ? {
                  rotate: [-7, 4.4, -2.7, 1.8, -1.25, 1.35, -1.25],
                }
              : { rotate: compact ? 0 : 1.2 }
          }
          transition={
            runMotion
              ? {
                  rotate: {
                    duration: 7.4,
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
                  rotate: 2.6,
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
  const displayName = user?.name?.trim() || 'Aarav Sharma';
  const displayEmail = user?.email?.trim() || 'aarav@eventpp.in';
  const passTier = user
    ? isAdmin
      ? 'Organizer pass'
      : 'Verified attendee'
    : 'All-access attendee';
  const locationValue = user?.city?.trim() || 'Bangalore';
  const accessValue = isAdmin ? 'Catalog & Rooms' : 'Conferences · Workshops';
  const statusValue = user ? 'Active member' : 'Ready to claim';
  const serialCode = user
    ? `EP / ${cityCode} / ${user.id.slice(0, 4).toUpperCase()}`
    : 'EP / 2026 / BLR / 042';

  return (
    <CredentialBadge
      name={displayName}
      email={displayEmail}
      city={locationValue}
      tier={passTier}
      status={statusValue}
      access={accessValue}
      serial={serialCode}
      kindLabel={user ? 'Pass holder' : 'Sample pass'}
    />
  );
}
