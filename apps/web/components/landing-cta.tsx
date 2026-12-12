'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import { useOptionalAuth } from '@/components/auth-provider';
import { deriveCityCode } from '@/components/hero-badge';

const PASS_BARS = [2, 1, 3, 1.5, 2, 3.5, 1, 2, 1, 3, 2, 1, 2.5, 3.5, 1, 2, 3, 1, 2, 1.5, 3, 2, 1];

export function HeroActions() {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;

  return (
    <div className="hero-actions">
      <Link className="button-primary" href="/events">
        Explore events <ArrowRight size={16} aria-hidden="true" />
      </Link>
      {user ? (
        <Link className="hero-text-link" href="/bookings">
          My bookings <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      ) : (
        <Link className="hero-text-link" href="/register">
          Get your badge <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export default function LandingCta() {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const cityCode = deriveCityCode(user?.city);

  return (
    <section className="signup-banner" aria-labelledby="signup-heading">
      <div className="signup-ticket-main">
        <h2 id="signup-heading">
          {user ? (
            <>
              See you in
              <br />
              {user.city}.
            </>
          ) : (
            <>
              Get in
              <br />
              the room.
            </>
          )}
        </h2>

        <p>
          {user
            ? 'Browse open seats and keep every pass ready before doors open.'
            : 'Create your pass in two steps and book seats with live availability.'}
        </p>

        <div className="signup-banner-actions">
          {user ? (
            <>
              <Link className="cta-button-light" href="/events">
                Explore events <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link className="cta-button-ghost" href="/bookings">
                My bookings <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </>
          ) : (
            <>
              <Link className="cta-button-light" href="/register">
                Get your badge <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
              <Link className="cta-button-ghost" href="/events">
                Browse lineup <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="signup-ticket-perf" aria-hidden="true" />

      <aside className="signup-ticket-stub" aria-hidden="true">
        <div className="stub-top">
          <span className="stub-mark">
            Event<span>++</span>
          </span>
          <span className="stub-pill">{user ? 'Active' : 'Pass'}</span>
        </div>

        <div className="stub-meta">
          <div>
            <small>Holder</small>
            <strong>{user ? user.name : 'Your Name'}</strong>
            <span>{user ? user.email : 'you@domain.com'}</span>
          </div>
          <div>
            <small>City</small>
            <strong className="stub-city">
              <MapPin size={13} /> {user ? user.city : 'Across India'}
            </strong>
          </div>
        </div>

        <div className="stub-barcode-block">
          <div className="cta-pass-bars">
            {PASS_BARS.map((width, index) => (
              <i key={index} style={{ width: `${width}px` }} />
            ))}
          </div>
          <span className="stub-serial">
            {user ? `EP · ${cityCode} · ${user.id.slice(0, 4).toUpperCase()}` : 'EP · IND · 2026'}
          </span>
        </div>
      </aside>
    </section>
  );
}
