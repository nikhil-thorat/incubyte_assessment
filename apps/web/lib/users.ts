import { apiFetch } from './api';
import type { User, UserRole } from './auth';

export interface AdminUser extends User {
  bookingCount: number;
}

export interface UpdateAdminUserInput {
  name: string;
  city: string;
  role: UserRole;
}

export async function listUsers(): Promise<AdminUser[]> {
  const body = await apiFetch<{ users: AdminUser[] }>('/api/users');
  return body.users ?? [];
}

export async function updateUser(id: string, input: UpdateAdminUserInput): Promise<User> {
  const body = await apiFetch<{ user: User }>(`/api/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return body.user;
}

export async function deleteUser(id: string): Promise<void> {
  await apiFetch<void>(`/api/users/${id}`, { method: 'DELETE' });
}
