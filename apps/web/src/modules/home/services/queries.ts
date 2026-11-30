import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { InsightScope, Insights } from '@daybook/domain';
import { useI18n } from '@/modules/core/i18n/i18n';
import { apiFetch, queryKeys } from '@/modules/core/services/api-client';

function fetchInsights(scope: InsightScope, timeZone: string): Promise<Insights> {
  const params = new URLSearchParams({ scope, tz: timeZone });
  return apiFetch<Insights>(`/api/insights?${params}`);
}

export function useInsights(scope: InsightScope) {
  const timeZone = useI18n(state => state.timeZone);
  return useQuery({
    queryKey: queryKeys.insights(scope, timeZone),
    queryFn: () => fetchInsights(scope, timeZone),
    placeholderData: keepPreviousData,
  });
}
