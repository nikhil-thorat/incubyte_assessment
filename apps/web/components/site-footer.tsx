'use client';

import Link from 'next/link';
import { useOptionalAuth } from '@/components/auth-provider';

export default function SiteFooter() {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;

  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <Link className="event-wordmark" href="/">
            <span>
              Event<span className="wordmark-plus">++</span>
            </span>
          </Link>
          <p>Offline tech conferences, workshops, and meetups across India.</p>
        </div>

        <nav className="footer-col" aria-label="Discover">
          <h3>Discover</h3>
          <ul>
            <li>
              <Link href="/events">Explore lineup</Link>
            </li>
            <li>
              <Link href="/events?category=Conference">Conferences</Link>
            </li>
            <li>
              <Link href="/events?category=Workshop">Workshops</Link>
            </li>
            <li>
              <Link href="/events?category=Meetup">Meetups</Link>
            </li>
            <li>
              <Link href="/events?category=Hackathon">Hackathons</Link>
            </li>
          </ul>
        </nav>

        <nav className="footer-col" aria-label="Account">
          <h3>Account</h3>
          <ul>
            <li>
              <Link href="/bookings">My bookings</Link>
            </li>
            {user?.role === 'admin' && (
              <li>
                <Link href="/admin">Admin</Link>
              </li>
            )}
            {!user && (
              <>
                <li>
                  <Link href="/login">Sign in</Link>
                </li>
                <li>
                  <Link href="/register">Create pass</Link>
                </li>
              </>
            )}
          </ul>
        </nav>

        <nav className="footer-col" aria-label="Cities">
          <h3>Cities</h3>
          <ul>
            <li>
              <Link href="/events?city=Bangalore">Bangalore</Link>
            </li>
            <li>
              <Link href="/events?city=Hyderabad">Hyderabad</Link>
            </li>
            <li>
              <Link href="/events?city=Chennai">Chennai</Link>
            </li>
            <li>
              <Link href="/events?city=Pune">Pune</Link>
            </li>
            <li>
              <Link href="/events?city=Mumbai">Mumbai</Link>
            </li>
          </ul>
        </nav>
      </div>

      <div className="footer-bottom">
        <span>Event++</span>
        <span>Live seats and INR pricing via the Event++ API.</span>
      </div>
    </footer>
  );
}
