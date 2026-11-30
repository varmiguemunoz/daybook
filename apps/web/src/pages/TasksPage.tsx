import { useState } from 'react';
import { ErrorState, ViewSkeleton } from '@/modules/core/components/ViewState';
import { translate } from '@/modules/core/i18n/i18n';
import { PageHeader } from '../modules/core/components/PageHeader';
import type { GroupBy } from '../modules/views/lib/view-model';
import { ViewModeSwitch } from '../modules/views/components/ViewModeSwitch';
import { ViewToolbar } from '../modules/views/components/ViewToolbar';
import { useTaskView } from '../modules/tasks/hooks/use-task-view';
import { useTaskSelection } from '../modules/tasks/hooks/use-task-selection';
import { NewTaskButton } from '../modules/tasks/components/NewTaskButton';
import { TaskFilters } from '../modules/tasks/components/TaskFilters';
import { TaskTable } from '../modules/tasks/components/TaskTable';
import { BulkActionsBar } from '../modules/tasks/components/BulkActionsBar';

const GROUP_ORDER: GroupBy[] = ['status', 'priority', 'assignee', 'none'];

export function TasksPage() {
  const view = useTaskView('tasks');
  const [group, setGroup] = useState<GroupBy>('status');
  const selection = useTaskSelection(view.tasks.map(task => task.id));
  const nextGroup = GROUP_ORDER[(GROUP_ORDER.indexOf(group) + 1) % GROUP_ORDER.length] ?? 'status';

  return (
    <div className="page flush">
      <PageHeader title={translate('views.tasksTitle')} subtitle={translate('views.tasksSubtitle')} action={<NewTaskButton />} />
      <ViewToolbar
        query={view.query}
        onQuery={view.setQuery}
        filter={<TaskFilters filter={view.filter} members={view.members} onChange={view.setFilter} />}
        groupLabel={translate(`group.${group}`)}
        onCycleGroup={() => setGroup(nextGroup)}
        right={<ViewModeSwitch active="/tasks" />}
      />
      {view.isLoading && <ViewSkeleton variant="list" />}
      {view.error && <ErrorState />}
      {!view.isLoading && !view.error && (
        <TaskTable tasks={view.tasks} members={view.members} memberById={view.memberById} group={group} selection={selection} />
      )}
      <BulkActionsBar ids={selection.selectedIds} members={view.members} onClear={selection.clear} />
    </div>
  );
}
