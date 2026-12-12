import type { Metadata } from 'next';
import AuthPage from '../auth-page';

export const metadata: Metadata = {
  title: 'Join the community',
  description: 'Create an account to find events and people to enjoy them with.',
};

export default function RegisterPage() {
  return <AuthPage mode="register" />;
}
