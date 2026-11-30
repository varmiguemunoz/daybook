import type { Member, Priority, Task, TaskStatus } from '@daybook/domain';
import { PRIORITIES, PRIORITY_WEIGHT, TASK_STATUSES } from '@daybook/domain';
import { diffDays, parseDate, today } from '../../core/utils/dates';
import { matchesFocus, type TaskFocus } from '@/modules/tasks/lib/task-focus';
import { priorityName, statusName } from '@/modules/core/i18n/vocab-names';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';

export type GroupBy = 'status' | 'priority' | 'assignee' | 'none';
export type SortBy = 'manual' | 'title' | 'due' | 'priority' | 'status';

export interface TaskGroup {
  key: string;
  name: string;
  tasks: Task[];
}

export interface TaskFilter {
  status: TaskStatus[];
  priority: Priority[];
  assignee: string[];
  label: string[];
  focus: TaskFocus | null;
}

export type TaskDefaults = Partial<Pick<Task, 'status' | 'priority' | 'assigneeId' | 'dueDate'>>;

export const UNASSIGNED = 'none';
export const EMPTY_FILTER: TaskFilter = { status: [], priority: [], assignee: [], label: [], focus: null };

const SORTERS: Record<SortBy, (task: Task) => string | number> = {
  manual: task => task.order,
  title: task => task.title.toLowerCase(),
  due: task => task.dueDate ?? '9999-99-99',
  priority: task => -PRIORITY_WEIGHT[task.priority],
  status: task => TASK_STATUSES.indexOf(task.status),
};

export function sortTasks(tasks: Task[], by: SortBy = 'manual'): Task[] {
  const key = SORTERS[by];
  return tasks.toSorted((left, right) => {
    const a = key(left);
    const b = key(right);
    if (a === b) return 0;
    return a > b ? 1 : -1;
  });
}

export function searchTasks(tasks: Task[], query: string): Task[] {
  const term = query.trim().toLowerCase();
  if (!term) return tasks;
  return tasks.filter(task => task.title.toLowerCase().includes(term) || task.key.toLowerCase().includes(term));
}

function allows<Value>(selected: Value[], value: Value): boolean {
  return !selected.length || selected.includes(value);
}

function matchesFilter(task: Task, filter: TaskFilter): boolean {
  if (!allows(filter.status, task.status) || !allows(filter.priority, task.priority)) return false;
  if (!allows(filter.assignee, task.assigneeId ?? UNASSIGNED)) return false;
  if (filter.label.length && !filter.label.some(id => task.labels.includes(id))) return false;
  return !filter.focus || matchesFocus(task, filter.focus, today());
}

export function filterTasks(tasks: Task[], query: string, filter: TaskFilter): Task[] {
  return searchTasks(tasks, query).filter(task => matchesFilter(task, filter));
}

export function activeFilterCount(filter: TaskFilter): number {
  return filter.status.length + filter.priority.length + filter.assignee.length + filter.label.length + (filter.focus ? 1 : 0);
}

export function groupDefaults(group: GroupBy, key: string): TaskDefaults {
  if (group === 'status') return { status: key as TaskStatus };
  if (group === 'priority') return { priority: key as Priority };
  if (group === 'assignee') return { assigneeId: key === UNASSIGNED ? null : key };
  return {};
}

export function tasksByStatus(tasks: Task[], status: TaskStatus): Task[] {
  return sortTasks(
    tasks.filter(task => task.status === status),
    'manual',
  );
}

export function subtaskProgress(task: Task): number {
  if (!task.subtasks.length) return 0;
  return Math.round((task.subtasks.filter(subtask => subtask.done).length / task.subtasks.length) * 100);
}

function memberGroups(members: Member[], tasks: Task[]): TaskGroup[] {
  const groups = members.map(member => ({
    key: member.id,
    name: member.name,
    tasks: tasks.filter(task => task.assigneeId === member.id),
  }));
  const unassigned = tasks.filter(task => task.assigneeId === null);
  if (unassigned.length) groups.push({ key: UNASSIGNED, name: translate('tasks.unassigned'), tasks: unassigned });
  return groups;
}

function dueBucket(task: Task): string {
  const due = parseDate(task.dueDate);
  if (!due) return 'nodate';
  const delta = diffDays(due, today());
  if (delta < 0) return 'overdue';
  if (delta === 0) return 'today';
  if (delta <= 7) return 'week';
  return 'later';
}

const DUE_BUCKETS: Array<[string, MessageKey]> = [
  ['overdue', 'group.overdue'],
  ['today', 'group.today'],
  ['week', 'group.week'],
  ['later', 'group.later'],
  ['nodate', 'group.noDate'],
];

export function groupTasks(tasks: Task[], group: GroupBy, members: Member[]): TaskGroup[] {
  if (group === 'none') return [{ key: 'all', name: translate('group.allTasks'), tasks }];

  if (group === 'status') {
    return TASK_STATUSES.map(status => ({
      key: status,
      name: statusName(status),
      tasks: tasks.filter(task => task.status === status),
    }));
  }

  if (group === 'priority') {
    return PRIORITIES.map(priority => ({
      key: priority,
      name: priorityName(priority),
      tasks: tasks.filter(task => task.priority === priority),
    }));
  }

  if (group === 'assignee') return memberGroups(members, tasks).filter(entry => entry.tasks.length > 0);

  return DUE_BUCKETS.map(([key, nameKey]) => ({
    key,
    name: translate(nameKey),
    tasks: tasks.filter(task => dueBucket(task) === key),
  })).filter(entry => entry.tasks.length > 0);
}
