import { NavLink } from 'react-router-dom';
import { SignOutButton } from '@clerk/react';
import type { Member } from '@daybook/domain';
import { Icon } from '../../modules/core/components/Icon';
import { Avatar } from '../../modules/core/components/Avatar';
import { OrganizationSwitcher } from '../../modules/organizations/components/OrganizationSwitcher';
import { useT } from '@/modules/core/i18n/i18n';
import { PRIMARY_NAV, WORKSPACE_NAV } from './nav-items';
import { SidebarItem } from './SidebarItem';

interface SidebarProps {
  me?: Member;
  collapsed: boolean;
  onToggle: () => void;
}

function SidebarHeader({ collapsed, onToggle }: Pick<SidebarProps, 'collapsed' | 'onToggle'>) {
  const t = useT();

  return (
    <div className="side-top">
      <div className="side-head">
        <OrganizationSwitcher />
        <button
          className="ibtn ibtn-sm hide-m side-toggle"
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          data-tip={t(collapsed ? 'shell.expandSidebar' : 'shell.collapseSidebar')}
          data-tip-pos={collapsed ? 'right' : undefined}
          aria-label={t(collapsed ? 'shell.expandSidebar' : 'shell.collapseSidebar')}
        >
          <Icon name={collapsed ? 'panel-left-open' : 'panel-left-close'} size={15} />
        </button>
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

// A collapsed sidebar shows icons only, so each item names itself in a tooltip and to screen readers.
function collapsedLabel(collapsed: boolean, label: string) {
  return collapsed ? { 'data-tip': label, 'data-tip-pos': 'right', 'aria-label': label } : {};
}

function SidebarFooter({ me, collapsed }: { me?: Member; collapsed: boolean }) {
  const t = useT();
  const name = me?.name ?? t('common.member');

  return (
    <div className="side-bot">
      <NavLink to="/settings" className={({ isActive }) => `sitem ${isActive ? 'on' : ''}`.trim()} {...collapsedLabel(collapsed, t('nav.settings'))}>
        <Icon name="settings" size={16} />
        <span>{t('nav.settings')}</span>
      </NavLink>
      <SignOutButton>
        <button className="sitem" type="button" {...collapsedLabel(collapsed, t('shell.signOut'))}>
          <Icon name="log-out" size={16} />
          <span>{t('shell.signOut')}</span>
        </button>
      </SignOutButton>
      <button className="sitem" type="button" style={{ height: 36 }} {...collapsedLabel(collapsed, me?.name ?? t('shell.profile'))}>
        <Avatar member={me} className="presence" tip={false} />
        <span className="trunc" style={{ color: 'var(--text)', fontWeight: 500 }}>
          {name}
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
