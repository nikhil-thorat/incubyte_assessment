'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import { useOptionalAuth } from '@/components/auth-provider';
import { deriveCityCode } from '@/components/hero-badge';

const PASS_BARS = [2, 1, 3, 1.5, 2, 4, 1, 2, 1, 3, 2, 1, 2.5, 4, 1, 2, 3, 1, 2, 1.5, 3, 2, 1];

export function HeroActions() {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;

  return (
    <div className="hero-actions">
      <Link className="button-primary" href="/events">
        Explore events <ArrowRight size={17} aria-hidden="true" />
      </Link>
      {user ? (
        <Link className="hero-text-link" href="/bookings">
          My bookings <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      ) : (
        <Link className="hero-text-link" href="/register">
          Get your badge <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export default function LandingCta() {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const cityCode = deriveCityCode(user?.city);
  const firstName = user?.name?.trim().split(/\s+/)[0] || '';

  return (
    <section className="signup-banner" aria-labelledby="signup-heading">
      <div className="signup-ticket-main">
        <div className="signup-ticket-head" aria-hidden="true">
          <span>EVENT++ · ADMIT ONE</span>
          <span>IN-PERSON PASS</span>
        </div>

        <h2 id="signup-heading">
          {user ? (
            <>
              Next room starts
              <br />
              in {user.city}.
            </>
          ) : (
            <>
              Your seat is
              <br />
              waiting.
            </>
          )}
        </h2>

        <p>
          {user
            ? `Welcome back, ${firstName}. Check live seat availability, claim your next conference or workshop, and keep every pass in one place.`
            : 'Create your Event++ pass in two quick steps, pick your city, and lock your seat before doors close.'}
        </p>

        <div className="signup-banner-actions">
          {user ? (
            <>
              <Link className="cta-button-dark" href="/events">
                Explore events <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link className="cta-button-outline" href="/bookings">
                My bookings <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </>
          ) : (
            <>
              <Link className="cta-button-dark" href="/register">
                Get your badge <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <Link className="cta-button-outline" href="/events">
                Browse lineup <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="signup-ticket-perf" aria-hidden="true" />

      <aside className="signup-ticket-stub" aria-hidden="true">
        <div className="stub-top">
          <span className="stub-mark">
            E<span>++</span>
          </span>
          <span className="stub-pill">{user ? 'ACTIVE PASS' : 'OPEN ACCESS'}</span>
        </div>

        <div className="stub-meta">
          <div>
            <small>HOLDER</small>
            <strong>{user ? user.name : 'Your Name'}</strong>
            <span>{user ? user.email : 'you@domain.com'}</span>
          </div>
          <div>
            <small>HUB</small>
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
            {user ? `EP / ${cityCode} / ${user.id.slice(0, 4).toUpperCase()}` : 'EP / 2026 / IND / PASS'}
          </span>
        </div>
      </aside>
    </section>
  );
}
