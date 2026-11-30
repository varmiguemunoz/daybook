import type { Member } from '../schemas/member';
import type { Task } from '../schemas/task';
import { TASK_STATUSES, type TaskStatus } from '../vocab/task-status';
import { addIsoDays, isoDayIn } from './calendar';
import { estimateHours, isOpen, matchesFocus, type TaskFocus } from './task-focus';

const DAY_MS = 86_400_000;
const PRESSING_SIZE = 5;
const STALE_SIZE = 4;
const MEMBER_ROWS = 6;
const PACE_DAYS = 14;
const CYCLE_WINDOW_DAYS = 30;

export const INSIGHT_SCOPES = ['me', 'team'] as const;
export type InsightScope = (typeof INSIGHT_SCOPES)[number];

export type InsightTask = Pick<Task, 'id' | 'key' | 'title' | 'status' | 'priority' | 'dueDate' | 'assigneeId' | 'updatedAt'>;

export interface DayLoad {
  date: string;
  count: number;
  hours: number;
}

export interface DailyCount {
  date: string;
  count: number;
}

export interface Insights {
  scope: InsightScope;
  today: string;
  generatedAt: number;
  day: { dueToday: number; overdue: number; urgentNoDate: number; pressing: InsightTask[] };
  week: DayLoad[];
  pace: { closed: DailyCount[]; current: number; previous: number; cycle: { median: number; p75: number; sample: number } };
  flow: { counts: Array<{ status: TaskStatus; count: number }>; wip: number; staleCount: number; stale: InsightTask[] };
  team: { members: Array<{ memberId: string; open: number; overdue: number }>; unassignedUrgent: number; hoursDueThisWeek: number };
}

export interface InsightOptions {
  scope: InsightScope;
  meId: string;
  timeZone: string;
  now?: number;
}

interface Context {
  today: string;
  now: number;
  timeZone: string;
}

function summary(task: Task): InsightTask {
  const { id, key, title, status, priority, dueDate, assigneeId, updatedAt } = task;
  return { id, key, title, status, priority, dueDate, assigneeId, updatedAt };
}

function inFocus(tasks: Task[], focus: TaskFocus, context: Context): Task[] {
  return tasks.filter(task => matchesFocus(task, focus, context.today, context.now));
}

function hoursOf(tasks: Task[]): number {
  return tasks.reduce((sum, task) => sum + estimateHours(task.estimate), 0);
}

function daySection(tasks: Task[], context: Context): Insights['day'] {
  const overdue = inFocus(tasks, 'overdue', context);
  const dueToday = inFocus(tasks, 'due-today', context);
  const pressing = [...overdue, ...dueToday].slice(0, PRESSING_SIZE).map(summary);
  return { dueToday: dueToday.length, overdue: overdue.length, urgentNoDate: inFocus(tasks, 'urgent-no-date', context).length, pressing };
}

function weekLoad(tasks: Task[], context: Context): DayLoad[] {
  return Array.from({ length: 7 }, (_, offset) => {
    const date = addIsoDays(context.today, offset);
    const due = tasks.filter(task => isOpen(task) && task.dueDate === date);
    return { date, count: due.length, hours: hoursOf(due) };
  });
}

function closedPerDay(tasks: Task[], context: Context): DailyCount[] {
  const counts = new Map<string, number>();
  for (const task of tasks) {
    if (task.status !== 'done' || !task.completedAt) continue;
    const date = isoDayIn(task.completedAt, context.timeZone);
    counts.set(date, (counts.get(date) ?? 0) + 1);
  }
  return Array.from({ length: PACE_DAYS }, (_, index) => {
    const date = addIsoDays(context.today, index - PACE_DAYS + 1);
    return { date, count: counts.get(date) ?? 0 };
  });
}

function percentile(sorted: number[], share: number): number {
  if (!sorted.length) return 0;
  const position = (sorted.length - 1) * share;
  const low = sorted[Math.floor(position)] ?? 0;
  const high = sorted[Math.ceil(position)] ?? 0;
  return low + (high - low) * (position - Math.floor(position));
}

function cycleTime(tasks: Task[], now: number): Insights['pace']['cycle'] {
  const durations = tasks
    .filter(task => task.status === 'done' && task.completedAt && now - task.completedAt <= CYCLE_WINDOW_DAYS * DAY_MS)
    .map(task => ((task.completedAt ?? task.createdAt) - task.createdAt) / DAY_MS)
    .toSorted((a, b) => a - b);
  return { median: percentile(durations, 0.5), p75: percentile(durations, 0.75), sample: durations.length };
}

function paceSection(tasks: Task[], context: Context): Insights['pace'] {
  const closed = closedPerDay(tasks, context);
  const sum = (part: DailyCount[]) => part.reduce((total, entry) => total + entry.count, 0);
  return { closed, current: sum(closed.slice(-7)), previous: sum(closed.slice(-14, -7)), cycle: cycleTime(tasks, context.now) };
}

function flowSection(tasks: Task[], context: Context): Insights['flow'] {
  const counts = TASK_STATUSES.map(status => ({ status, count: tasks.filter(task => task.status === status).length }));
  const wip = counts.filter(entry => entry.status === 'progress' || entry.status === 'review').reduce((sum, entry) => sum + entry.count, 0);
  const stale = inFocus(tasks, 'stale', context).toSorted((a, b) => a.updatedAt - b.updatedAt);
  return { counts, wip, staleCount: stale.length, stale: stale.slice(0, STALE_SIZE).map(summary) };
}

function teamSection(tasks: Task[], members: Member[], context: Context): Insights['team'] {
  const loads = members
    .filter(member => member.status === 'active')
    .map(member => {
      const open = tasks.filter(task => task.assigneeId === member.id && isOpen(task));
      return { memberId: member.id, open: open.length, overdue: inFocus(open, 'overdue', context).length };
    })
    .toSorted((a, b) => b.overdue - a.overdue || b.open - a.open)
    .slice(0, MEMBER_ROWS);
  const unassignedUrgent = tasks.filter(task => isOpen(task) && task.priority === 'urgent' && !task.assigneeId).length;
  return { members: loads, unassignedUrgent, hoursDueThisWeek: hoursOf(inFocus(tasks, 'due-week', context)) };
}

/** The Home dashboard report. Scope narrows every section to the viewer's tasks except the team one, which always covers the workspace. */
export function computeInsights(tasks: Task[], members: Member[], options: InsightOptions): Insights {
  const now = options.now ?? Date.now();
  const context: Context = { now, timeZone: options.timeZone, today: isoDayIn(now, options.timeZone) };
  const scoped = options.scope === 'me' ? tasks.filter(task => task.assigneeId === options.meId) : tasks;
  return {
    scope: options.scope,
    today: context.today,
    generatedAt: now,
    day: daySection(scoped, context),
    week: weekLoad(scoped, context),
    pace: paceSection(scoped, context),
    flow: flowSection(scoped, context),
    team: teamSection(tasks, members, context),
  };
}
