import { apiFetch } from './api';

export type UserRole = 'user' | 'admin';

export const POPULAR_CITIES = [
  'Bangalore',
  'Hyderabad',
  'Chennai',
  'Pune',
  'Mumbai',
  'Delhi NCR',
  'Kolkata',
  'Ahmedabad',
] as const;

export interface User {
  id: string;
  name: string;
  email: string;
  city: string;
  role: UserRole;
  createdAt: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  city: string;
  password: string;
}

export async function getMe(): Promise<User | null> {
  try {
    const body = await apiFetch<{ user: User }>('/api/auth/me');
    return body.user;
  } catch (error) {
    if (error instanceof Error && 'status' in error && (error as { status: number }).status === 401) {
      return null;
    }
    throw error;
  }
}

export async function login(email: string, password: string): Promise<User> {
  const body = await apiFetch<{ user: User }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return body.user;
}

export async function register(input: RegisterInput): Promise<User> {
  const body = await apiFetch<{ user: User }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return body.user;
}

export async function logout(): Promise<void> {
  await apiFetch<void>('/api/auth/logout', { method: 'POST' });
}
