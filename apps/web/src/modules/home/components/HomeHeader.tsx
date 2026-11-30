import { Icon } from '@/modules/core/components/Icon';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';
import { formatLongDate, formatTime, hourNow, today } from '@/modules/core/utils/dates';
import { useClock } from '../hooks/use-clock';
import type { InsightScope as Scope } from '@daybook/domain';

interface Props {
  name: string;
  workspace: string;
  scope: Scope;
  onScope: (scope: Scope) => void;
  onInvite?: () => void;
  onNewTask: () => void;
}

function greetingKey(hour: number): MessageKey {
  if (hour < 12) return 'home.greetingMorning';
  if (hour < 19) return 'home.greetingAfternoon';
  return 'home.greetingEvening';
}

function ScopeSwitch({ scope, onScope }: Pick<Props, 'scope' | 'onScope'>) {
  return (
    <div className="seg" role="group" aria-label={translate('home.scopeLabel')}>
      {(['me', 'team'] as const).map(value => (
        <button key={value} type="button" className={scope === value ? 'on' : ''} aria-pressed={scope === value} onClick={() => onScope(value)}>
          {translate(value === 'me' ? 'home.scopeMe' : 'home.scopeTeam')}
        </button>
      ))}
    </div>
  );
}

export function HomeHeader({ name, workspace, scope, onScope, onInvite, onNewTask }: Props) {
  const now = useClock();

  return (
    <header className="home-head">
      <div className="home-hello">
        <p className="home-clock numeral">
          <time dateTime={now.toISOString()}>
            {formatLongDate(today())} · {formatTime(now.getTime())}
          </time>
        </p>
        <h1 className="display ph-title">{translate(greetingKey(hourNow()), { name: name.split(' ')[0] ?? name })}</h1>
        <p className="home-lead">{translate('home.subtitle', { workspace })}</p>
      </div>
      <div className="home-actions">
        <ScopeSwitch scope={scope} onScope={onScope} />
        {onInvite && (
          <button className="btn btn-secondary hide-m" type="button" onClick={onInvite}>
            <Icon name="user-plus" size={14} />
            {translate('home.invite')}
          </button>
        )}
        <button className="btn btn-primary" type="button" onClick={onNewTask}>
          <Icon name="plus" size={14} />
          {translate('home.newTask')}
        </button>
      </div>
    </header>
  );
}
