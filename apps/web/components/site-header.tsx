'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, LogOut } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';

type ActivePage = 'explore' | 'bookings' | 'admin' | 'login' | 'register' | 'about';

export default function SiteHeader({ active }: { active?: ActivePage }) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push('/');
    router.refresh();
  }

  return (
    <header className="site-header">
      <Link className="event-wordmark" href="/" aria-label="Event++ home">
        <span>
          Event<span className="wordmark-plus">++</span>
        </span>
      </Link>

      {user && (
        <nav aria-label="Primary">
          <Link href="/events" aria-current={active === 'explore' ? 'page' : undefined}>
            Explore
          </Link>
          <Link href="/bookings" aria-current={active === 'bookings' ? 'page' : undefined}>
            My bookings
          </Link>
          {user.role === 'admin' && (
            <Link href="/admin" aria-current={active === 'admin' ? 'page' : undefined}>
              Admin
            </Link>
          )}
        </nav>
      )}

      <div className="header-actions">
        {isLoading ? (
          <span className="header-muted">Checking session…</span>
        ) : user ? (
          <button className="header-ghost" type="button" onClick={() => void handleLogout()}>
            <LogOut size={14} aria-hidden="true" /> Sign out
          </button>
        ) : (
          <>
            <Link
              href="/login"
              className="header-ghost"
              aria-current={active === 'login' ? 'page' : undefined}
            >
              Sign in
            </Link>
            <Link
              className="header-action"
              href="/register"
              aria-current={active === 'register' ? 'page' : undefined}
            >
              Get your badge <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
