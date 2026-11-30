import { announce } from '@/modules/core/components/Announcer';
import { usePetStore } from '../states/pet-store';

const BUBBLE_MS = 8_000;
const BUBBLE_GAP_MS = 10 * 60_000;

let lastBubbleAt = 0;
let hideTimer: ReturnType<typeof setTimeout> | undefined;

/** Shows a short message beside the companion; ordinary messages wait at least ten minutes between them. */
export function showPetBubble(text: string, { urgent = false } = {}): void {
  const { visibility, set } = usePetStore.getState();
  if (visibility !== 'shown') return;
  if (!urgent && Date.now() - lastBubbleAt < BUBBLE_GAP_MS) return;
  lastBubbleAt = Date.now();
  set({ bubble: text });
  announce(text);
  clearTimeout(hideTimer);
  hideTimer = setTimeout(hidePetBubble, BUBBLE_MS);
}

export function hidePetBubble(): void {
  clearTimeout(hideTimer);
  usePetStore.getState().set({ bubble: null });
}
