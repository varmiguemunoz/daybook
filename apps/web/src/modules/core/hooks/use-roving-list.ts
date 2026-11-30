import { useState, type FocusEvent, type KeyboardEvent } from 'react';
import { hasModifier, isTypingTarget } from '@/modules/core/utils/keyboard';

const ATTRIBUTE = 'data-roving-id';
const SELECTOR = `[${ATTRIBUTE}]`;

export function nextFocusTarget(items: HTMLElement[], current: HTMLElement, key: string): HTMLElement | undefined {
  const index = items.indexOf(current);
  const targets: Record<string, number> = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1 };
  const next = targets[key];
  if (next === undefined) return undefined;
  return items[Math.max(0, Math.min(items.length - 1, next))];
}

export function moveFocusWithArrows(event: KeyboardEvent<HTMLElement>, selector: string): void {
  if (hasModifier(event) || isTypingTarget(event.target)) return;
  const current = (event.target as HTMLElement).closest<HTMLElement>(selector);
  if (!current) return;
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>(selector)];
  const target = nextFocusTarget(items, current, event.key);
  if (!target) return;
  event.preventDefault();
  target.focus();
  target.scrollIntoView({ block: 'nearest' });
}

export function useRovingList(ids: string[]) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const focusableId = activeId && ids.includes(activeId) ? activeId : ids[0];

  return {
    itemProps: (id: string) => ({ [ATTRIBUTE]: id, tabIndex: id === focusableId ? 0 : -1 }),
    containerProps: {
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => moveFocusWithArrows(event, SELECTOR),
      onFocus: (event: FocusEvent<HTMLElement>) => {
        const id = (event.target as HTMLElement).getAttribute(ATTRIBUTE);
        if (id) setActiveId(id);
      },
    },
  };
}
