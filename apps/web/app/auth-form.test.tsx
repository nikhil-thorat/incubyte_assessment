import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const pushMock = vi.fn();
const refreshRouterMock = vi.fn();
const setUserMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshRouterMock }),
}));

vi.mock('@/components/auth-provider', () => ({
  useAuth: () => ({
    user: null,
    isLoading: false,
    refresh: vi.fn(),
    setUser: setUserMock,
    logout: vi.fn(),
  }),
}));

import AuthForm from './auth-form';

describe('registration form (2-step)', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('validates email and password in step 1 before advancing to step 2', async () => {
    const request = vi.spyOn(globalThis, 'fetch');
    render(<AuthForm mode="register" />);

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'not-an-email' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'short' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy();
    expect(screen.getByText('Use at least 8 characters.')).toBeTruthy();
    expect(screen.queryByLabelText('Full name')).toBeNull();
    expect(request).not.toHaveBeenCalled();
  });

  it('validates name and city in step 2 and creates an account', async () => {
    const onDraftChange = vi.fn();
    const createdUser = {
      id: '1',
      name: 'Alex Rivera',
      email: 'alex@example.com',
      city: 'Bangalore',
      role: 'user',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ user: createdUser }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    render(<AuthForm mode="register" onDraftChange={onDraftChange} />);

    // Step 1: Credentials
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'alex@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'a-good-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    // Step 2: Empty validation
    fireEvent.click(await screen.findByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Enter your name.')).toBeTruthy();
    expect(screen.getByText('Enter your city so we can recommend local events.')).toBeTruthy();

    // Fill Step 2 (using quick-pick city chip)
    fireEvent.change(screen.getByLabelText('Full name'), {
      target: { value: 'Alex Rivera' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Bangalore' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect((await screen.findByRole('status')).textContent).toContain(
      'Your account is ready. Opening conferences…',
    );
    expect(setUserMock).toHaveBeenCalledWith(createdUser);
    expect(pushMock).toHaveBeenCalledWith('/events');
    expect(onDraftChange).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Alex Rivera', city: 'Bangalore', step: 2 }),
    );
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/register'),
      expect.objectContaining({
        credentials: 'include',
        body: JSON.stringify({
          name: 'Alex Rivera',
          email: 'alex@example.com',
          city: 'Bangalore',
          password: 'a-good-password',
        }),
      }),
    );
  });

  it('shows a useful API error and keeps the form available', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'An account already uses this email.' } }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    render(<AuthForm mode="register" />);

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'alex@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'a-good-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    fireEvent.change(await screen.findByLabelText('Full name'), {
      target: { value: 'Alex Rivera' },
    });
    fireEvent.change(screen.getByLabelText('City'), {
      target: { value: 'Bangalore' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'An account already uses this email.',
    );
    await waitFor(() =>
      expect((screen.getByLabelText('Full name') as HTMLInputElement).disabled).toBe(false),
    );
  });
});

describe('login form', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('reveals the user pass details on login and redirects after a short pause', async () => {
    vi.useFakeTimers();
    const onDraftChange = vi.fn();
    const signedInUser = {
      id: 'user-99',
      name: 'Priya Menon',
      email: 'priya@example.com',
      city: 'Pune',
      role: 'user' as const,
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ user: signedInUser }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(<AuthForm mode="login" onDraftChange={onDraftChange} />);

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'priya@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'good-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await vi.waitFor(() => {
      expect(screen.getByRole('status').textContent).toContain('Welcome back, Priya Menon.');
    });

    expect(onDraftChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        id: 'user-99',
        name: 'Priya Menon',
        email: 'priya@example.com',
        city: 'Pune',
        completed: true,
      }),
    );
    expect(pushMock).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1800);
    expect(pushMock).toHaveBeenCalledWith('/events');
  });
});
