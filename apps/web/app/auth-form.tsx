'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { POPULAR_CITIES, login, register } from '@/lib/auth';
import { useAuth } from '@/components/auth-provider';

type AuthMode = 'login' | 'register';
type FieldErrors = Partial<Record<'name' | 'email' | 'city' | 'password', string>>;

export interface AuthLiveDraft {
  id?: string;
  name: string;
  email: string;
  city: string;
  role?: 'user' | 'admin';
  step: 1 | 2;
  completed: boolean;
}

const LOGIN_REDIRECT_DELAY_MS = 1800;

interface AuthFormProps {
  mode: AuthMode;
  onDraftChange?: (draft: AuthLiveDraft) => void;
}

function validateStepOne(email: string, password: string, mode: AuthMode): FieldErrors {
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

function validateStepTwo(name: string, city: string): FieldErrors {
  const errors: FieldErrors = {};

  if (!name.trim()) {
    errors.name = 'Enter your name.';
  } else if (name.trim().length > 120) {
    errors.name = 'Name must be 120 characters or fewer.';
  }

  if (!city.trim()) {
    errors.city = 'Enter your city so we can recommend local events.';
  } else if (city.trim().length > 100) {
    errors.city = 'City must be 100 characters or fewer.';
  }

  return errors;
}

export default function AuthForm({ mode, onDraftChange }: AuthFormProps) {
  const isRegister = mode === 'register';
  const router = useRouter();
  const { setUser } = useAuth();
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState('');
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  function emitDraft(next: Partial<AuthLiveDraft>) {
    onDraftChange?.({
      id: next.id,
      name: next.name ?? name,
      email: next.email ?? email,
      city: next.city ?? city,
      role: next.role,
      step: next.step ?? step,
      completed: next.completed ?? Boolean(notice),
    });
  }

  function handleContinueStep() {
    setApiError('');
    const stepOneErrors = validateStepOne(email, password, mode);
    setErrors(stepOneErrors);
    if (Object.keys(stepOneErrors).length > 0) return;

    setStep(2);
    emitDraft({ step: 2 });
  }

  function handleBackStep() {
    setApiError('');
    setStep(1);
    emitDraft({ step: 1 });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice('');
    setApiError('');

    if (isRegister && step === 1) {
      handleContinueStep();
      return;
    }

    const nextErrors = isRegister
      ? { ...validateStepOne(email, password, mode), ...validateStepTwo(name, city) }
      : validateStepOne(email, password, mode);

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const user = isRegister
        ? await register({
            name: name.trim(),
            email: email.trim(),
            city: city.trim(),
            password,
          })
        : await login(email.trim(), password);
      setUser(user);
      setNotice(
        isRegister
          ? 'Account created.'
          : `Welcome back, ${user.name}. Opening events…`,
      );
      emitDraft({
        id: user.id,
        name: user.name,
        email: user.email,
        city: user.city,
        role: user.role,
        completed: true,
      });

      if (isRegister) {
        router.push('/events');
        router.refresh();
      } else {
        redirectTimerRef.current = setTimeout(() => {
          router.push('/events');
          router.refresh();
        }, LOGIN_REDIRECT_DELAY_MS);
      }
    } catch (cause) {
      setApiError(
        cause instanceof ApiError
          ? cause.message
          : 'We couldn’t reach the service. Check your connection and try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-panel" aria-labelledby="auth-heading">
      <div className="auth-heading-block">
        <h1 id="auth-heading">
          {isRegister
            ? step === 1
              ? 'Create your pass'
              : 'Personalize your pass'
            : 'Sign in'}
        </h1>
        <p>
          {isRegister
            ? step === 1
              ? 'Start with your email and a password.'
              : 'Add your name and city to complete your badge.'
            : 'Sign in to browse events and manage bookings.'}
        </p>
      </div>

      {isRegister && !notice && (
        <ol className="auth-stepper" aria-label="Registration steps">
          <li data-state={step === 1 ? 'current' : 'done'}>
            <span className="step-index">{step > 1 ? <Check size={12} aria-hidden="true" /> : '1'}</span>
            <span>Credentials</span>
          </li>
          <li data-state={step === 2 ? 'current' : 'upcoming'}>
            <span className="step-index">2</span>
            <span>Your pass</span>
          </li>
        </ol>
      )}

      {notice ? (
        <div className="auth-success" role="status">
          <span className="success-mark" aria-hidden="true">
            <Check size={16} />
          </span>
          <p>{isRegister ? 'Your account is ready. Opening conferences…' : notice}</p>
          <Link href="/events" className="text-action">
            Browse conferences <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {(!isRegister || step === 1) && (
            <>
              <div className="field-group">
                <label htmlFor="email">Email address</label>
                <input
                  autoComplete="email"
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@domain.com"
                  value={email}
                  onChange={(event) => {
                    const value = event.target.value;
                    setEmail(value);
                    setErrors((current) => ({ ...current, email: undefined }));
                    emitDraft({ email: value });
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
                    aria-describedby={
                      errors.password ? 'password-error' : isRegister ? 'password-hint' : undefined
                    }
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
                {isRegister && (
                  <span className="field-hint" id="password-hint">
                    At least 8 characters.
                  </span>
                )}
                {errors.password && (
                  <span className="field-error" id="password-error">
                    {errors.password}
                  </span>
                )}
              </div>
            </>
          )}

          {isRegister && step === 2 && (
            <>
              <div className="field-group">
                <label htmlFor="name">Full name</label>
                <input
                  autoComplete="name"
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Your full name"
                  value={name}
                  onChange={(event) => {
                    const value = event.target.value;
                    setName(value);
                    setErrors((current) => ({ ...current, name: undefined }));
                    emitDraft({ name: value });
                  }}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'name-error' : undefined}
                  required
                />
                {errors.name && (
                  <span className="field-error" id="name-error">
                    {errors.name}
                  </span>
                )}
              </div>

              <div className="field-group">
                <label htmlFor="city">City</label>
                <input
                  autoComplete="address-level2"
                  id="city"
                  list="register-city-options"
                  name="city"
                  type="text"
                  placeholder="e.g. Bangalore"
                  value={city}
                  onChange={(event) => {
                    const value = event.target.value;
                    setCity(value);
                    setErrors((current) => ({ ...current, city: undefined }));
                    emitDraft({ city: value });
                  }}
                  aria-invalid={Boolean(errors.city)}
                  aria-describedby={errors.city ? 'city-error' : 'city-hint'}
                  required
                />
                <datalist id="register-city-options">
                  {POPULAR_CITIES.map((option) => (
                    <option key={option} value={option} />
                  ))}
                </datalist>
                <div className="city-quick-picks" role="group" aria-label="Popular cities">
                  {POPULAR_CITIES.slice(0, 6).map((option) => (
                    <button
                      key={option}
                      type="button"
                      className="city-chip"
                      aria-pressed={city.trim().toLowerCase() === option.toLowerCase()}
                      onClick={() => {
                        setCity(option);
                        setErrors((current) => ({ ...current, city: undefined }));
                        emitDraft({ city: option });
                      }}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                <span className="field-hint" id="city-hint">
                  Highlights events in your city.
                </span>
                {errors.city && (
                  <span className="field-error" id="city-error">
                    {errors.city}
                  </span>
                )}
              </div>
            </>
          )}

          {apiError && (
            <p className="form-error" role="alert">
              {apiError}
            </p>
          )}

          {isRegister && step === 1 ? (
            <button className="auth-submit" type="submit">
              Continue <ArrowRight aria-hidden="true" size={17} />
            </button>
          ) : (
            <div className={isRegister ? 'auth-step-actions' : undefined}>
              {isRegister && (
                <button
                  type="button"
                  className="auth-back-button"
                  disabled={isSubmitting}
                  onClick={handleBackStep}
                >
                  <ArrowLeft size={16} aria-hidden="true" /> Back
                </button>
              )}
              <button className="auth-submit" type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <LoaderCircle className="animate-spin" aria-hidden="true" />{' '}
                    {isRegister ? 'Creating your account…' : 'Signing you in…'}
                  </>
                ) : (
                  <>
                    {isRegister ? 'Create account' : 'Sign in'}{' '}
                    <ArrowUpRight aria-hidden="true" size={17} />
                  </>
                )}
              </button>
            </div>
          )}

          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : 'New to Event++?'}{' '}
            <Link href={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </form>
      )}
    </section>
  );
}
