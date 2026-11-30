import { useNavigate } from 'react-router-dom';
import { Icon } from '../../core/components/Icon';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';

const MODES: Array<{ to: string; labelKey: MessageKey; icon: string }> = [
  { to: '/tasks', labelKey: 'views.list', icon: 'list' },
  { to: '/board', labelKey: 'views.board', icon: 'square-kanban' },
  { to: '/table', labelKey: 'views.table', icon: 'table-2' },
];

export function ViewModeSwitch({ active }: { active: string }) {
  const navigate = useNavigate();

  return (
    <div className="seg">
      {MODES.map(mode => (
        <button key={mode.to} type="button" className={active === mode.to ? 'on' : ''} aria-pressed={active === mode.to} onClick={() => navigate(mode.to, { viewTransition: true })}>
          <Icon name={mode.icon} size={13} />
          <span className="hide-m">{translate(mode.labelKey)}</span>
        </button>
      ))}
    </div>
  );
}
