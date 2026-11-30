import { memo } from 'react';
import type { Member, Task } from '@daybook/domain';
import { Icon } from '../../core/components/Icon';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Avatar } from '../../core/components/Avatar';
import { DueBadge, PriorityIcon, ProgressBar, StatusIcon } from '../../core/components/vocab';
import { TaskLabelChips } from '@/modules/labels/components/TaskLabelChips';
import { subtaskProgress } from '../lib/view-model';
import { useTaskUi } from '../../tasks/states/task-ui-store';
import { useUpdateTask } from '../../tasks/services/queries';
import { AssigneeMenu, DueMenu, PriorityMenu } from '../../tasks/components/TaskMenus';
import { translate } from '@/modules/core/i18n/i18n';

interface CardProps {
  task: Task;
  members: Member[];
  memberById: Map<string, Member>;
}

function CardLabels({ task }: { task: Task }) {
  if (!task.labels.length) return null;
  return (
    <div className="labels">
      <TaskLabelChips ids={task.labels} />
    </div>
  );
}

function CardSubtaskBar({ task }: { task: Task }) {
  if (!task.subtasks.length) return null;
  const done = task.subtasks.filter(subtask => subtask.done).length;
  const percent = subtaskProgress(task);

  return (
    <div className="subp">
      <Icon name="list-checks" size={12} />
      <span className="num">
        {done}/{task.subtasks.length}
      </span>
      <ProgressBar value={percent} tone={done === task.subtasks.length ? 'green' : ''} />
    </div>
  );
}

function CardMeta({ task, members, memberById }: CardProps) {
  const assignee = task.assigneeId ? memberById.get(task.assigneeId) : undefined;

  return (
    <div className="meta">
      <span className="key">{task.key}</span>
      <PriorityMenu task={task} className="m">
        <PriorityIcon priority={task.priority} size={13} />
      </PriorityMenu>
      {task.dueDate && (
        <DueMenu task={task} className="m">
          <DueBadge task={task} />
        </DueMenu>
      )}
      {task.recurrence && (
        <span className="m" data-tip={translate('tasks.repeats', { value: task.recurrence ? translate(`recurrence.${task.recurrence}`) : '' })}>
          <Icon name="repeat" size={12} />
        </span>
      )}
      <span style={{ marginLeft: 'auto' }}>
        <AssigneeMenu task={task} members={members} className="m">
          <Avatar member={assignee} className="sm" tip={false} />
        </AssigneeMenu>
      </span>
    </div>
  );
}

function CardActions({ task }: { task: Task }) {
  const update = useUpdateTask();
  const openTask = useTaskUi(state => state.openTask);
  const done = task.status === 'done';

  return (
    <div className="hacts" onPointerDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()}>
      <button
        className="ibtn ibtn-xs"
        type="button"
        data-tip={translate(done ? 'tasks.reopen' : 'tasks.markComplete')}
        aria-label={translate(done ? 'tasks.reopen' : 'tasks.markComplete')}
        onClick={() => update.mutate({ id: task.id, patch: { status: done ? 'todo' : 'done' } })}
      >
        <Icon name={done ? 'rotate-ccw' : 'check'} size={13} />
      </button>
      <button
        className="ibtn ibtn-xs"
        type="button"
        data-tip={translate('tasks.editShort')}
        aria-label={translate('tasks.edit', { key: task.key })}
        onClick={() => openTask(task.id)}
      >
        <Icon name="pencil" size={12} />
      </button>
    </div>
  );
}

export function BoardCardView({ task, members, memberById }: CardProps) {
  return (
    <div className={`kcard ${task.status === 'done' ? 'done' : ''}`.trim()} aria-label={task.title}>
      <CardLabels task={task} />
      <div className="top">
        {task.status === 'done' && (
          <span className="done-ic" style={{ margin: '2px 7px 0 0', display: 'inline-flex' }} aria-label={translate('tasks.done')}>
            <StatusIcon status="done" size={14} />
          </span>
        )}
        <div className="title">{task.title}</div>
      </div>
      <CardSubtaskBar task={task} />
      <CardMeta task={task} members={members} memberById={memberById} />
      <CardActions task={task} />
    </div>
  );
}

// Memoized so moving or editing one card does not re-render every card on the board.
export const BoardCard = memo(function BoardCard({ task, members, memberById }: CardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const openTask = useTaskUi(state => state.openTask);
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1, cursor: 'grab' };
  return (
    <div ref={setNodeRef} style={style} data-task-id={task.id} onClick={() => openTask(task.id)} {...attributes} {...listeners}>
      <BoardCardView task={task} members={members} memberById={memberById} />
    </div>
  );
});
