import { translate, type MessageKey } from '@/modules/core/i18n/i18n';

export type MembersTab = 'members' | 'teams' | 'roles';

const TABS: Array<[MembersTab, MessageKey]> = [
  ['members', 'members.tabMembers'],
  ['teams', 'members.tabTeams'],
  ['roles', 'members.tabRoles'],
];

interface Props {
  tab: MembersTab;
  onTab: (tab: MembersTab) => void;
  workspace: string;
  total: number;
  pending: number;
}

export function MembersHeader({ tab, onTab, workspace, total, pending }: Props) {
  return (
    <>
      <div className="ph">
        <div>
          <h1 className="display ph-title">{translate('members.title')}</h1>
          <p>{translate('members.summary', { total, workspace, pending })}</p>
        </div>
      </div>
      <div className="tabs" style={{ marginBottom: 14 }} role="group" aria-label={translate('members.tabsLabel')}>
        {TABS.map(([key, label]) => (
          <button key={key} type="button" className={`tab ${tab === key ? 'on' : ''}`.trim()} aria-pressed={tab === key} onClick={() => onTab(key)}>
            {translate(label)}
          </button>
        ))}
      </div>
    </>
  );
}
