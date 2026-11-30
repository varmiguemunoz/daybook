import { getLocale, getTimeZone } from '@/modules/core/i18n/i18n';

const DAY = 86_400_000;

type NameWidth = 'short' | 'long';

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase(getLocale()) + text.slice(1);
}

export function monthName(index: number, width: NameWidth = 'long'): string {
  return capitalize(new Intl.DateTimeFormat(getLocale(), { month: width }).format(new Date(2026, index, 1)));
}

export function weekdayName(index: number, width: NameWidth = 'short'): string {
  return capitalize(new Intl.DateTimeFormat(getLocale(), { weekday: width }).format(new Date(2026, 0, 4 + index)));
}

function relativeDay(delta: number): string {
  return capitalize(new Intl.RelativeTimeFormat(getLocale(), { numeric: 'auto' }).format(delta, 'day'));
}

function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

const partFormatters = new Map<string, Intl.DateTimeFormat>();

function zonedParts(timestamp: number): Record<'year' | 'month' | 'day' | 'hour', number> {
  const timeZone = getTimeZone();
  let formatter = partFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' });
    partFormatters.set(timeZone, formatter);
  }
  const parts = Object.fromEntries(formatter.formatToParts(timestamp).map(part => [part.type, Number(part.value)]));
  return { year: parts.year ?? 1970, month: parts.month ?? 1, day: parts.day ?? 1, hour: parts.hour ?? 0 };
}

export function dayOf(timestamp: number): Date {
  const { year, month, day } = zonedParts(timestamp);
  return new Date(year, month - 1, day);
}

export function hourNow(): number {
  return zonedParts(Date.now()).hour;
}

export function today(): Date {
  return dayOf(Date.now());
}

export function formatTime(timestamp: number): string {
  return new Intl.DateTimeFormat(getLocale(), { timeZone: getTimeZone(), hour: '2-digit', minute: '2-digit' }).format(timestamp);
}

export function formatDateTime(timestamp: number): string {
  return new Intl.DateTimeFormat(getLocale(), { timeZone: getTimeZone(), dateStyle: 'medium', timeStyle: 'short' }).format(timestamp);
}

export function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (year === undefined || month === undefined || day === undefined) return null;
  return new Date(year, month - 1, day);
}

export function isoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function diffDays(a: Date, b: Date): number {
  return Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / DAY);
}

export function formatDate(value: string | null | undefined, long = false): string {
  const date = typeof value === 'string' ? parseDate(value) : value;
  if (!date) return '';
  const withYear = long || date.getFullYear() !== today().getFullYear();
  return new Intl.DateTimeFormat(getLocale(), { month: 'short', day: 'numeric', year: withYear ? 'numeric' : undefined }).format(date);
}

export function formatLongDate(date: Date): string {
  return capitalize(new Intl.DateTimeFormat(getLocale(), { weekday: 'long', month: 'long', day: 'numeric' }).format(date));
}

export function relativeDate(value: string | null | undefined): string {
  if (!value) return '';
  const parsed = parseDate(value);
  if (!parsed) return '';
  const delta = diffDays(parsed, today());
  if (Math.abs(delta) <= 1) return relativeDay(delta);
  if (delta > 1 && delta < 7) return weekdayName(parsed.getDay());
  return formatDate(value);
}

export function timeAgo(timestamp: number): string {
  const format = new Intl.RelativeTimeFormat(getLocale(), { numeric: 'auto', style: 'narrow' });
  const minutes = Math.round((Date.now() - timestamp) / 60_000);
  if (minutes < 1) return format.format(0, 'second');
  if (minutes < 60) return format.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return format.format(-hours, 'hour');
  const days = Math.round(hours / 24);
  if (days < 7) return format.format(-days, 'day');
  return formatDate(isoDate(dayOf(timestamp)));
}

export function dayBucket(timestamp: number): string {
  const delta = diffDays(dayOf(timestamp), today());
  if (delta === 0 || delta === -1) return relativeDay(delta);
  return formatDate(isoDate(dayOf(timestamp)));
}

export function isOverdue(dueDate: string | null, status: string): boolean {
  const due = parseDate(dueDate);
  return Boolean(due && status !== 'done' && diffDays(due, today()) < 0);
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function startOfWeek(date: Date, weekStart = 0): Date {
  const copy = startOfDay(date);
  const shift = (copy.getDay() - weekStart + 7) % 7;
  return addDays(copy, -shift);
}

export function monthRange(month: Date, weekStart = 0): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = startOfWeek(first, weekStart);
  const cells = Array.from({ length: 42 }, (_, index) => addDays(start, index));
  const trailing = cells[35];
  return trailing && trailing.getMonth() !== month.getMonth() ? cells.slice(0, 35) : cells;
}
