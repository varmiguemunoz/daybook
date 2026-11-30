import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { Notification } from '@daybook/domain';
import { queryKeys, apiFetch } from '@/modules/core/services/api-client';

type Snapshot = Array<[readonly unknown[], Notification[] | undefined]>;

export function useNotifications(unreadOnly = false) {
  return useQuery({
    queryKey: queryKeys.notifications(unreadOnly),
    queryFn: () => apiFetch<Notification[]>(`/api/notifications${unreadOnly ? '?unread=true' : ''}`),
  });
}

function markRead(client: QueryClient, isTarget: (notification: Notification) => boolean): void {
  client.setQueryData<Notification[]>(queryKeys.notifications(false), list =>
    list?.map(notification => (isTarget(notification) ? { ...notification, read: true } : notification)),
  );
  client.setQueryData<Notification[]>(queryKeys.notifications(true), list => list?.filter(notification => !isTarget(notification)));
}

/** Marks notifications read in every cached list at once and restores them if the server refuses. */
function useReadMutation<Variables>(mutationFn: (variables: Variables) => Promise<unknown>, isTarget: (variables: Variables) => (notification: Notification) => boolean) {
  const client = useQueryClient();

  return useMutation<unknown, Error, Variables, Snapshot>({
    mutationFn,
    onMutate: async variables => {
      await client.cancelQueries({ queryKey: ['notifications'] });
      const snapshot = client.getQueriesData<Notification[]>({ queryKey: ['notifications'] });
      markRead(client, isTarget(variables));
      return snapshot;
    },
    onError: (_error, _variables, snapshot) => snapshot?.forEach(([key, data]) => client.setQueryData(key, data)),
  });
}

export function useMarkNotificationRead() {
  return useReadMutation(
    (id: string) => apiFetch<Notification>(`/api/notifications/${id}/read`, { method: 'PATCH' }),
    id => notification => notification.id === id,
  );
}

export function useMarkAllNotificationsRead() {
  return useReadMutation(
    () => apiFetch<{ updated: number }>('/api/notifications/read-all', { method: 'POST' }),
    () => () => true,
  );
}
