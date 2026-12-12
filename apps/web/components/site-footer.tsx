import Link from 'next/link';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Link className="event-wordmark" href="/">
            <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
            <span>Events</span>
          </Link>
          <p>Good plans bring people together.</p>
        </div>
        <nav className="footer-links" aria-label="Footer navigation">
          <Link href="/events">Explore events</Link>
          <Link href="/login">Sign in</Link>
          <Link href="/register">Create an account</Link>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>Find your people, out there.</span>
        <span>Event details and availability come from event organizers.</span>
      </div>
    </footer>
  );
}
