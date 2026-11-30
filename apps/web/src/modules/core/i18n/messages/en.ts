import { enApp } from './en/app';
import { enTasks } from './en/tasks';
import { enHome } from './en/home';
import { enSettings } from './en/settings';
import { enNotes } from './en/notes';

export const en = {
  ...enApp,
  ...enTasks,
  ...enHome,
  ...enSettings,
  ...enNotes,
} as const;
