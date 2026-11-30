import { LOCALES, useI18n, useT, type Locale } from '@/modules/core/i18n/i18n';
import { usePetStore } from '@/modules/pet/states/pet-store';
import { ThemeCards } from './ThemeCards';

function CompanionSetting() {
  const t = useT();
  const visibility = usePetStore(state => state.visibility);
  const setVisibility = usePetStore(state => state.setVisibility);

  return (
    <div className="sblock">
      <h2>{t('appearance.companion')}</h2>
      <p className="muted">{t('appearance.companionLead')}</p>
      <label className="row" style={{ gap: 10, marginTop: 12 }}>
        <input
          className="check"
          type="checkbox"
          checked={visibility !== 'hidden'}
          onChange={event => setVisibility(event.target.checked ? 'shown' : 'hidden')}
        />
        {t('appearance.companionShow')}
      </label>
    </div>
  );
}

const LANGUAGE_NAMES: Record<Locale, string> = { es: 'Español', en: 'English' };

function LanguageSetting() {
  const t = useT();
  const locale = useI18n(state => state.locale);
  const setLocale = useI18n(state => state.setLocale);

  return (
    <div className="sblock">
      <h2 id="language-heading">{t('settings.language')}</h2>
      <p className="muted">{t('settings.languageLead')}</p>
      <div className="lang-options" role="radiogroup" aria-labelledby="language-heading">
        {LOCALES.map(option => (
          <label key={option} className={`lang-option ${option === locale ? 'on' : ''}`.trim()} lang={option}>
            <input type="radio" name="language" value={option} checked={option === locale} onChange={() => setLocale(option)} />
            <span className="lang-code">{option.toUpperCase()}</span>
            <span>{LANGUAGE_NAMES[option]}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export function AppearanceSection() {
  const t = useT();

  return (
    <>
      <h1>{t('appearance.title')}</h1>
      <p className="lead">{t('appearance.lead')}</p>
      <div className="sblock" style={{ marginTop: 0 }}>
        <h2>{t('appearance.theme')}</h2>
        <ThemeCards />
      </div>
      <LanguageSetting />
      <CompanionSetting />
    </>
  );
}
