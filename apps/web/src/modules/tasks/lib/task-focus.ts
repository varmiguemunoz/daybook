import { matchesFocus as matchesFocusOn, type Task, type TaskFocus } from '@daybook/domain';
import { isoDate } from '@/modules/core/utils/dates';

export type { TaskFocus } from '@daybook/domain';

export function matchesFocus(task: Task, focus: TaskFocus, day: Date, now = Date.now()): boolean {
  return matchesFocusOn(task, focus, isoDate(day), now);
}
