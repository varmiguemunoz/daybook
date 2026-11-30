import type { Member } from '@daybook/domain';

const memberMaps = new WeakMap<Member[], Map<string, Member>>();

/** The same members array always yields the same map, so memoized rows and cards keep stable props. */
function memberMapOf(members: Member[]): Map<string, Member> {
  const cached = memberMaps.get(members);
  if (cached) return cached;
  const map = new Map(members.map(member => [member.id, member]));
  memberMaps.set(members, map);
  return map;
}
import { useMembers } from '../../members/services/queries';
import { filterTasks, type TaskFilter } from '../../views/lib/view-model';
import { useTasks } from '../services/queries';
import { DEFAULT_VIEW, useTaskUi, type TaskViewKey } from '../states/task-ui-store';

export function useTaskView(key: TaskViewKey) {
  const tasksQuery = useTasks();
  const { data: members = [] } = useMembers();
  const view = useTaskUi(state => state.views[key]) ?? DEFAULT_VIEW;
  const setView = useTaskUi(state => state.setView);

  return {
    tasks: filterTasks(tasksQuery.data ?? [], view.query, view.filter),
    members,
    memberById: memberMapOf(members),
    isLoading: tasksQuery.isLoading,
    error: tasksQuery.error,
    query: view.query,
    filter: view.filter,
    setQuery: (query: string) => setView(key, { query }),
    setFilter: (filter: TaskFilter) => setView(key, { filter }),
  };
}
