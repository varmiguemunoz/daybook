import type { LabelId, Priority, Role, TaskStatus } from '@daybook/domain';
import { translate } from './i18n';

export function statusName(status: TaskStatus): string {
  return translate(`status.${status}`);
}

export function priorityName(priority: Priority): string {
  return translate(`priority.${priority}`);
}

export function labelName(label: LabelId): string {
  return translate(`label.${label}`);
}

export function taskCount(count: number): string {
  return translate(count === 1 ? 'tasks.countOne' : 'tasks.countMany', { count });
}

export function roleName(role: Role): string {
  return translate(`roles.${role}`);
}
