import { useId, type KeyboardEvent, type ReactNode } from 'react';
import { estimateSchema, RECURRENCES, type Member, type Task } from '@daybook/domain';
import { Avatar } from '@/modules/core/components/Avatar';
import { DatePicker } from '@/modules/core/components/DatePicker';
import { Icon } from '@/modules/core/components/Icon';
import { OptionMenu, type MenuOption } from '@/modules/core/components/OptionMenu';
import { DueBadge, PriorityPill, StatusPill } from '@/modules/core/components/vocab';
import { translate } from '@/modules/core/i18n/i18n';
import { formatDate } from '@/modules/core/utils/dates';
import { isComposing } from '@/modules/core/utils/keyboard';
import { useUpdateTask } from '../../services/queries';
import { useInlineDraft } from '../../hooks/use-inline-draft';
import { AssigneeMenu, DueMenu, PriorityMenu, StatusMenu } from '../TaskMenus';
import { TaskLabelsField } from './TaskLabelsField';

type Recurrence = Task['recurrence'];
type RecurrenceValue = NonNullable<Recurrence> | 'none';

function Property({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="td-prop">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function EmptyValue({ children }: { children: ReactNode }) {
  return <span className="td-empty">{children}</span>;
}

function AssigneeValue({ member }: { member: Member | undefined }) {
  return (
    <>
      <Avatar member={member} className="sm" tip={false} />
      {member ? <span className="trunc">{member.name}</span> : <EmptyValue>{translate('tasks.unassigned')}</EmptyValue>}
    </>
  );
}

function StartDateField({ task }: { task: Task }) {
  const update = useUpdateTask();
  return (
    <DatePicker
      label={translate('drawer.startDate')}
      value={task.startDate ?? ''}
      onChange={startDate => update.mutate({ id: task.id, patch: { startDate: startDate || null } })}
      className="pillbtn"
    >
      <Icon name="calendar-arrow-up" size={14} />
      {task.startDate ? formatDate(task.startDate) : <EmptyValue>{translate('drawer.noDate')}</EmptyValue>}
    </DatePicker>
  );
}

function DueValue({ task }: { task: Task }) {
  if (!task.dueDate) {
    return (
      <>
        <Icon name="calendar" size={14} />
        <EmptyValue>{translate('drawer.noDate')}</EmptyValue>
      </>
    );
  }
  return <DueBadge task={task} />;
}

function useEstimateDraft(task: Task) {
  const update = useUpdateTask();
  return useInlineDraft(task.estimate ?? '', value => {
    const next = value.trim().toLowerCase();
    if (!next) update.mutate({ id: task.id, patch: { estimate: null } });
    else if (estimateSchema.safeParse(next).success) update.mutate({ id: task.id, patch: { estimate: next } });
  });
}

function EstimateField({ task }: { task: Task }) {
  const hintId = useId();
  const estimate = useEstimateDraft(task);
  const trimmed = estimate.value.trim().toLowerCase();
  const invalid = estimate.editing && trimmed !== '' && !estimateSchema.safeParse(trimmed).success;

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && !isComposing(event)) event.currentTarget.blur();
    if (event.key === 'Escape') {
      event.preventDefault();
      estimate.cancel();
    }
  }

  return (
    <span className="td-est">
      <Icon name="hourglass" size={14} />
      <input
        className="td-inline-input"
        value={estimate.value}
        placeholder={translate('drawer.estimatePlaceholder')}
        aria-label={translate('drawer.estimate')}
        aria-invalid={invalid}
        aria-describedby={invalid ? hintId : undefined}
        maxLength={4}
        onFocus={estimate.start}
        onChange={event => estimate.change(event.target.value)}
        onBlur={estimate.finish}
        onKeyDown={onKeyDown}
      />
      {invalid && (
        <span id={hintId} className="td-hint bad">
          {translate('drawer.estimateHint')}
        </span>
      )}
    </span>
  );
}

function recurrenceOptions(): MenuOption<RecurrenceValue>[] {
  const values: RecurrenceValue[] = ['none', ...RECURRENCES];
  return values.map(value => ({ value, label: translate(`recurrence.${value}`) }));
}

function RecurrenceField({ task }: { task: Task }) {
  const update = useUpdateTask();
  const value: RecurrenceValue = task.recurrence ?? 'none';
  return (
    <OptionMenu
      label={translate('drawer.recurrence')}
      value={value}
      options={recurrenceOptions()}
      onSelect={next => update.mutate({ id: task.id, patch: { recurrence: next === 'none' ? null : next } })}
    >
      <Icon name="repeat" size={14} />
      {task.recurrence ? translate(`recurrence.${task.recurrence}`) : <EmptyValue>{translate('recurrence.none')}</EmptyValue>}
    </OptionMenu>
  );
}

export function TaskProperties({ task, members }: { task: Task; members: Member[] }) {
  const assignee = members.find(member => member.id === task.assigneeId);

  return (
    <dl className="td-props" aria-label={translate('drawer.properties')}>
      <Property label={translate('group.status')}>
        <StatusMenu task={task} className="pillbtn">
          <StatusPill status={task.status} />
        </StatusMenu>
      </Property>
      <Property label={translate('group.priority')}>
        <PriorityMenu task={task} className="pillbtn">
          <PriorityPill priority={task.priority} />
        </PriorityMenu>
      </Property>
      <Property label={translate('group.assignee')}>
        <AssigneeMenu task={task} members={members} className="pillbtn">
          <AssigneeValue member={assignee} />
        </AssigneeMenu>
      </Property>
      <Property label={translate('drawer.startDate')}>
        <StartDateField task={task} />
      </Property>
      <Property label={translate('tasks.dueDate')}>
        <DueMenu task={task} className="pillbtn">
          <DueValue task={task} />
        </DueMenu>
      </Property>
      <Property label={translate('drawer.estimate')}>
        <EstimateField task={task} />
      </Property>
      <Property label={translate('drawer.labels')}>
        <TaskLabelsField task={task} />
      </Property>
      <Property label={translate('drawer.recurrence')}>
        <RecurrenceField task={task} />
      </Property>
    </dl>
  );
}
