import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BulkTaskPatch, CreateTaskPayload, Task, UpdateTaskInput } from '@daybook/domain';
import { queryKeys, apiFetch } from '@/modules/core/services/api-client';
import { showToast } from '@/modules/core/components/Toast';
import { releaseHeldTasks, upsertById } from '@/modules/core/services/cache-updates';
import { toTask, toTasks } from '@/modules/core/services/normalize';
import { translate, type MessageKey } from '@/modules/core/i18n/i18n';

type Snapshot = { previous?: Task[] };

function fetchTasks(): Promise<Task[]> {
  return apiFetch<unknown[]>('/api/tasks').then(toTasks);
}

export function useTasks() {
  return useQuery({ queryKey: queryKeys.tasks, queryFn: fetchTasks });
}

/** Subscribes to one task only: the component re-renders when that task changes, not when any task does. */
export function useTask(id: string | null) {
  return useQuery({ queryKey: queryKeys.tasks, queryFn: fetchTasks, select: tasks => tasks.find(task => task.id === id) });
}

function savedTasks(result: unknown): Task[] {
  if (Array.isArray(result)) return result as Task[];
  return result && typeof result === 'object' && 'key' in result ? [result as Task] : [];
}

/** Applies the change at once, rolls back on failure and keeps the server's answer, without refetching the list. */
function useOptimisticTasks<Variables>(
  mutationFn: (variables: Variables) => Promise<unknown>,
  apply: (tasks: Task[], variables: Variables) => Task[],
  failure: MessageKey,
) {
  const client = useQueryClient();

  return useMutation<unknown, Error, Variables, Snapshot>({
    mutationKey: queryKeys.tasks,
    mutationFn,
    onMutate: async variables => {
      await client.cancelQueries({ queryKey: queryKeys.tasks });
      const previous = client.getQueryData<Task[]>(queryKeys.tasks);
      client.setQueryData<Task[]>(queryKeys.tasks, current => apply(current ?? [], variables));
      return { previous };
    },
    onError: (_error, _variables, snapshot) => {
      client.setQueryData(queryKeys.tasks, snapshot?.previous);
      showToast(translate(failure), 'error');
    },
    // Only the last overlapping save writes the server's answer, so an earlier response cannot undo a newer optimistic change.
    onSuccess: result => {
      if (client.isMutating({ mutationKey: queryKeys.tasks }) > 1) return;
      client.setQueryData<Task[]>(queryKeys.tasks, current => savedTasks(result).reduce<Task[] | undefined>(upsertById, current));
    },
    onSettled: () => {
      if (client.isMutating({ mutationKey: queryKeys.tasks }) > 1) return;
      releaseHeldTasks(client);
    },
  });
}

export function useCreateTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTaskPayload) => apiFetch<unknown>('/api/tasks', { method: 'POST', body: JSON.stringify(input) }).then(toTask),
    onSuccess: created => client.setQueryData<Task[]>(queryKeys.tasks, current => upsertById(current, created)),
  });
}

export function useUpdateTask() {
  return useOptimisticTasks(
    ({ id, patch }: { id: string; patch: UpdateTaskInput }) => apiFetch<Task>(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
    (tasks, { id, patch }) => tasks.map(task => (task.id === id ? { ...task, ...patch } : task)),
    'tasks.updateFailed',
  );
}

export function useUpdateTasks() {
  return useOptimisticTasks(
    ({ ids, patch }: { ids: string[]; patch: BulkTaskPatch }) => apiFetch<Task[]>('/api/tasks', { method: 'PATCH', body: JSON.stringify({ ids, patch }) }),
    (tasks, { ids, patch }) => tasks.map(task => (ids.includes(task.id) ? { ...task, ...patch } : task)),
    'tasks.updateManyFailed',
  );
}

export function useDeleteTasks() {
  return useOptimisticTasks(
    (ids: string[]) => apiFetch<{ deleted: number }>('/api/tasks', { method: 'DELETE', body: JSON.stringify({ ids }) }),
    (tasks, ids) => tasks.filter(task => !ids.includes(task.id)),
    'tasks.deleteFailed',
  );
}
