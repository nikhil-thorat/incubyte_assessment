import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import AuthForm from '../auth-form';

export const metadata: Metadata = {
  title: 'Create an account',
  description: 'Create an account and find your next favorite experience.',
};

export default function RegisterPage() {
  return (
    <main className="auth-page">
      <div className="auth-visual auth-visual-register">
        <Link className="wordmark wordmark-light" href="/">
          <span className="wordmark-icon" aria-hidden="true">
            e
          </span>{' '}
          events
        </Link>
        <div className="visual-caption">
          <p>The best stories start when you say yes.</p>
          <Link href="/login">
            Already one of us? Sign in <ArrowUpRight size={16} />
          </Link>
        </div>
        <span className="visual-credit">Find your people, somewhere out there</span>
      </div>
      <AuthForm mode="register" />
    </main>
  );
}
