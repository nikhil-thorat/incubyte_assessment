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

describe('registration form', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('requires a valid email and a password with at least eight characters', async () => {
    const request = vi.spyOn(globalThis, 'fetch');
    render(<AuthForm mode="register" />);

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'not-an-email' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'short' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy();
    expect(screen.getByText('Use at least 8 characters.')).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
  });

  it('creates an account and shows a clear success state', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ user: { id: '1', email: 'alex@example.com' } }), {
        status: 201,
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
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect((await screen.findByRole('status')).textContent).toContain(
      'Your account is ready. Opening conferences…',
    );
    expect(setUserMock).toHaveBeenCalledWith({ id: '1', email: 'alex@example.com' });
    expect(pushMock).toHaveBeenCalledWith('/events');
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/register'),
      expect.objectContaining({ credentials: 'include' }),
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
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'An account already uses this email.',
    );
    await waitFor(() =>
      expect((screen.getByLabelText('Email address') as HTMLInputElement).disabled).toBe(false),
    );
  });
});
