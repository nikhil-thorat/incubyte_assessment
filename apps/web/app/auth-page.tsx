import Image from 'next/image';
import AuthForm from './auth-form';
import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register';

  return (
    <main className="auth-page">
      <SiteHeader active={mode === 'login' ? 'login' : 'register'} />
      <div className="auth-layout">
        <aside className="auth-visual">
          <Image
            src={isRegister ? '/images/live-gathering.jpg' : '/images/community-gathering.jpg'}
            alt={isRegister ? 'A crowd sharing the energy of a live show.' : 'Friends smiling together at a community gathering.'}
            fill
            priority
            sizes="(max-width: 800px) 100vw, 50vw"
          />
          <div className="auth-visual-shade" />
          <div className="auth-visual-copy">
            <h2>{isRegister ? 'There’s a place for you out there.' : 'Good to have you back.'}</h2>
            <p>{isRegister ? 'Find a plan. Find your people.' : 'Your next shared plan is a few clicks away.'}</p>
          </div>
        </aside>
        <AuthForm mode={mode} />
      </div>
      <SiteFooter />
    </main>
  );
}
