import Link from 'next/link';
import { ArrowRight, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Home() {
  return (
    <main className="home-page">
      <header className="site-masthead">
        <Link className="event-wordmark" href="/" aria-label="Events home">
          <span className="brand-ticket" aria-hidden="true" />
          <span>Events</span>
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/events">Browse events</Link>
          <Link href="/login">Sign in</Link>
        </nav>
        <Link className="masthead-create" href="/register">
          Create account
        </Link>
      </header>

      <section className="home-hero" aria-labelledby="home-heading">
        <div className="home-copy">
          <h1 id="home-heading">Find what’s on.</h1>
          <p>Browse upcoming events by name, venue, category, date, and ticket price.</p>
          <Button render={<Link href="/events" />} className="browse-button">
            Browse events <ArrowRight size={17} aria-hidden="true" />
          </Button>
        </div>

        <div className="home-graphic" aria-hidden="true">
          <div className="graphic-ticket graphic-ticket-back" />
          <div className="graphic-ticket graphic-ticket-front">
            <div className="graphic-ticket-top">
              <Ticket size={26} strokeWidth={1.6} />
              <span>Events</span>
            </div>
            <div className="graphic-ticket-word">
              Find
              <br />
              what’s on
            </div>
            <div className="graphic-ticket-fields">
              <span>Name</span>
              <span>Venue</span>
              <span>Date</span>
              <span>Price</span>
            </div>
          </div>
        </div>
      </section>

      <footer className="home-footer">
        <Link className="event-wordmark" href="/" aria-label="Events home">
          <span className="brand-ticket" aria-hidden="true" />
          <span>Events</span>
        </Link>
        <Link href="/events">
          See upcoming events <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </footer>
    </main>
  );
}
