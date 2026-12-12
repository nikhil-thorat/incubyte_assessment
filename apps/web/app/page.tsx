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
            <span className="hero-line hero-line-accent">in person.</span>
          </h1>
          <p>
            Offline developer conferences, hands-on workshops, and evening meetups across India.
            Pick your city, see live seat availability, and claim your spot in the room.
          </p>
          <HeroActions />
        </div>

        <HeroBadge />
      </section>

      <FeaturedEvents />

      <section className="community-section" aria-labelledby="community-heading">
        <div className="community-copy">
          <h2 id="community-heading">Build the kind of network that ships.</h2>
          <p>
            Swap architecture notes over filter coffee, debug a hard problem between sessions, and
            leave with collaborators you actually met face to face.
          </p>
          <Link className="text-action" href="/events">
            See where developers are meeting <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <figure className="community-image">
          <div className="community-photo">
            <Image
              src="/images/community-gathering.jpg"
              alt="Developers sharing a conversation around a table at an in-person tech gathering"
              width={1800}
              height={1250}
              sizes="(max-width: 900px) 100vw, 52vw"
            />
          </div>
          <figcaption>Good ideas travel further when they share a room.</figcaption>
        </figure>
      </section>

      <LandingCta />

      <SiteFooter />
    </main>
  );
}
