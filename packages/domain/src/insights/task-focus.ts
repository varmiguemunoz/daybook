import type { Task } from '../schemas/task';
import { diffIsoDays } from './calendar';

const DAY_MS = 86_400_000;
const HOURS_PER_UNIT: Record<string, number> = { h: 1, d: 8, w: 40 };
export const STALE_AFTER_DAYS = 7;

export const TASK_FOCUSES = ['overdue', 'due-today', 'due-week', 'stale', 'urgent-no-date'] as const;
export type TaskFocus = (typeof TASK_FOCUSES)[number];

type FocusFields = Pick<Task, 'status' | 'priority' | 'dueDate' | 'updatedAt'>;

export function isOpen(task: Pick<Task, 'status'>): boolean {
  return task.status !== 'done';
}

export function estimateHours(estimate: string | null): number {
  const match = estimate?.match(/^(\d+)([hdw])$/);
  if (!match) return 0;
  return Number(match[1]) * (HOURS_PER_UNIT[match[2] ?? 'h'] ?? 0);
}

const DUE_RULES: Record<'overdue' | 'due-today' | 'due-week', (daysLeft: number) => boolean> = {
  overdue: daysLeft => daysLeft < 0,
  'due-today': daysLeft => daysLeft === 0,
  'due-week': daysLeft => daysLeft >= 0 && daysLeft < 7,
};

function isStale(task: FocusFields, now: number): boolean {
  return (task.status === 'progress' || task.status === 'review') && now - task.updatedAt >= STALE_AFTER_DAYS * DAY_MS;
}

/** Whether an open task belongs to a focus; today is the viewer's calendar day. */
export function matchesFocus(task: FocusFields, focus: TaskFocus, today: string, now = Date.now()): boolean {
  if (!isOpen(task)) return false;
  if (focus === 'stale') return isStale(task, now);
  if (focus === 'urgent-no-date') return task.priority === 'urgent' && !task.dueDate;
  return task.dueDate ? DUE_RULES[focus](diffIsoDays(task.dueDate, today)) : false;
}
