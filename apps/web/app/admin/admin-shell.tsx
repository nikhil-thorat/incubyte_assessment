'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  LayoutDashboard,
  MapPin,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';
import { useAuth } from '@/components/auth-provider';

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="page-shell admin-app admin-gate">
        <SiteHeader active="admin" />
        <div className="page-body">
          <p className="featured-state" role="status">
            Checking admin access…
          </p>
        </div>
        <SiteFooter />
      </main>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <main className="page-shell admin-app admin-gate">
        <SiteHeader active="admin" />
        <div className="page-body">
          <section className="admin-access-message" aria-labelledby="admin-access-title">
            <span className="admin-access-icon" aria-hidden="true">
              <ShieldCheck size={22} />
            </span>
            <h1 id="admin-access-title">Admin access required</h1>
            <p>
              {user
                ? 'This workspace is limited to Event++ organizers and administrators.'
                : 'Sign in with an admin account to manage events, inventory, and members.'}
            </p>
            <Link className="button-primary" href={user ? '/' : '/login'}>
              {user ? 'Return home' : 'Sign in'}
            </Link>
          </section>
        </div>
        <SiteFooter />
      </main>
    );
  }

  return (
    <main className="page-shell admin-app">
      <SiteHeader active="admin" />
      <div className="page-body">
        <div className="admin-workbench">
          <aside className="admin-sidebar" aria-label="Admin workspace">
            <div className="admin-identity">
              <div className="admin-identity-top">
                <span className="admin-role-chip">
                  <ShieldCheck size={12} aria-hidden="true" /> Admin
                </span>
              </div>
              <strong>{user.name}</strong>
              <span className="admin-identity-meta">
                <MapPin size={12} aria-hidden="true" /> {user.city}
              </span>
            </div>

            <nav className="admin-nav" aria-label="Admin sections">
              <Link href="/admin" aria-current={pathname === '/admin' ? 'page' : undefined}>
                <LayoutDashboard size={16} aria-hidden="true" />
                Overview
              </Link>
              <Link
                href="/admin/events"
                aria-current={pathname.startsWith('/admin/events') ? 'page' : undefined}
              >
                <CalendarDays size={16} aria-hidden="true" />
                Events
              </Link>
              <Link
                href="/admin/users"
                aria-current={pathname.startsWith('/admin/users') ? 'page' : undefined}
              >
                <Users size={16} aria-hidden="true" />
                Users
              </Link>
            </nav>

            <div className="admin-nav-secondary">
              <p>Shortcuts</p>
              <Link href="/bookings">
                <Ticket size={15} aria-hidden="true" />
                My bookings
              </Link>
              <Link href="/events">
                <ArrowUpRight size={15} aria-hidden="true" />
                Live catalog
              </Link>
            </div>
          </aside>
          <section className="admin-content">{children}</section>
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
