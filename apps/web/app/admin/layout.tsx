import type { ReactNode } from 'react';
import AdminShell from './admin-shell';

export const metadata = {
  title: 'Admin',
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
