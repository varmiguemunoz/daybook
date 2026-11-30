import { ErrorState, ViewSkeleton } from '@/modules/core/components/ViewState';
import { translate } from '@/modules/core/i18n/i18n';
import { PageHeader } from '../modules/core/components/PageHeader';
import { ViewModeSwitch } from '../modules/views/components/ViewModeSwitch';
import { ViewToolbar } from '../modules/views/components/ViewToolbar';
import { Board } from '../modules/views/components/Board';
import { useTaskView } from '../modules/tasks/hooks/use-task-view';
import { NewTaskButton } from '../modules/tasks/components/NewTaskButton';
import { TaskFilters } from '../modules/tasks/components/TaskFilters';

export function BoardPage() {
  const view = useTaskView('board');

  return (
    <div className="page flush">
      <PageHeader title={translate('views.boardTitle')} subtitle={translate('views.boardSubtitle')} action={<NewTaskButton />} />
      <ViewToolbar
        query={view.query}
        onQuery={view.setQuery}
        filter={<TaskFilters filter={view.filter} members={view.members} onChange={view.setFilter} />}
        right={<ViewModeSwitch active="/board" />}
      />
      {view.isLoading && <ViewSkeleton variant="board" />}
      {view.error && <ErrorState />}
      {!view.isLoading && !view.error && <Board tasks={view.tasks} members={view.members} memberById={view.memberById} />}
    </div>
  );
}
