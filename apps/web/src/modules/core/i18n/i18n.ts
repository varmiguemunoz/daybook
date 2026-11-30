import { create } from 'zustand';
import { en } from './messages/en';
import { es } from './messages/es';

export const LOCALES = ['es', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
export type Messages = Widen<typeof en>;

type Leaves<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : Leaves<T[K], `${Prefix}${K}.`>;
}[keyof T & string];
export type MessageKey = Leaves<Messages>;
type Vars = Record<string, string | number>;

const STORAGE_KEY = 'sprintos-language';
const CATALOGS: Record<Locale, Messages> = { es, en };

export function isLocale(value: unknown): value is Locale {
  return LOCALES.includes(value as Locale);
}

function storedLocale(): Locale | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
}

function browserLocale(): Locale {
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
}

function persist(locale: Locale): void {
  document.documentElement.lang = locale;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Storage can be blocked; the language still applies for this session.
  }
}

interface I18nState {
  locale: Locale;
  timeZone: string;
  setLocale: (locale: Locale) => void;
  setTimeZone: (timeZone: string) => void;
}

export function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export const useI18n = create<I18nState>(set => ({
  locale: storedLocale() ?? browserLocale(),
  timeZone: browserTimeZone(),
  setLocale: locale => {
    persist(locale);
    set({ locale });
  },
  setTimeZone: timeZone => set({ timeZone }),
}));

export function getTimeZone(): string {
  return useI18n.getState().timeZone;
}

export function getLocale(): Locale {
  return useI18n.getState().locale;
}

function lookup(messages: Messages, key: MessageKey): string {
  const value = key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], messages);
  return typeof value === 'string' ? value : key;
}

function interpolate(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => String(vars[name] ?? match));
}

export function translate(key: MessageKey, vars?: Vars, locale: Locale = getLocale()): string {
  return interpolate(lookup(CATALOGS[locale], key), vars);
}

export function useT(): (key: MessageKey, vars?: Vars) => string {
  const locale = useI18n(state => state.locale);
  return (key, vars) => translate(key, vars, locale);
}
