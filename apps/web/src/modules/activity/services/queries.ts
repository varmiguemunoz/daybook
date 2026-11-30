import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import type { ActivityKind, ActivityPage } from '@daybook/domain';
import { apiFetch, queryKeys } from '@/modules/core/services/api-client';

const PAGE_SIZE = 30;

export interface ActivityFilter {
  kind: ActivityKind;
  actorId: string | null;
}

function feedUrl({ kind, actorId }: ActivityFilter, cursor: string | null): string {
  const params = new URLSearchParams({ limit: String(PAGE_SIZE), kind });
  if (actorId) params.set('actor', actorId);
  if (cursor) params.set('before', cursor);
  return `/api/activity?${params}`;
}

export function useActivityFeed(filter: ActivityFilter) {
  return useInfiniteQuery({
    queryKey: queryKeys.activityFeed(filter.kind, filter.actorId),
    queryFn: ({ pageParam }) => apiFetch<ActivityPage>(feedUrl(filter, pageParam)),
    initialPageParam: null as string | null,
    getNextPageParam: page => page.nextCursor,
    placeholderData: keepPreviousData,
  });
}
