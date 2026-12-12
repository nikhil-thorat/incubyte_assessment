import type { Metadata } from 'next';
import AdminUsers from './admin-users';

export const instant = false;

export const metadata: Metadata = {
  title: 'Users',
};

export default function AdminUsersPage() {
  return <AdminUsers />;
}
