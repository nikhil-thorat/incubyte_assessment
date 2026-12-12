import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import FeaturedEvents from './featured-events';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';

export default function Home() {
  return (
    <main className="page-shell home-page">
      <SiteHeader />

      <section className="home-hero" aria-labelledby="home-heading">
        <div className="home-copy">
          <h1 id="home-heading">Find your people in person.</h1>
          <p>
            Developer conferences, workshops, and meetups across India. Find a room worth being in.
          </p>
          <div className="hero-actions">
            <Link className="button-primary" href="/events">
              Explore events <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link className="hero-text-link" href="/register">
              Get your badge <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <p className="hero-caption">The best conversations happen after the talk.</p>
        </div>

        <div className="hero-badge-stage">
          <article className="conference-badge">
            <div className="badge-topline">
              <span className="badge-org">Event++ / attendee</span>
              <span className="badge-mark" aria-hidden="true">E<span>++</span></span>
            </div>
            <p className="badge-event-kind">Developer gathering</p>
            <h2 className="badge-name">React Day<br />Bangalore</h2>
            <p className="badge-role">All-access pass</p>
            <div className="badge-meta">
              <span><small>WHEN</small> Sat, 10:00</span>
              <span><small>WHERE</small> Bengaluru, IN</span>
            </div>
            <div className="badge-code" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
            <p className="badge-number">EP / 2026 / BLR / 001</p>
          </article>
        </div>
      </section>

      <FeaturedEvents />

      <section className="community-section" aria-labelledby="community-heading">
        <div className="community-copy">
          <h2 id="community-heading">Build the kind of network that ships.</h2>
          <p>
            Trade ideas over coffee. Find a collaborator between sessions. Leave with more than notes
            from a talk.
          </p>
          <Link className="text-action" href="/events">See where developers are meeting <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        <figure className="community-image">
          <div className="community-photo">
            <Image
              src="/images/community-gathering.jpg"
              alt="People sharing a conversation around a table at a community gathering"
              width={1800}
              height={1250}
              sizes="(max-width: 640px) 100vw, 55vw"
            />
          </div>
          <figcaption>Good ideas travel further when they have a room.</figcaption>
        </figure>
      </section>

      <section className="signup-banner" aria-labelledby="signup-heading">
        <div className="signup-banner-copy">
          <h2 id="signup-heading">Get in the room.</h2>
          <p>Create your account, book a seat, and have your badge ready when doors open.</p>
          <Link className="button-primary" href="/register">
            Get your badge <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <div className="cta-pass-detail" aria-hidden="true">
            <span>Event++ attendee</span>
            <div className="cta-pass-bars">
              {Array.from({ length: 23 }, (_, index) => <i key={index} />)}
            </div>
            <span>Ready for the next room</span>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
