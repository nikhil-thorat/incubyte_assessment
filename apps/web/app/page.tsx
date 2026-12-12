import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import FeaturedEvents from './featured-events';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';

export default function Home() {
  return (
    <main className="home-page">
      <SiteHeader />

      <section className="home-hero" aria-labelledby="home-heading">
        <div className="home-copy">
          <h1 id="home-heading">Find your people,<br />out there.</h1>
          <p>
            A good event gives you more than somewhere to go. It gives you a reason to meet,
            share a moment, and come home with a story.
          </p>
          <div className="hero-actions">
            <Link className="button-primary" href="/events">Explore events <ArrowRight size={17} /></Link>
            <Link className="button-secondary" href="/register">Join the community <ArrowUpRight size={16} /></Link>
          </div>
          <span className="hero-caption">Find something worth sharing.</span>
        </div>
        <figure className="hero-photo">
          <Image
            src="/images/community-gathering.jpg"
            alt="Friends laughing and talking together at a community gathering."
            fill
            priority
            sizes="(max-width: 800px) 100vw, 50vw"
          />
          <figcaption>Good things happen when we get together.</figcaption>
        </figure>
      </section>

      <FeaturedEvents />

      <section className="explore-section" aria-labelledby="explore-heading">
        <div className="explore-copy">
          <h2 id="explore-heading">Find what you like.<br />Meet who you like.</h2>
          <p>
            Start with a name, a place, a date, a category, or a price that works for you.
            Find the event that feels right, then make a plan to go.
          </p>
          <Link className="text-action" href="/events">Explore all events <ArrowRight size={17} /></Link>
        </div>
        <div className="explore-visual">
          <p>Start with what you know</p>
          <dl>
            <div><dt>What</dt><dd>Event name or category</dd></div>
            <div><dt>Where</dt><dd>A venue you like</dd></div>
            <div><dt>When</dt><dd>A date that works</dd></div>
            <div><dt>How much</dt><dd>A price that feels right</dd></div>
          </dl>
        </div>
      </section>

      <section className="signup-banner" aria-labelledby="signup-heading">
        <Image
          src="/images/live-gathering.jpg"
          alt="A crowd enjoying a live show together."
          fill
          sizes="(max-width: 800px) 100vw, 1200px"
        />
        <div className="signup-banner-shade" />
        <div className="signup-banner-copy">
          <h2 id="signup-heading">The best part is who you meet.</h2>
          <p>Make an account and find your next reason to get together.</p>
          <Link className="button-light" href="/register">Create your account <ArrowUpRight size={16} /></Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
