import type { MessageKey } from '@/modules/core/i18n/i18n';

export interface NavEntry {
  to: string;
  labelKey: MessageKey;
  icon: string;
  end?: boolean;
}

export const PRIMARY_NAV: NavEntry[] = [
  { to: '/', labelKey: 'nav.home', icon: 'house', end: true },
  { to: '/notifications', labelKey: 'nav.notifications', icon: 'bell' },
];

export const WORKSPACE_NAV: NavEntry[] = [
  { to: '/tasks', labelKey: 'nav.tasks', icon: 'list-checks' },
  { to: '/board', labelKey: 'nav.board', icon: 'square-kanban' },
  { to: '/table', labelKey: 'nav.table', icon: 'table-2' },
  { to: '/calendar', labelKey: 'nav.calendar', icon: 'calendar' },
  { to: '/notes', labelKey: 'nav.notes', icon: 'notebook-pen' },
  { to: '/members', labelKey: 'nav.members', icon: 'users' },
  { to: '/activity', labelKey: 'nav.activity', icon: 'activity' },
];
