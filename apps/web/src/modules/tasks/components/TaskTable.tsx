import { useState } from 'react';
import type { Member, Priority, Task, TaskStatus } from '@daybook/domain';
import { Avatar } from '../../core/components/Avatar';
import { EmptyState } from '../../core/components/EmptyState';
import { Icon } from '../../core/components/Icon';
import { PriorityIcon, StatusIcon } from '../../core/components/vocab';
import { groupDefaults, groupTasks, type GroupBy, type TaskGroup } from '../../views/lib/view-model';
import { useTaskUi } from '../states/task-ui-store';
import type { useTaskSelection } from '../hooks/use-task-selection';
import { TaskRow } from './TaskRow';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';
import { moveFocusWithArrows } from '@/modules/core/hooks/use-roving-list';

type Selection = ReturnType<typeof useTaskSelection>;

const TEMPLATE = '30px minmax(160px,1fr) minmax(96px,126px) minmax(112px,150px) minmax(84px,108px) minmax(84px,104px) 40px';
const COLUMN_KEYS: MessageKey[] = ['tasks.columnStatus', 'tasks.columnAssignee', 'tasks.columnPriority', 'tasks.columnDue'];

interface Props {
  tasks: Task[];
  members: Member[];
  memberById: Map<string, Member>;
  group: GroupBy;
  selection: Selection;
}

function GroupIcon({ group, entry, memberById }: { group: GroupBy; entry: TaskGroup; memberById: Map<string, Member> }) {
  if (group === 'status') return <StatusIcon status={entry.key as TaskStatus} />;
  if (group === 'priority') return <PriorityIcon priority={entry.key as Priority} />;
  if (group === 'assignee') return <Avatar member={memberById.get(entry.key)} className="sm" tip={false} />;
  return null;
}

function GroupHeader({
  group,
  entry,
  collapsed,
  memberById,
  onToggle,
}: {
  group: GroupBy;
  entry: TaskGroup;
  collapsed: boolean;
  memberById: Map<string, Member>;
  onToggle: () => void;
}) {
  const openComposer = useTaskUi(state => state.openComposer);

  return (
    <div className="grp">
      <button
        className="ibtn ibtn-xs"
        type="button"
        aria-expanded={!collapsed}
        aria-label={translate(collapsed ? 'tasks.expand' : 'tasks.collapse', { name: entry.name })}
        onClick={onToggle}
      >
        <Icon name={collapsed ? 'chevron-right' : 'chevron-down'} size={13} />
      </button>
      <GroupIcon group={group} entry={entry} memberById={memberById} />
      <span>{entry.name}</span>
      <span className="cnt">{entry.tasks.length}</span>
      <button className="ibtn ibtn-xs" type="button" aria-label={translate('tasks.addTaskTo', { name: entry.name })} onClick={() => openComposer(groupDefaults(group, entry.key))}>
        <Icon name="plus" size={13} />
      </button>
    </div>
  );
}

function GroupRows({ group, entry, members, memberById, selection }: Omit<Props, 'tasks'> & { entry: TaskGroup }) {
  const [collapsed, setCollapsed] = useState(false);
  const openComposer = useTaskUi(state => state.openComposer);

  return (
    <>
      <GroupHeader group={group} entry={entry} collapsed={collapsed} memberById={memberById} onToggle={() => setCollapsed(!collapsed)} />
      {!collapsed &&
        entry.tasks.map(task => (
          <TaskRow
            key={task.id}
            task={task}
            assignee={task.assigneeId ? memberById.get(task.assigneeId) : undefined}
            members={members}
            template={TEMPLATE}
            selected={selection.isSelected(task.id)}
            onToggle={selection.toggle}
          />
        ))}
      {!collapsed && (
        <button className="addrow" type="button" onClick={() => openComposer(groupDefaults(group, entry.key))}>
          <Icon name="plus" size={14} />
          {translate('tasks.addTask')}
        </button>
      )}
    </>
  );
}

export function TaskTable({ tasks, members, memberById, group, selection }: Props) {
  if (!tasks.length) return <EmptyState icon="list-checks" title={translate('tasks.emptyTitle')} text={translate('tasks.emptyText')} />;

  return (
    <div className="tlist" role="table" aria-label={translate('tasks.listLabel')} onKeyDown={event => moveFocusWithArrows(event, '.trow')}>
      <div className="thead" style={{ ['--cols' as string]: TEMPLATE }} role="row">
        <div>
          <input type="checkbox" className="check" aria-label={translate('tasks.selectAll')} checked={selection.allSelected} onChange={selection.toggleAll} />
        </div>
        <div>{translate('tasks.columnTask')}</div>
        {COLUMN_KEYS.map(key => (
          <div key={key}>{translate(key)}</div>
        ))}
        <div />
      </div>
      {groupTasks(tasks, group, members).map(entry => (
        <GroupRows key={entry.key} group={group} entry={entry} members={members} memberById={memberById} selection={selection} />
      ))}
    </div>
  );
}
