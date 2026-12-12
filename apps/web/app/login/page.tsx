import type { Metadata } from 'next';
import AuthPage from '../auth-page';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to discover events and make plans with your community.',
};

export default function LoginPage() {
  return <AuthPage mode="login" />;
}
