'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { CredentialBadge, deriveCityCode } from '@/components/hero-badge';
import AuthForm, { type AuthLiveDraft } from './auth-form';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register';
  const [draft, setDraft] = useState<AuthLiveDraft>({
    id: '',
    name: '',
    email: '',
    city: '',
    role: 'user',
    step: 1,
    completed: false,
  });

  const liveCity = isRegister
    ? draft.city.trim() || 'Your city'
    : draft.completed
      ? draft.city.trim() || 'India'
      : '—';
  const cityCode = deriveCityCode(draft.city.trim() || undefined);
  const liveName = isRegister
    ? draft.name.trim() || 'Developer'
    : draft.completed
      ? draft.name.trim() || 'Member'
      : 'Event++ Pass';
  const liveEmail = isRegister
    ? draft.email.trim() || 'you@domain.com'
    : draft.completed
      ? draft.email.trim()
      : '';
  const liveTier = draft.completed
    ? draft.role === 'admin'
      ? 'Organizer'
      : 'Attendee'
    : isRegister
      ? 'Attendee'
      : 'Member';
  const liveSerial = draft.completed && draft.id
    ? `EP · ${cityCode} · ${draft.id.slice(0, 4).toUpperCase()}`
    : isRegister
      ? `EP · ${cityCode} · 2026`
      : 'EP · IND · 2026';

  const statusText = draft.completed
    ? 'Verified'
    : isRegister
      ? draft.step === 1
        ? 'Step 1 of 2'
        : draft.name.trim() && draft.city.trim()
          ? 'Ready to issue'
          : 'Step 2 of 2'
      : 'Awaiting sign-in';

  return (
    <main className="auth-fullscreen">
      <section className="auth-stage" aria-label="Live attendee pass preview">
        <div className="auth-stage-top">
          <Link className="event-wordmark" href="/" aria-label="Event++ home">
            <span>
              Event<span className="wordmark-plus">++</span>
            </span>
          </Link>
          <Link className="auth-home-link" href="/">
            <ArrowLeft size={14} aria-hidden="true" /> Home
          </Link>
        </div>

        <div className="auth-stage-badge">
          <CredentialBadge
            name={liveName}
            email={liveEmail}
            city={liveCity}
            tier={liveTier}
            status={statusText}
            serial={liveSerial}
            mutedName={!isRegister && !draft.completed}
            highlightField={
              draft.completed
                ? 'done'
                : isRegister
                  ? draft.step === 1
                    ? 'credentials'
                    : 'profile'
                  : null
            }
            compact
          />
          <p className="auth-stage-note">
            {isRegister
              ? draft.step === 1
                ? 'Your pass updates live as you set up your account.'
                : 'Add your name and city to finish your pass.'
              : draft.completed
                ? `Welcome back, ${liveName}. Taking you to events…`
                : 'Sign in to load your Event++ pass.'}
          </p>
        </div>
      </section>

      <div className="auth-form-column">
        <div className="auth-mobile-brand">
          <Link className="event-wordmark" href="/" aria-label="Event++ home">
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
