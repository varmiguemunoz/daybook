import { Fragment, memo } from 'react';
import type { Member, Task } from '@daybook/domain';
import { Icon } from '../../core/components/Icon';
import { EmptyState } from '../../core/components/EmptyState';
import { TaskCells } from './TableCells';
import { groupDefaults, groupTasks, sortTasks, type GroupBy, type SortBy, type TaskGroup } from '../lib/view-model';
import { useTaskUi } from '../../tasks/states/task-ui-store';
import type { useTaskSelection } from '../../tasks/hooks/use-task-selection';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';

export interface TableColumn {
  id: string;
  labelKey: MessageKey;
  width: number;
}

export const TABLE_COLUMNS: TableColumn[] = [
  { id: 'title', labelKey: 'tasks.columnTask', width: 340 },
  { id: 'status', labelKey: 'tasks.columnStatus', width: 132 },
  { id: 'priority', labelKey: 'tasks.columnPriority', width: 112 },
  { id: 'assignee', labelKey: 'tasks.columnAssignee', width: 156 },
  { id: 'due', labelKey: 'tasks.columnDue', width: 112 },
  { id: 'labels', labelKey: 'tasks.columnLabels', width: 180 },
  { id: 'estimate', labelKey: 'tasks.columnEstimate', width: 92 },
];

const COLUMN_IDS = TABLE_COLUMNS.map(column => column.id);

interface Props {
  tasks: Task[];
  members: Member[];
  memberById: Map<string, Member>;
  group: GroupBy;
  sort: SortBy;
  selection: ReturnType<typeof useTaskSelection>;
}

function TableHead({ selection }: Pick<Props, 'selection'>) {
  return (
    <thead>
      <tr>
        {TABLE_COLUMNS.map(column => (
          <th key={column.id} className={column.id === 'title' ? 'sticky' : ''} scope="col" style={{ width: column.width }}>
            <div className="thi">
              {column.id === 'title' && (
                <input type="checkbox" className="check" aria-label={translate('tasks.selectAll')} checked={selection.allSelected} onChange={selection.toggleAll} />
              )}
              {translate(column.labelKey)}
            </div>
          </th>
        ))}
      </tr>
    </thead>
  );
}

function GroupHeading({ group, entry }: { group: GroupBy; entry: TaskGroup }) {
  const openComposer = useTaskUi(state => state.openComposer);

  return (
    <tr className="grow-row">
      <td className="sticky" colSpan={TABLE_COLUMNS.length}>
        <span className="row" style={{ gap: 6 }}>
          {entry.name}
          <span className="faint" style={{ fontWeight: 500 }}>
            {entry.tasks.length}
          </span>
          <button className="ibtn ibtn-xs" type="button" aria-label={translate('tasks.addTaskTo', { name: entry.name })} onClick={() => openComposer(groupDefaults(group, entry.key))}>
            <Icon name="plus" size={13} />
          </button>
        </span>
      </td>
    </tr>
  );
}

interface TableRowProps {
  task: Task;
  assignee?: Member;
  members: Member[];
  selected: boolean;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
}

// Memoized for the same reason as the list rows: one edit should not re-render the whole table.
const TableRow = memo(function TableRow({ task, assignee, members, selected, onToggle, onOpen }: TableRowProps) {
  return (
    <tr className={selected ? 'sel' : ''} data-task-id={task.id} onClick={() => onOpen(task.id)} style={{ cursor: 'pointer' }}>
      <TaskCells columns={COLUMN_IDS} context={{ task, assignee, members, selected, onSelect: () => onToggle(task.id) }} />
    </tr>
  );
});

function TableBody({ groups, group, members, memberById, selection }: { groups: TaskGroup[] } & Omit<Props, 'tasks' | 'sort'>) {
  const openTask = useTaskUi(state => state.openTask);
  const openComposer = useTaskUi(state => state.openComposer);

  return (
    <tbody>
      {groups.map(entry => (
        <Fragment key={entry.key}>
          {group !== 'none' && <GroupHeading group={group} entry={entry} />}
          {entry.tasks.map(task => (
            <TableRow
              key={task.id}
              task={task}
              assignee={task.assigneeId ? memberById.get(task.assigneeId) : undefined}
              members={members}
              selected={selection.isSelected(task.id)}
              onToggle={selection.toggle}
              onOpen={openTask}
            />
          ))}
        </Fragment>
      ))}
      <tr>
        <td className="sticky" colSpan={TABLE_COLUMNS.length}>
          <button className="addrow" type="button" onClick={() => openComposer()}>
            <Icon name="plus" size={14} />
            {translate('tasks.newTask')}
          </button>
        </td>
      </tr>
    </tbody>
  );
}

export function Table({ tasks, members, memberById, group, sort, selection }: Props) {
  if (!tasks.length) return <EmptyState icon="search-x" title={translate('tasks.notFound')} text={translate('tasks.emptyText')} />;

  const groups = groupTasks(sortTasks(tasks, sort), group, members);
  const totalWidth = TABLE_COLUMNS.reduce((sum, column) => sum + column.width, 0);

  return (
    <div className="tbl-wrap hide-m">
      <table className="tbl" style={{ width: totalWidth }} aria-label={translate('tasks.tableLabel')}>
        <colgroup>
          {TABLE_COLUMNS.map(column => (
            <col key={column.id} style={{ width: column.width }} />
          ))}
        </colgroup>
        <TableHead selection={selection} />
        <TableBody groups={groups} group={group} members={members} memberById={memberById} selection={selection} />
      </table>
    </div>
  );
}
