import type { Metadata } from 'next';
import Link from 'next/link';
import AuthForm from '../auth-form';

export const metadata: Metadata = {
  title: 'Create account',
  description: 'Create an account to browse and book events.',
};

export default function RegisterPage() {
  return (
    <main className="auth-page">
      <header className="auth-masthead">
        <Link className="event-wordmark" href="/" aria-label="Events home">
          <span className="brand-ticket" aria-hidden="true" />
          <span>Events</span>
        </Link>
        <Link href="/events">Browse events</Link>
      </header>
      <AuthForm mode="register" />
    </main>
  );
}
