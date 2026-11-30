import { ClerkLoading, SignIn, SignUp } from '@clerk/react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Brand } from '@/modules/core/components/Brand';
import { Icon } from '@/modules/core/components/Icon';
import { LOCALES, useI18n, useT, type Locale } from '@/modules/core/i18n/i18n';
import { Pet } from '@/modules/pet/components/Pet';

const CLERK_APPEARANCE = {
  elements: {
    rootBox: 'auth-clerk',
    cardBox: 'auth-card',
  },
};

function LanguageSwitch() {
  const t = useT();
  const locale = useI18n(state => state.locale);
  const setLocale = useI18n(state => state.setLocale);

  return (
    <div className="auth-lang" role="group" aria-label={t('auth.language')}>
      {LOCALES.map((option: Locale) => (
        <button key={option} type="button" aria-pressed={option === locale} onClick={() => setLocale(option)} lang={option}>
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function CardSkeleton() {
  const t = useT();

  return (
    <div className="auth-card auth-card-skel" role="status" aria-label={t('auth.loading')}>
      <span className="skel skel-title" />
      <span className="skel skel-line" />
      <span className="skel skel-btn" />
      <span className="skel skel-btn" />
      <span className="skel skel-input" />
      <span className="skel skel-cta" />
    </div>
  );
}

function Reasons() {
  const t = useT();

  return (
    <ul className="auth-reasons" aria-label={t('auth.reasonsLabel')}>
      <li>
        <Icon name="notebook-pen" size={15} />
        {t('auth.reasonNotes')}
      </li>
      <li>
        <span className="auth-live" aria-hidden="true" />
        {t('auth.reasonLive')}
      </li>
      <li>
        <Icon name="bot" size={15} />
        {t('auth.reasonClaude')}
      </li>
    </ul>
  );
}

function Twinkles() {
  return (
    <div className="auth-twinkles" aria-hidden="true">
      <span style={{ top: '18%', left: '14%' }} />
      <span style={{ top: '30%', right: '18%', animationDelay: '-2.2s' }} />
      <span style={{ bottom: '22%', left: '24%', animationDelay: '-4.1s' }} />
      <span style={{ bottom: '34%', right: '11%', animationDelay: '-1.3s' }} />
    </div>
  );
}

export function AuthPage() {
  const t = useT();

  return (
    <div className="auth sky">
      <Twinkles />
      <header className="auth-top">
        <Brand />
        <LanguageSwitch />
      </header>
      <main className="auth-c">
        <div className="auth-intro">
          <h1 className="display auth-title">{t('auth.title')}</h1>
          <p className="auth-lead">
            {t('auth.lead')} <span className="auth-free">{t('auth.free')}</span>
          </p>
        </div>
        <div className="auth-panel">
          <ClerkLoading>
            <CardSkeleton />
          </ClerkLoading>
          <Routes>
            <Route path="sign-in/*" element={<SignIn routing="path" path="/auth/sign-in" appearance={CLERK_APPEARANCE} />} />
            <Route path="sign-up/*" element={<SignUp routing="path" path="/auth/sign-up" appearance={CLERK_APPEARANCE} />} />
            <Route path="*" element={<Navigate to="/auth/sign-in" replace />} />
          </Routes>
        </div>
        <Reasons />
      </main>
      <Pet invite />
    </div>
  );
}
