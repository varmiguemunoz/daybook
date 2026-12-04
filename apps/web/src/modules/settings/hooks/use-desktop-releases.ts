import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/modules/core/services/api-client';
import { fetchDesktopReleases } from '../lib/desktop-releases';

const ONE_HOUR_MS = 3_600_000;

export function useDesktopReleases() {
  return useQuery({
    queryKey: queryKeys.desktopReleases,
    queryFn: fetchDesktopReleases,
    staleTime: ONE_HOUR_MS,
    retry: 1,
  });
}
