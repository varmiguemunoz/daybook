import { useT } from '@/modules/core/i18n/i18n';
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
      <CompanionSetting />
    </>
  );
}
