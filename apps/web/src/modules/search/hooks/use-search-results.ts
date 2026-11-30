import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import type { Member, NoteSummary, Task, Team } from '@daybook/domain';
import { apiFetch, queryKeys } from '../../core/services/api-client';
import { useTaskUi } from '../../tasks/states/task-ui-store';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';

export interface SearchItem {
  id: string;
  group: string;
  label: string;
  sub?: string;
  icon: string;
  run: () => void;
}

interface SearchResult {
  tasks: Task[];
  members: Member[];
  teams: Team[];
  notes: NoteSummary[];
}

const MIN_QUERY = 2;
const DEBOUNCE_MS = 200;

const PAGES: Array<[labelKeys: MessageKey[], path: string, icon: string]> = [
  [['nav.home'], '/', 'house'],
  [['nav.tasks'], '/tasks', 'list-checks'],
  [['nav.board'], '/board', 'square-kanban'],
  [['nav.table'], '/table', 'table-2'],
  [['nav.calendar'], '/calendar', 'calendar'],
  [['nav.notes'], '/notes', 'notebook-pen'],
  [['nav.members'], '/members', 'users'],
  [['nav.activity'], '/activity', 'activity'],
  [['nav.notifications'], '/notifications', 'bell'],
  [['nav.settings', 'settingsNav.workspace'], '/settings?section=workspace', 'building-2'],
  [['nav.settings', 'settingsNav.appearance'], '/settings?section=appearance', 'palette'],
  [['nav.settings', 'settingsNav.members'], '/settings?section=members', 'users'],
  [['nav.settings', 'settingsNav.teams'], '/settings?section=teams', 'users-round'],
  [['nav.settings', 'settingsNav.permissions'], '/settings?section=permissions', 'shield'],
  [['nav.settings', 'settingsNav.profile'], '/settings?section=profile', 'user'],
  [['nav.settings', 'settingsNav.shortcuts'], '/settings?section=shortcuts', 'keyboard'],
];

function useDebounced(value: string): string {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value]);

  return debounced;
}

function useStaticItems(query: string): SearchItem[] {
  const navigate = useNavigate();
  const openComposer = useTaskUi(state => state.openComposer);
  const term = query.trim().toLowerCase();
  const create: SearchItem = { id: 'create-task', group: translate('palette.actions'), label: translate('tasks.createTask'), icon: 'plus', run: () => openComposer() };
  const pages = PAGES.map(([labelKeys, path, icon]): SearchItem => ({
    id: path,
    group: translate('palette.pages'),
    label: labelKeys.map(key => translate(key)).join(' · '),
    icon,
    run: () => navigate(path),
  }));
  return [create, ...pages].filter(item => !term || item.label.toLowerCase().includes(term));
}

function useRemoteItems(query: string): SearchItem[] {
  const navigate = useNavigate();
  const openTask = useTaskUi(state => state.openTask);
  const term = useDebounced(query.trim());
  const enabled = term.length >= MIN_QUERY && query.trim().length >= MIN_QUERY;
  const { data } = useQuery({
    queryKey: queryKeys.search(term),
    queryFn: () => apiFetch<SearchResult>(`/api/search?q=${encodeURIComponent(term)}`),
    enabled,
    placeholderData: keepPreviousData,
  });
  if (!enabled || !data) return [];

  return [
    ...data.tasks.map(task => ({ id: task.id, group: translate('nav.tasks'), label: task.title, sub: task.key, icon: 'circle-check', run: () => openTask(task.id) })),
    ...data.members.map(member => ({
      id: member.id,
      group: translate('nav.members'),
      label: member.name,
      sub: member.email,
      icon: 'user',
      run: () => navigate('/settings?section=members'),
    })),
    ...data.teams.map(team => ({
      id: team.id,
      group: translate('nav.teams'),
      label: team.name,
      icon: team.icon,
      run: () => navigate(`/settings?section=teams&team=${team.id}`),
    })),
    ...data.notes.map(note => ({ id: note.id, group: translate('nav.notes'), label: note.title, icon: 'file-text', run: () => navigate(`/notes?note=${note.id}`) })),
  ];
}

export function useSearchResults(query: string): SearchItem[] {
  return [...useStaticItems(query), ...useRemoteItems(query)];
}
