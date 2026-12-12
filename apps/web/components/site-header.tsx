import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

type ActivePage = 'explore' | 'login' | 'register';

export default function SiteHeader({ active }: { active?: ActivePage }) {
  return (
    <header className="site-header">
      <Link className="event-wordmark" href="/" aria-label="Events home">
        <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
        <span>Events</span>
      </Link>
      <nav aria-label="Main navigation">
        <Link href="/events" aria-current={active === 'explore' ? 'page' : undefined}>Explore</Link>
        <Link href="/login" aria-current={active === 'login' ? 'page' : undefined}>Sign in</Link>
      </nav>
      <Link className="header-action" href="/register" aria-current={active === 'register' ? 'page' : undefined}>
        Join the community <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    </header>
  );
}
