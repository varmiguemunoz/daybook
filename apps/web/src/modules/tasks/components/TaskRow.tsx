import { memo } from 'react';
import type { Member, Task } from '@daybook/domain';
import { Avatar } from '../../core/components/Avatar';
import { Icon } from '../../core/components/Icon';
import { PriorityPill, StatusPill } from '../../core/components/vocab';
import { isOverdue, relativeDate } from '../../core/utils/dates';
import { useTaskUi } from '../states/task-ui-store';
import { AssigneeMenu, DueMenu, PriorityMenu, StatusMenu } from './TaskMenus';
import { translate } from '@/modules/core/i18n/i18n';

interface TaskRowProps {
  task: Task;
  assignee?: Member;
  members: Member[];
  template: string;
  selected: boolean;
  onToggle: (id: string) => void;
}

function dueClass(task: Task): string {
  if (!task.dueDate) return 'pillbtn empty';
  return isOverdue(task.dueDate, task.status) ? 'pillbtn over' : 'pillbtn';
}

function TaskRowCells({ task, assignee, members }: Pick<TaskRowProps, 'task' | 'assignee' | 'members'>) {
  return (
    <>
      <div className="c-meta c-status">
        <StatusMenu task={task}>
          <StatusPill status={task.status} />
        </StatusMenu>
      </div>
      <div className="c-meta c-assignee">
        <AssigneeMenu task={task} members={members} className={`pillbtn ${assignee ? '' : 'empty'}`.trim()}>
          <Avatar member={assignee} className="sm" tip={false} />
          <span className="trunc">{assignee ? assignee.name : translate('tasks.unassigned')}</span>
        </AssigneeMenu>
      </div>
      <div className="c-meta c-priority">
        <PriorityMenu task={task} className={`pillbtn ${task.priority === 'none' ? 'empty' : ''}`.trim()}>
          <PriorityPill priority={task.priority} />
        </PriorityMenu>
      </div>
      <div className="c-meta c-due">
        <DueMenu task={task} className={dueClass(task)}>
          <Icon name="calendar" size={13} />
          <span className={task.dueDate ? 'num' : ''}>{task.dueDate ? relativeDate(task.dueDate) : translate('tasks.setDate')}</span>
        </DueMenu>
      </div>
    </>
  );
}

// Memoized: one edit in a long list re-rendered every row twice (800 renders for 400 tasks). Rows now re-render only when their own task changes.
export const TaskRow = memo(function TaskRow({ task, assignee, members, template, selected, onToggle }: TaskRowProps) {
  const openTask = useTaskUi(state => state.openTask);
  const isOpen = useTaskUi(state => state.openTaskId === task.id);

  return (
    <div
      className={`trow ${task.status === 'done' ? 'done' : ''} ${selected ? 'sel' : ''} ${isOpen ? 'open' : ''}`.replace(/\s+/g, ' ').trim()}
      style={{ ['--cols' as string]: template }}
      onClick={() => openTask(task.id)}
      onKeyDown={event => event.key === 'Enter' && event.target === event.currentTarget && openTask(task.id)}
      role="row"
      tabIndex={0}
      data-task-id={task.id}
    >
      <div className="c-check" onClick={event => event.stopPropagation()}>
        <input type="checkbox" className="check" aria-label={translate('tasks.select', { title: task.title })} checked={selected} onChange={() => onToggle(task.id)} />
      </div>
      <div className="ttl">
        <span className="key">{task.key}</span>
        <span className="tt">{task.title}</span>
      </div>
      <TaskRowCells task={task} assignee={assignee} members={members} />
      <div className="c-more">
        <button
          className="ibtn ibtn-sm"
          type="button"
          aria-label={translate('tasks.open', { key: task.key })}
          onClick={event => {
            event.stopPropagation();
            openTask(task.id);
          }}
        >
          <Icon name="ellipsis" size={15} />
        </button>
      </div>
    </div>
  );
});
