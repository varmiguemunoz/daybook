import type { Member, Task, TaskStatus } from '@daybook/domain';
import { TASK_STATUSES } from '@daybook/domain';
import { addDays, dayOf, isoDate } from '@/modules/core/utils/dates';
import { estimateHours, isOpen, matchesFocus, type TaskFocus } from '@/modules/tasks/lib/task-focus';

const DAY_MS = 86_400_000;

export type Scope = 'me' | 'team';

export interface DayLoad {
  date: string;
  count: number;
  hours: number;
}

export interface DailyCount {
  date: string;
  count: number;
}

export interface MemberLoad {
  member: Member;
  open: number;
  overdue: number;
}

export function scopedTasks(tasks: Task[], scope: Scope, meId: string): Task[] {
  return scope === 'me' ? tasks.filter(task => task.assigneeId === meId) : tasks;
}

export function focusTasks(tasks: Task[], focus: TaskFocus, day: Date): Task[] {
  return tasks.filter(task => matchesFocus(task, focus, day));
}

export function weekLoad(tasks: Task[], day: Date): DayLoad[] {
  return Array.from({ length: 7 }, (_, offset) => {
    const date = isoDate(addDays(day, offset));
    const due = tasks.filter(task => isOpen(task) && task.dueDate === date);
    return { date, count: due.length, hours: due.reduce((sum, task) => sum + estimateHours(task.estimate), 0) };
  });
}

export function closedPerDay(tasks: Task[], day: Date, days = 14): DailyCount[] {
  const counts = new Map<string, number>();
  for (const task of tasks) {
    if (task.status !== 'done' || !task.completedAt) continue;
    const date = isoDate(dayOf(task.completedAt));
    counts.set(date, (counts.get(date) ?? 0) + 1);
  }
  return Array.from({ length: days }, (_, index) => {
    const date = isoDate(addDays(day, index - days + 1));
    return { date, count: counts.get(date) ?? 0 };
  });
}

export function weekOverWeek(series: DailyCount[]): { current: number; previous: number } {
  const sum = (part: DailyCount[]) => part.reduce((total, entry) => total + entry.count, 0);
  return { current: sum(series.slice(-7)), previous: sum(series.slice(-14, -7)) };
}

function percentile(sorted: number[], share: number): number {
  if (!sorted.length) return 0;
  const position = (sorted.length - 1) * share;
  const low = Math.floor(position);
  const high = Math.ceil(position);
  return (sorted[low] ?? 0) + ((sorted[high] ?? 0) - (sorted[low] ?? 0)) * (position - low);
}

export function cycleTime(tasks: Task[], now = Date.now(), windowDays = 30): { median: number; p75: number; sample: number } {
  const durations = tasks
    .filter(task => task.status === 'done' && task.completedAt && now - task.completedAt <= windowDays * DAY_MS)
    .map(task => ((task.completedAt ?? task.createdAt) - task.createdAt) / DAY_MS)
    .toSorted((a, b) => a - b);
  return { median: percentile(durations, 0.5), p75: percentile(durations, 0.75), sample: durations.length };
}

export function statusCounts(tasks: Task[]): Array<{ status: TaskStatus; count: number }> {
  return TASK_STATUSES.map(status => ({ status, count: tasks.filter(task => task.status === status).length }));
}

export function staleTasks(tasks: Task[], now = Date.now()): Task[] {
  return tasks.filter(task => matchesFocus(task, 'stale', new Date(now), now)).toSorted((a, b) => a.updatedAt - b.updatedAt);
}

export function daysSince(timestamp: number, now = Date.now()): number {
  return Math.floor((now - timestamp) / DAY_MS);
}

export function memberLoads(tasks: Task[], members: Member[], day: Date): MemberLoad[] {
  return members
    .filter(member => member.status === 'active')
    .map(member => {
      const mine = tasks.filter(task => task.assigneeId === member.id && isOpen(task));
      return { member, open: mine.length, overdue: mine.filter(task => matchesFocus(task, 'overdue', day)).length };
    })
    .toSorted((a, b) => b.overdue - a.overdue || b.open - a.open);
}

export function unassignedUrgent(tasks: Task[]): Task[] {
  return tasks.filter(task => isOpen(task) && task.priority === 'urgent' && !task.assigneeId);
}

export function hoursDueThisWeek(tasks: Task[], day: Date): number {
  return focusTasks(tasks, 'due-week', day).reduce((sum, task) => sum + estimateHours(task.estimate), 0);
}
