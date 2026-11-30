import { useEffect, useState } from 'react';
import { useMutationState } from '@tanstack/react-query';
import { queryKeys } from '@/modules/core/services/api-client';

export type SaveState = 'idle' | 'saving' | 'saved' | 'failed';

const VISIBLE_MS = { saved: 2_000, failed: 5_000 };

function useLatestTaskSave() {
  const saves = useMutationState({
    filters: { mutationKey: queryKeys.tasks },
    select: mutation => ({ status: mutation.state.status, submittedAt: mutation.state.submittedAt }),
  });
  const latest = saves.reduce<(typeof saves)[number] | undefined>((last, save) => (!last || save.submittedAt >= last.submittedAt ? save : last), undefined);
  return { latest, pending: saves.some(save => save.status === 'pending') };
}

export function useSaveState(): SaveState {
  const { latest, pending } = useLatestTaskSave();
  const latestAt = latest?.submittedAt ?? 0;
  const [dismissedAt, setDismissedAt] = useState(latestAt);
  const settled = latest?.status === 'error' ? 'failed' : 'saved';
  const visible = latestAt > dismissedAt;

  useEffect(() => {
    if (pending || !visible) return;
    const timer = window.setTimeout(() => setDismissedAt(latestAt), VISIBLE_MS[settled]);
    return () => window.clearTimeout(timer);
  }, [pending, visible, latestAt, settled]);

  if (pending) return 'saving';
  return visible ? settled : 'idle';
}
