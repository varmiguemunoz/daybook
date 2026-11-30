import type { Task } from '@daybook/domain';
import { diffDays, parseDate } from '@/modules/core/utils/dates';

const DAY_MS = 86_400_000;
const HOURS_PER_UNIT: Record<string, number> = { h: 1, d: 8, w: 40 };
export const STALE_AFTER_DAYS = 7;

export const TASK_FOCUSES = ['overdue', 'due-today', 'due-week', 'stale', 'urgent-no-date'] as const;
export type TaskFocus = (typeof TASK_FOCUSES)[number];

export function isOpen(task: Task): boolean {
  return task.status !== 'done';
}

export function estimateHours(estimate: string | null): number {
  const match = estimate?.match(/^(\d+)([hdw])$/);
  if (!match) return 0;
  return Number(match[1]) * (HOURS_PER_UNIT[match[2] ?? 'h'] ?? 0);
}

function daysUntilDue(task: Task, day: Date): number | null {
  const due = parseDate(task.dueDate);
  return due ? diffDays(due, day) : null;
}

export function matchesFocus(task: Task, focus: TaskFocus, day: Date, now = Date.now()): boolean {
  if (!isOpen(task)) return false;
  const delta = daysUntilDue(task, day);
  if (focus === 'overdue') return delta !== null && delta < 0;
  if (focus === 'due-today') return delta === 0;
  if (focus === 'due-week') return delta !== null && delta >= 0 && delta < 7;
  if (focus === 'urgent-no-date') return task.priority === 'urgent' && delta === null;
  return (task.status === 'progress' || task.status === 'review') && now - task.updatedAt >= STALE_AFTER_DAYS * DAY_MS;
}
