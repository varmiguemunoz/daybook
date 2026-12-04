import { Icon } from '@/modules/core/components/Icon';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';

interface Entry {
  key: string;
  icon: string;
}

const GROUPS: Array<[MessageKey, Entry[]]> = [
  [
    'settings.groupGeneral',
    [
      { key: 'workspace', icon: 'building-2' },
      { key: 'appearance', icon: 'palette' },
      { key: 'desktop', icon: 'download' },
    ],
  ],
  [
    'settings.groupWorkspace',
    [
      { key: 'members', icon: 'users' },
      { key: 'teams', icon: 'users-round' },
      { key: 'labels', icon: 'tag' },
      { key: 'permissions', icon: 'shield' },
    ],
  ],
  [
    'settings.groupPersonal',
    [
      { key: 'profile', icon: 'user' },
      { key: 'assistants', icon: 'plug' },
      { key: 'shortcuts', icon: 'keyboard' },
    ],
  ],
];

export function SettingsNav({ section, onSelect }: { section: string; onSelect: (key: string) => void }) {
  return (
    <nav className="set-nav" aria-label={translate('settings.navLabel')}>
      {GROUPS.map(([group, entries]) => (
        <div key={group}>
          <div className="gh">{translate(group)}</div>
          {entries.map(entry => (
            <button
              key={entry.key}
              type="button"
              className={`sitem ${section === entry.key ? 'on' : ''}`.trim()}
              aria-current={section === entry.key ? 'page' : undefined}
              onClick={() => onSelect(entry.key)}
            >
              <Icon name={entry.icon} size={15} />
              <span>{translate(`settingsNav.${entry.key}` as MessageKey)}</span>
            </button>
          ))}
        </div>
      ))}
    </nav>
  );
}
