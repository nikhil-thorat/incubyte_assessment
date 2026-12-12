import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import AuthForm from '../auth-form';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to your event account.',
};

export default function LoginPage() {
  return (
    <main className="auth-page">
      <div className="auth-visual auth-visual-login">
        <Link className="wordmark wordmark-light" href="/">
          <span className="wordmark-icon" aria-hidden="true">
            e
          </span>{' '}
          events
        </Link>
        <div className="visual-caption">
          <p>Make space for a little wonder.</p>
          <Link href="/register">
            Start with an account <ArrowUpRight size={16} />
          </Link>
        </div>
        <span className="visual-credit">A city full of possibilities</span>
      </div>
      <AuthForm mode="login" />
    </main>
  );
}
