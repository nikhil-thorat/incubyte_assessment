'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';
import { useAuth } from '@/components/auth-provider';

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="page-shell admin-gate">
        <SiteHeader active="admin" />
        <p role="status">Checking admin access…</p>
      </main>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <main className="page-shell admin-gate">
        <SiteHeader active="admin" />
        <section className="admin-access-message" aria-labelledby="admin-access-title">
          <h1 id="admin-access-title">Admin access required</h1>
          <p>{user ? 'This workspace is limited to event organizers.' : 'Sign in with an admin account to manage the event calendar.'}</p>
          <Link className="button-primary" href={user ? '/' : '/login'}>
            {user ? 'Return home' : 'Sign in'}
          </Link>
        </section>
        <SiteFooter />
      </main>
    );
  }

  return (
    <main className="page-shell admin-app">
      <SiteHeader active="admin" />
      <div className="admin-workbench">
        <aside className="admin-sidebar" aria-label="Admin workspace">
          <p>Event operations</p>
          <nav aria-label="Admin sections">
            <Link href="/admin" aria-current={pathname === '/admin' ? 'page' : undefined}>
              Overview
            </Link>
            <Link href="/admin/events" aria-current={pathname.startsWith('/admin/events') ? 'page' : undefined}>
              Events
            </Link>
            <Link href="/bookings">My bookings</Link>
          </nav>
        </aside>
        <section className="admin-content">{children}</section>
      </div>
      <SiteFooter />
    </main>
  );
}
