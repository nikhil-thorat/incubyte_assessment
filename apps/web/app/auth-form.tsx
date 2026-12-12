'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Check, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

type AuthMode = 'login' | 'register';
type FieldErrors = Partial<Record<'email' | 'password', string>>;

interface AuthFormProps {
  mode: AuthMode;
}

interface AuthResponse {
  error?: { message?: string };
}

const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

function validate(email: string, password: string, mode: AuthMode): FieldErrors {
  const errors: FieldErrors = {};

  if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
    errors.email = 'Enter a valid email address.';
  }

  if (mode === 'register' && password.length < 8) {
    errors.password = 'Use at least 8 characters.';
  } else if (!password) {
    errors.password = 'Enter your password.';
  } else if (password.length > 128) {
    errors.password = 'Password must be 128 characters or fewer.';
  }

  return errors;
}

export default function AuthForm({ mode }: AuthFormProps) {
  const isRegister = mode === 'register';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState('');
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice('');
    setApiError('');

    const nextErrors = validate(email, password, mode);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`${apiBase}/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const result = (await response.json()) as AuthResponse;

      if (!response.ok) {
        setApiError(
          result.error?.message ?? 'We couldn’t complete that request. Please try again.',
        );
        return;
      }

      setNotice(
        isRegister
          ? 'Your account is ready. Here’s to a night worth remembering.'
          : 'You’re signed in. Your next great night out starts here.',
      );
    } catch {
      setApiError('We couldn’t reach the service. Check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-panel" aria-labelledby="auth-heading">
      <Link href="/" className="auth-back-link">
        <ArrowLeft size={15} aria-hidden="true" /> Back to home
      </Link>

      <div className="auth-heading-block">
        <h1 id="auth-heading">{isRegister ? 'A little more living.' : 'Good to have you back.'}</h1>
        <p>
          {isRegister
            ? 'Create an account and make room for something memorable.'
            : 'Sign in and get back to making plans.'}
        </p>
      </div>

      {notice ? (
        <div className="auth-success" role="status">
          <span className="success-mark" aria-hidden="true">
            <Check size={16} />
          </span>
          <p>{notice}</p>
          <Link href="/" className="text-link">
            Return to the home page <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="field-group">
            <label htmlFor="email">Email address</label>
            <input
              autoComplete="email"
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setErrors((current) => ({ ...current, email: undefined }));
              }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'email-error' : undefined}
              required
            />
            {errors.email && (
              <span className="field-error" id="email-error">
                {errors.email}
              </span>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="password">Password</label>
            <div className="password-field">
              <input
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setErrors((current) => ({ ...current, password: undefined }));
                }}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'password-error' : 'password-hint'}
                required
              />
              <button
                className="password-toggle"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <span className="field-hint" id="password-hint">
              {isRegister ? 'At least 8 characters.' : 'Enter the password for your account.'}
            </span>
            {errors.password && (
              <span className="field-error" id="password-error">
                {errors.password}
              </span>
            )}
          </div>

          {apiError && (
            <p className="form-error" role="alert">
              {apiError}
            </p>
          )}

          <Button className="auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <LoaderCircle className="animate-spin" aria-hidden="true" />{' '}
                {isRegister ? 'Creating your account…' : 'Signing you in…'}
              </>
            ) : (
              <>
                {isRegister ? 'Create account' : 'Sign in'} <ArrowUpRight aria-hidden="true" />
              </>
            )}
          </Button>

          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : 'New around here?'}{' '}
            <Link href={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </form>
      )}
      <p className="auth-footnote">A good plan is closer than you think.</p>
    </section>
  );
}
