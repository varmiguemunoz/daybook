import { NavLink } from 'react-router-dom';
import { Icon } from '@/modules/core/components/Icon';
import { useT } from '@/modules/core/i18n/i18n';
import type { NavEntry } from './nav-items';

interface SidebarItemProps {
  entry: NavEntry;
  count?: number;
  dot?: boolean;
  collapsed?: boolean;
}

export function SidebarItem({ entry, count, dot, collapsed }: SidebarItemProps) {
  const t = useT();
  const label = t(entry.labelKey);

  return (
    <NavLink
      to={entry.to}
      end={entry.end}
      viewTransition
      className={({ isActive }) => `sitem ${isActive ? 'on' : ''}`.trim()}
      data-tip={collapsed ? label : undefined}
      data-tip-pos={collapsed ? 'right' : undefined}
      aria-label={collapsed ? label : undefined}
    >
      <Icon name={entry.icon} size={16} />
      <span className="trunc">{label}</span>
      {count ? <span className={`ct ${dot ? 'dotc' : ''}`.trim()}>{count}</span> : null}
    </NavLink>
  );
}
