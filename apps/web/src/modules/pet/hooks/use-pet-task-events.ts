import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { translate } from '@/modules/core/i18n/i18n';
import { usePetStore } from '../states/pet-store';
import { showPetBubble } from './pet-bubble';

const CELEBRATE_MS = 1_700;
const CELEBRATE_COOLDOWN_MS = 10_000;

function closesATask(variables: unknown): boolean {
  const patch = (variables as { patch?: { status?: string } } | undefined)?.patch;
  return patch?.status === 'done';
}

/** Celebrates when the user closes a task and shows work while anything is saving. */
export function usePetTaskEvents(): void {
  const client = useQueryClient();

  useEffect(() => {
    const cache = client.getMutationCache();
    let lastCelebration = 0;

    return cache.subscribe(event => {
      const set = usePetStore.getState().set;
      set({ saving: client.isMutating() > 0 });
      if (event.type !== 'updated' || event.action.type !== 'success') return;
      if (!closesATask(event.mutation.state.variables)) return;
      if (Date.now() - lastCelebration < CELEBRATE_COOLDOWN_MS) return;
      lastCelebration = Date.now();
      set({ celebrating: true });
      showPetBubble(translate('pet.taskClosed'), { urgent: true });
      setTimeout(() => usePetStore.getState().set({ celebrating: false }), CELEBRATE_MS);
    });
  }, [client]);
}
