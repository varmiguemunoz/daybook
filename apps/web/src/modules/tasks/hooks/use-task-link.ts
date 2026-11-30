import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTasks } from '../services/queries';
import { useTaskUi } from '../states/task-ui-store';

const PARAM = 'task';

export function taskLink(key: string): string {
  const url = new URL(window.location.href);
  url.searchParams.set(PARAM, key);
  return url.toString();
}

function useOpenLinkedTaskOnce() {
  const [params] = useSearchParams();
  const { data: tasks } = useTasks();
  const openTask = useTaskUi(state => state.openTask);
  const handled = useRef(false);
  const linked = params.get(PARAM);

  useEffect(() => {
    if (handled.current || !tasks) return;
    handled.current = true;
    const match = linked ? tasks.find(task => task.key === linked || task.id === linked) : undefined;
    if (match) openTask(match.id);
  }, [linked, tasks, openTask]);

  return handled;
}

export function useTaskLink() {
  const [params, setParams] = useSearchParams();
  const { data: tasks } = useTasks();
  const openTaskId = useTaskUi(state => state.openTaskId);
  const handled = useOpenLinkedTaskOnce();
  const openKey = tasks?.find(task => task.id === openTaskId)?.key ?? null;
  const linked = params.get(PARAM);

  useEffect(() => {
    if (!handled.current || openKey === linked) return;
    setParams(
      current => {
        const next = new URLSearchParams(current);
        if (openKey) next.set(PARAM, openKey);
        else next.delete(PARAM);
        return next;
      },
      { replace: true },
    );
  }, [openKey, linked, setParams, handled]);
}
