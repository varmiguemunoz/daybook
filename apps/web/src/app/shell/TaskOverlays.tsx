import { lazy, Suspense, useEffect } from 'react';
import { ErrorBoundary } from '@/modules/core/components/ErrorBoundary';
import { showToast } from '@/modules/core/components/Toast';
import { translate } from '@/modules/core/i18n/i18n';
import { useTaskLink } from '@/modules/tasks/hooks/use-task-link';
import { useTaskUi } from '@/modules/tasks/states/task-ui-store';

const TaskComposer = lazy(() => import('../../modules/tasks/components/TaskComposer').then(module => ({ default: module.TaskComposer })));
const TaskDrawer = lazy(() => import('../../modules/tasks/components/TaskDrawer').then(module => ({ default: module.TaskDrawer })));

function ClosedAfterCrash() {
  const closeTask = useTaskUi(state => state.closeTask);
  const closeComposer = useTaskUi(state => state.closeComposer);

  useEffect(() => {
    closeTask();
    closeComposer();
    showToast(translate('errors.blockTitle'), 'error');
  }, [closeTask, closeComposer]);

  return null;
}

export function TaskOverlays() {
  const composerOpen = useTaskUi(state => state.composer !== null);
  const openTaskId = useTaskUi(state => state.openTaskId);
  useTaskLink();

  return (
    <ErrorBoundary key={openTaskId ?? 'none'} name="task-overlays" fallback={() => <ClosedAfterCrash />}>
      <Suspense fallback={null}>
        {composerOpen && <TaskComposer />}
        {openTaskId && <TaskDrawer />}
      </Suspense>
    </ErrorBoundary>
  );
}
