import type { Member, Priority, TaskStatus } from '@daybook/domain';
import { PRIORITIES, TASK_STATUSES } from '@daybook/domain';
import type { MenuOption } from '../../core/components/OptionMenu';
import { Avatar } from '../../core/components/Avatar';
import { PriorityIcon, StatusIcon } from '../../core/components/vocab';
import { UNASSIGNED } from '../../views/lib/view-model';
import { translate } from '@/modules/core/i18n/i18n';
import { priorityName, statusName } from '@/modules/core/i18n/vocab-names';

export function statusOptions(): MenuOption<TaskStatus>[] {
  return TASK_STATUSES.map(status => ({
    value: status,
    label: statusName(status),
    icon: <StatusIcon status={status} size={14} />,
  }));
}

export function priorityOptions(): MenuOption<Priority>[] {
  return PRIORITIES.map(priority => ({
    value: priority,
    label: priorityName(priority),
    icon: <PriorityIcon priority={priority} size={14} />,
  }));
}

export function assigneeOptions(members: Member[]): MenuOption<string>[] {
  const active = members.filter(member => member.status === 'active');
  return [
    { value: UNASSIGNED, label: translate('tasks.unassigned'), icon: <Avatar member={undefined} className="sm" tip={false} /> },
    ...active.map(member => ({ value: member.id, label: member.name, icon: <Avatar member={member} className="sm" tip={false} /> })),
  ];
}
