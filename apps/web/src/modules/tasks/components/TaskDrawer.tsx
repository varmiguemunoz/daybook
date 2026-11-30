import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Task } from '@daybook/domain';
import { Dialog } from '@/modules/core/components/Dialog';
import { announce } from '@/modules/core/components/Announcer';
import { queryKeys } from '@/modules/core/services/api-client';
import { translate } from '@/modules/core/i18n/i18n';
import { timeAgo } from '@/modules/core/utils/dates';
import { hasModifier, isTypingTarget } from '@/modules/core/utils/keyboard';
import { CommentThread } from '@/modules/comments/components/CommentThread';
import { SafeBlock } from '@/modules/core/components/ErrorBoundary';
import { useMembers } from '@/modules/members/services/queries';
import { useTask } from '../services/queries';
import { useTaskUi } from '../states/task-ui-store';
import { neighborTaskId, type Step } from '../lib/task-neighbors';
import { TaskDrawerHeader } from './drawer/TaskDrawerHeader';
import { TaskTitle } from './drawer/TaskTitle';
import { TaskProperties } from './drawer/TaskProperties';
import { TaskDescription } from './drawer/TaskDescription';

const STEP_KEYS: Record<string, Step> = { ArrowLeft: -1, ArrowRight: 1 };

function TaskMeta({ task }: { task: Task }) {
  return (
    <p className="td-meta">
      {translate('drawer.created', { time: timeAgo(task.createdAt) })} · {translate('drawer.updated', { time: timeAgo(task.updatedAt) })}
      <span className="td-keys" aria-hidden="true">
        {translate('drawer.switchHint')}
      </span>
    </p>
  );
}

function useTaskStepper(task: Task | undefined, panel: RefObject<HTMLElement | null>) {
  const client = useQueryClient();
  const openTask = useTaskUi(state => state.openTask);

  function step(direction: Step) {
    if (!task) return;
    const nextId = neighborTaskId(task.id, direction);
    if (!nextId) return;
    openTask(nextId);
    const next = client.getQueryData<Task[]>(queryKeys.tasks)?.find(entry => entry.id === nextId);
    if (next) announce(`${next.key}: ${next.title}`);
    requestAnimationFrame(() => {
      if (!panel.current?.contains(document.activeElement)) panel.current?.focus();
    });
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const direction = STEP_KEYS[event.key];
    if (!direction || hasModifier(event) || isTypingTarget(event.target)) return;
    event.preventDefault();
    step(direction);
  }

  const canStep: Record<Step, boolean> = { [-1]: Boolean(task && neighborTaskId(task.id, -1)), 1: Boolean(task && neighborTaskId(task.id, 1)) };
  return { step, onKeyDown, canStep };
}

function useCloseWhenGone(task: Task | undefined, loaded: boolean, close: () => void) {
  useEffect(() => {
    if (loaded && !task) close();
  }, [loaded, task, close]);
}

export function TaskDrawer() {
  const taskId = useTaskUi(state => state.openTaskId);
  const close = useTaskUi(state => state.closeTask);
  const { data: task, isSuccess } = useTask(taskId);
  const { data: members = [] } = useMembers();
  const panel = useRef<HTMLElement>(null);
  const stepper = useTaskStepper(task, panel);
  useCloseWhenGone(task, isSuccess, close);

  if (!task) return null;

  return (
    <Dialog className="drawer-wrap" onClose={close} aria-label={`${task.key}: ${task.title}`}>
      <aside ref={panel} className="drawer td-drawer enter" tabIndex={-1} data-autofocus onKeyDown={stepper.onKeyDown}>
        <TaskDrawerHeader task={task} canStep={stepper.canStep} onStep={stepper.step} onClose={close} />
        <div key={task.id} className="drawer-b td-body">
          <TaskTitle task={task} />
          <SafeBlock name="task-properties">
            <TaskProperties task={task} members={members} />
          </SafeBlock>
          <SafeBlock name="task-description">
            <TaskDescription task={task} />
          </SafeBlock>
          <TaskMeta task={task} />
          <SafeBlock name="task-comments">
            <CommentThread task={task} />
          </SafeBlock>
        </div>
      </aside>
    </Dialog>
  );
}
