import { Icon } from '../../modules/core/components/Icon';
import { useLocation, useNavigate } from 'react-router-dom';
import { useT } from '@/modules/core/i18n/i18n';

export function BottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const t = useT();

  const item = (to: string, label: string, icon: string) => (
    <button type="button" className={pathname === to ? 'on' : ''} onClick={() => navigate(to, { viewTransition: true })}>
      <Icon name={icon} size={19} />
      <span>{label}</span>
    </button>
  );

  return (
    <nav className="bottomnav" aria-label={t('nav.primary')}>
      {item('/', t('nav.home'), 'house')}
      {item('/tasks', t('nav.myTasks'), 'circle-check')}
      {item('/notes', t('nav.notes'), 'notebook-pen')}
      {item('/notifications', t('nav.inbox'), 'inbox')}
      <button type="button">
        <Icon name="ellipsis" size={19} />
        <span>{t('nav.more')}</span>
      </button>
    </nav>
  );
}
