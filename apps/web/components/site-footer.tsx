import Link from 'next/link';
import BrandMark from '@/components/brand-mark';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Link className="event-wordmark" href="/">
            <BrandMark />
            <span>
              Event<span className="wordmark-plus">++</span>
            </span>
          </Link>
          <p>Offline tech conferences, meetups, and workshops — book the seat, wear the badge.</p>
        </div>
        <nav className="footer-links" aria-label="Footer navigation">
          <Link href="/events">Explore</Link>
          <Link href="/bookings">My bookings</Link>
          <Link href="/login">Sign in</Link>
          <Link href="/register">Create account</Link>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>Event++ · tech gatherings, in person</span>
        <span>Availability and prices come from organizers via the Event++ API.</span>
      </div>
    </footer>
  );
}
