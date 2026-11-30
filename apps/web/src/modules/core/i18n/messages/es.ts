import type { Messages } from '../i18n';
import { esApp } from './es/app';
import { esTasks } from './es/tasks';
import { esHome } from './es/home';
import { esSettings } from './es/settings';
import { esNotes } from './es/notes';

export const es: Messages = {
  ...esApp,
  ...esTasks,
  ...esHome,
  ...esSettings,
  ...esNotes,
};
