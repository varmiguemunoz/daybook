import { NavLink } from 'react-router-dom';
import { SignOutButton } from '@clerk/react';
import type { Member } from '@daybook/domain';
import { Icon } from '../../modules/core/components/Icon';
import { Avatar } from '../../modules/core/components/Avatar';
import { OrganizationSwitcher } from '../../modules/organizations/components/OrganizationSwitcher';
import { useT } from '@/modules/core/i18n/i18n';
import { useUiStore } from '@/modules/core/states/ui-store';
import { PRIMARY_NAV, WORKSPACE_NAV } from './nav-items';
import { SidebarItem } from './SidebarItem';

interface SidebarProps {
  me?: Member;
  collapsed: boolean;
  onToggle: () => void;
}

function LiveDot() {
  const t = useT();
  const live = useUiStore(state => state.live);
  const label = t(live ? 'live.connected' : 'live.offline');

  return (
    <span className={`live-dot ${live ? 'on' : ''}`.trim()} role="img" aria-label={label} data-tip={label} data-tip-pos="right" />
  );
}

function SidebarHeader({ collapsed, onToggle }: Pick<SidebarProps, 'collapsed' | 'onToggle'>) {
  const t = useT();

  return (
    <div className="side-top">
      <div className="row" style={{ gap: 2 }}>
        <OrganizationSwitcher />
        <LiveDot />
        {!collapsed && (
          <button className="ibtn ibtn-sm hide-m" type="button" onClick={onToggle} data-tip={t('shell.collapseSidebar')} aria-label={t('shell.collapseSidebar')}>
            <Icon name="panel-left" size={15} />
          </button>
        )}
      </div>
    </div>
  );
}

function SidebarGroups({ collapsed }: { collapsed: boolean }) {
  const t = useT();

  return (
    <div className="side-scroll">
      {PRIMARY_NAV.map(entry => (
        <SidebarItem key={entry.to} entry={entry} collapsed={collapsed} />
      ))}
      <div className="sgroup">
        <div className="sgroup-h">{t('nav.workspace')}</div>
        {WORKSPACE_NAV.map(entry => (
          <SidebarItem key={entry.to} entry={entry} collapsed={collapsed} />
        ))}
      </div>
    </div>
  );
}

function SidebarFooter({ me, collapsed }: { me?: Member; collapsed: boolean }) {
  const t = useT();

  return (
    <div className="side-bot">
      <NavLink to="/settings" className={({ isActive }) => `sitem ${isActive ? 'on' : ''}`.trim()}>
        <Icon name="settings" size={16} />
        <span>{t('nav.settings')}</span>
      </NavLink>
      <SignOutButton>
        <button className="sitem" type="button" data-tip={collapsed ? t('shell.signOut') : undefined} data-tip-pos={collapsed ? 'right' : undefined}>
          <Icon name="log-out" size={16} />
          <span>{t('shell.signOut')}</span>
        </button>
      </SignOutButton>
      <button
        className="sitem"
        type="button"
        style={{ height: 36 }}
        data-tip={collapsed ? t('shell.profile') : undefined}
        data-tip-pos={collapsed ? 'right' : undefined}
      >
        <Avatar member={me} className="presence" tip={false} />
        <span className="trunc" style={{ color: 'var(--text)', fontWeight: 500 }}>
          {me?.name ?? t('common.member')}
        </span>
      </button>
    </div>
  );
}

export function Sidebar({ me, collapsed, onToggle }: SidebarProps) {
  const t = useT();

  return (
    <nav className={`side ${collapsed ? 'collapsed' : ''}`.trim()} aria-label={t('nav.main')}>
      <SidebarHeader collapsed={collapsed} onToggle={onToggle} />
      <SidebarGroups collapsed={collapsed} />
      <SidebarFooter me={me} collapsed={collapsed} />
    </nav>
  );
}
