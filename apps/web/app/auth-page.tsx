'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import BrandMark from '@/components/brand-mark';
import { CredentialBadge, deriveCityCode } from '@/components/hero-badge';
import AuthForm, { type AuthLiveDraft } from './auth-form';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register';
  const [draft, setDraft] = useState<AuthLiveDraft>({
    name: '',
    email: '',
    city: '',
    step: 1,
    completed: false,
  });

  const liveCity = draft.city.trim() || (isRegister ? 'Your city' : 'Across India');
  const cityCode = deriveCityCode(draft.city.trim() || undefined);
  const liveName = isRegister
    ? draft.name.trim() || 'Your Name'
    : draft.email.trim()
      ? draft.email.trim().split('@')[0] || 'Welcome back'
      : 'Welcome back';
  const liveEmail = draft.email.trim() || 'you@domain.com';

  const statusText = draft.completed
    ? 'Pass active'
    : isRegister
      ? draft.step === 1
        ? 'Step 1/2 · Credentials'
        : draft.name.trim() && draft.city.trim()
          ? 'Ready to issue'
          : 'Step 2/2 · Printing pass'
      : 'Member sign-in';

  return (
    <main className="auth-fullscreen">
      <section className="auth-stage" aria-label="Live attendee pass preview">
        <div className="auth-stage-top">
          <Link className="event-wordmark" href="/" aria-label="Event++ home">
            <BrandMark />
            <span>
              Event<span className="wordmark-plus">++</span>
            </span>
          </Link>
          <Link className="auth-home-link" href="/">
            <ArrowLeft size={15} aria-hidden="true" /> Home
          </Link>
        </div>

        <div className="auth-stage-badge">
          <CredentialBadge
            name={liveName}
            email={liveEmail}
            city={liveCity}
            tier={isRegister ? 'Attendee pass' : 'Member access'}
            status={statusText}
            access="Conferences · Workshops"
            serial={isRegister ? `EP / 2026 / ${cityCode} / NEW` : 'EP / MEMBER / INDIA'}
            kindLabel={isRegister ? 'Live pass preview' : 'Event++ credential'}
            highlightField={
              draft.completed
                ? 'done'
                : isRegister
                  ? draft.step === 1
                    ? 'credentials'
                    : 'profile'
                  : 'credentials'
            }
            compact
          />
          <p className="auth-stage-note">
            {isRegister
              ? draft.step === 1
                ? 'Watch your Event++ pass come together as you set up your account.'
                : 'Your name and city personalize your pass and local event recommendations.'
              : 'Your seats, passes, and cancellations stay synced to your Event++ account.'}
          </p>
        </div>
      </section>

      <div className="auth-form-column">
        <div className="auth-mobile-brand">
          <Link className="event-wordmark auth-wordmark-dark" href="/" aria-label="Event++ home">
            <BrandMark />
            <span>
              Event<span className="wordmark-plus">++</span>
            </span>
          </Link>
        </div>
        <AuthForm mode={mode} onDraftChange={setDraft} />
      </div>
    </main>
  );
}
