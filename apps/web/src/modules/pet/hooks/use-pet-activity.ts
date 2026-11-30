import { useEffect } from 'react';
import { translate } from '@/modules/core/i18n/i18n';
import { usePetStore } from '../states/pet-store';
import { showPetBubble } from './pet-bubble';

const TYPING_IDLE_MS = 4_000;
const REST_AFTER_MS = 5 * 60_000;
const SLEEP_AFTER_MS = 15 * 60_000;
const WAKE_MS = 1_400;
const INTERACTIONS = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement) return true;
  return target instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'submit', 'range', 'color', 'file'].includes(target.type);
}

function wakeUp(): void {
  const { drowsiness, set } = usePetStore.getState();
  if (drowsiness === 'awake') return;
  set({ drowsiness: 'awake', waking: true });
  if (drowsiness === 'sleeping') showPetBubble(translate('pet.welcomeBack'));
  setTimeout(() => usePetStore.getState().set({ waking: false }), WAKE_MS);
}

/** Tracks typing, idleness and tab visibility to move the companion between work, rest, sleep and ready. */
export function usePetActivity(): void {
  useEffect(() => {
    const set = usePetStore.getState().set;
    let typingTimer: ReturnType<typeof setTimeout> | undefined;
    let restTimer: ReturnType<typeof setTimeout> | undefined;
    let sleepTimer: ReturnType<typeof setTimeout> | undefined;
    let hiddenAt = 0;

    function scheduleDrowsiness() {
      clearTimeout(restTimer);
      clearTimeout(sleepTimer);
      restTimer = setTimeout(() => set({ drowsiness: 'resting' }), REST_AFTER_MS);
      sleepTimer = setTimeout(() => set({ drowsiness: 'sleeping' }), SLEEP_AFTER_MS);
    }

    function onInteraction(event: Event) {
      wakeUp();
      scheduleDrowsiness();
      if (event.type !== 'keydown' || !isEditable(event.target)) return;
      set({ typing: true });
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => set({ typing: false }), TYPING_IDLE_MS);
    }

    function onVisibility() {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt && Date.now() - hiddenAt >= SLEEP_AFTER_MS) set({ drowsiness: 'sleeping' });
      hiddenAt = 0;
    }

    INTERACTIONS.forEach(type => window.addEventListener(type, onInteraction, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', onVisibility);
    scheduleDrowsiness();

    return () => {
      INTERACTIONS.forEach(type => window.removeEventListener(type, onInteraction, { capture: true }));
      document.removeEventListener('visibilitychange', onVisibility);
      [typingTimer, restTimer, sleepTimer].forEach(clearTimeout);
    };
  }, []);
}
