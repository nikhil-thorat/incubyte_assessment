import SiteFooter from '@/components/site-footer';
import SiteHeader from '@/components/site-header';
import AuthForm from './auth-form';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  return (
    <main className="page-shell auth-page">
      <SiteHeader active={mode} />
      <div className="auth-layout">
        <aside className="auth-visual" aria-hidden="true">
          <article className="conference-badge">
            <div className="badge-topline">
              <span className="badge-org">Event++ / attendee</span>
              <span className="badge-mark">E<span>++</span></span>
            </div>
            <p className="badge-event-kind">Developer gathering</p>
            <h2 className="badge-name">{mode === 'register' ? <>Your next<br />room awaits</> : <>Welcome<br />back</>}</h2>
            <p className="badge-role">{mode === 'register' ? 'Create your pass' : 'Member access'}</p>
            <div className="badge-meta">
              <span><small>ACCESS</small> In person</span>
              <span><small>STATUS</small> Ready when you are</span>
            </div>
            <div className="badge-code"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
            <p className="badge-number">EP / MEMBER / INDIA</p>
          </article>
        </aside>
        <AuthForm mode={mode} />
      </div>
      <SiteFooter />
    </main>
  );
}
