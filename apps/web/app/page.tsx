import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import FeaturedEvents from './featured-events';
import HeroBadge from '@/components/hero-badge';
import LandingCta, { HeroActions } from '@/components/landing-cta';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';

export default function Home() {
  return (
    <main className="page-shell home-page">
      <SiteHeader />

      <section className="home-hero" aria-labelledby="home-heading">
        <div className="home-copy">
          <h1 id="home-heading">
            <span className="hero-line">Find your people</span>
            <span className="hero-line hero-line-muted">in person.</span>
          </h1>
          <p>Developer conferences, workshops, and meetups across India.</p>
          <HeroActions />
        </div>

        <HeroBadge />
      </section>

      <FeaturedEvents />

      <section className="community-section" aria-labelledby="community-heading">
        <div className="community-copy">
          <h2 id="community-heading">
            Build a network
            <br />
            <span>that ships.</span>
          </h2>
          <p>
            Meet the engineers behind the work. Trade ideas between sessions and leave with more
            than slides.
          </p>
          <Link className="text-action" href="/events">
            Browse events <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <figure className="community-image">
          <div className="community-photo">
            <Image
              src="/images/community-gathering.jpg"
              alt="People sharing a conversation around a table at an in-person gathering"
              width={1800}
              height={1250}
              loading="eager"
              sizes="(max-width: 900px) 100vw, 52vw"
            />
          </div>
          <figcaption>Good ideas travel further face to face.</figcaption>
        </figure>
      </section>

      <LandingCta />

      <SiteFooter />
    </main>
  );
}
