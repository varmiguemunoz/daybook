import { useEffect, useRef, useState } from 'react';

const UNDO_WINDOW_MS = 5_000;

export function useUndoableDelete(commit: (id: string) => void) {
  const [pending, setPending] = useState<string[]>([]);
  const timers = useRef(new Map<string, number>());

  function forget(id: string) {
    window.clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setPending(current => current.filter(entry => entry !== id));
  }

  function schedule(id: string) {
    setPending(current => [...current, id]);
    const timer = window.setTimeout(() => {
      forget(id);
      commit(id);
    }, UNDO_WINDOW_MS);
    timers.current.set(id, timer);
  }

  useEffect(() => {
    const active = timers.current;
    return () => {
      active.forEach((timer, id) => {
        window.clearTimeout(timer);
        commit(id);
      });
      active.clear();
    };
  }, [commit]);

  return { pending, schedule, undo: forget };
}
