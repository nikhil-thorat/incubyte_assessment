import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AdminUser } from '@/lib/users';
import AdminUsers from './admin-users';

const currentAdmin = {
  id: 'admin-1',
  name: 'Site Admin',
  email: 'admin@example.com',
  city: 'Bangalore',
  role: 'admin' as const,
  createdAt: '2026-01-01T00:00:00.000Z',
};

vi.mock('@/components/auth-provider', () => ({
  useOptionalAuth: () => ({
    user: currentAdmin,
    isLoading: false,
    refresh: vi.fn(),
    setUser: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock('@/lib/users', () => ({
  listUsers: vi.fn(),
  updateUser: vi.fn(),
  deleteUser: vi.fn(),
}));

import { deleteUser, listUsers, updateUser } from '@/lib/users';

const members: AdminUser[] = [
  { ...currentAdmin, bookingCount: 0 },
  {
    id: 'user-2',
    name: 'Meera Rao',
    email: 'meera@example.com',
    city: 'Hyderabad',
    role: 'user',
    createdAt: '2026-02-10T00:00:00.000Z',
    bookingCount: 0,
  },
];

describe('admin users management', () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
    vi.restoreAllMocks();
  });

  it('lists users, supports search and role filter, and prevents deleting self', async () => {
    vi.mocked(listUsers).mockResolvedValue(members);
    render(<AdminUsers />);

    expect(await screen.findByText('Meera Rao')).toBeTruthy();
    expect(screen.getByText('Site Admin')).toBeTruthy();

    const deleteButtons = screen.getAllByRole('button', { name: 'Delete' });
    expect((deleteButtons[0] as HTMLButtonElement).disabled).toBe(true);
    expect((deleteButtons[1] as HTMLButtonElement).disabled).toBe(false);

    fireEvent.change(screen.getByLabelText('Filter by role'), { target: { value: 'user' } });
    expect(screen.queryByText('Site Admin')).toBeNull();
    expect(screen.getByText('Meera Rao')).toBeTruthy();
  });

  it('edits and deletes a user cleanly', async () => {
    vi.mocked(listUsers).mockResolvedValue(members);
    vi.mocked(updateUser).mockResolvedValue({
      ...members[1]!,
      name: 'Meera Nair',
      city: 'Pune',
      role: 'admin',
    });
    vi.mocked(deleteUser).mockResolvedValue(undefined);
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(<AdminUsers />);
    await screen.findByText('Meera Rao');

    const editButtons = screen.getAllByRole('button', { name: 'Edit' });
    fireEvent.click(editButtons[1] as HTMLButtonElement);

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Meera Nair' } });
    fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Pune' } });
    fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'admin' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() =>
      expect(updateUser).toHaveBeenCalledWith('user-2', {
        name: 'Meera Nair',
        city: 'Pune',
        role: 'admin',
      }),
    );
    expect(await screen.findByText('Meera Nair')).toBeTruthy();

    const deleteButtons = screen.getAllByRole('button', { name: 'Delete' });
    fireEvent.click(deleteButtons[1] as HTMLButtonElement);

    await waitFor(() => expect(deleteUser).toHaveBeenCalledWith('user-2'));
    expect(screen.queryByText('Meera Nair')).toBeNull();
  });
});
