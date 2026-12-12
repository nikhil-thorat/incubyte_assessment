import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUpRight, Sparkles, TicketCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';

const experiences = [
  {
    name: 'Live music',
    note: 'Feel the room change.',
    image:
      'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1100&q=85',
  },
  {
    name: 'Food & drink',
    note: 'Find a new favorite.',
    image:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1100&q=85',
  },
  {
    name: 'Ideas & culture',
    note: 'Leave with a new thought.',
    image:
      'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1100&q=85',
  },
];

export default function Home() {
  return (
    <main>
      <div className="announcement">
        <span>For the nights you’ll talk about tomorrow</span>
        <ArrowRight size={14} aria-hidden="true" />
      </div>
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="Events home">
          <span className="wordmark-icon" aria-hidden="true">
            e
          </span>{' '}
          events
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#experiences">Find your kind of night</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <div className="header-actions">
          <Link className="header-signin" href="/login">
            Sign in
          </Link>
          <Button render={<Link href="/register" />} className="header-join">
            Get started <ArrowUpRight aria-hidden="true" />
          </Button>
        </div>
      </header>

      <section className="hero-section" aria-labelledby="hero-heading">
        <div className="hero-copy">
          <h1 id="hero-heading">
            Make a night <em>of it.</em>
          </h1>
          <p className="hero-description">
            Find the little room with the big sound. The table you’ll want to come back to. The
            thing you didn’t know you were looking for.
          </p>
          <div className="hero-actions">
            <Button render={<Link href="/register" />} className="hero-button">
              Create an account <ArrowUpRight aria-hidden="true" />
            </Button>
            <a className="hero-discover" href="#experiences">
              <span className="discover-icon">
                <ArrowDown size={16} />
              </span>{' '}
              Take a look around
            </a>
          </div>
          <p className="hero-aside">Good plans. Great stories. Yours to make.</p>
        </div>
        <div
          className="hero-image"
          role="img"
          aria-label="A crowd gathered together at a live music event"
        >
          <div className="hero-image-shade" />
          <div className="photo-stamp">
            <span>GO WHERE</span>
            <span>THE NIGHT</span>
            <span>TAKES YOU</span>
          </div>
          <div className="hero-photo-caption">
            <span className="caption-line" />A little more out there
          </div>
        </div>
        <div className="hero-side-note" aria-hidden="true">
          GOOD THINGS HAPPEN OUT THERE
        </div>
      </section>

      <section className="experience-section" id="experiences" aria-labelledby="experience-heading">
        <div className="section-heading">
          <div>
            <h2 id="experience-heading">
              What sounds like <em>you?</em>
            </h2>
          </div>
          <p className="section-intro">
            Some nights call for a crowd. Others call for a candlelit corner. Start wherever you
            like.
          </p>
        </div>
        <div className="experience-list">
          {experiences.map((experience) => (
            <div className="experience-item" key={experience.name}>
              <span
                className="experience-photo"
                style={{ backgroundImage: `url('${experience.image}')` }}
                aria-hidden="true"
              />
              <span className="experience-name">{experience.name}</span>
              <span className="experience-note">{experience.note}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="how-section" id="how-it-works" aria-labelledby="how-heading">
        <div className="how-intro">
          <TicketCheck size={24} strokeWidth={1.5} aria-hidden="true" />
          <h2 id="how-heading">
            The good part is
            <br />
            <em>getting there.</em>
          </h2>
          <p>When something catches your eye, booking your place should be the easy bit.</p>
          <Link className="text-link" href="/register">
            Make an account <ArrowUpRight size={16} />
          </Link>
        </div>
        <ol className="how-steps">
          <li>
            <span>01</span>
            <div>
              <h3>Find your thing</h3>
              <p>Explore moments made for the way you like to spend your time.</p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <h3>Save your spot</h3>
              <p>Choose how many tickets you need and book in a few simple steps.</p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <h3>Make it a story</h3>
              <p>Your plans are set. The rest is up to the evening.</p>
            </div>
          </li>
        </ol>
      </section>

      <section className="closing-section">
        <p>There’s more to the city than your usual.</p>
        <h2>
          Go find your <em>something.</em>
        </h2>
        <Button render={<Link href="/register" />} className="closing-button">
          Let’s make plans <ArrowUpRight aria-hidden="true" />
        </Button>
        <Sparkles className="closing-spark" aria-hidden="true" />
      </section>

      <footer className="site-footer">
        <Link className="wordmark" href="/" aria-label="Events home">
          <span className="wordmark-icon" aria-hidden="true">
            e
          </span>{' '}
          events
        </Link>
        <span>Make room for a good time.</span>
        <div>
          <Link href="/login">Sign in</Link>
          <Link href="/register">Create an account</Link>
        </div>
      </footer>
    </main>
  );
}
