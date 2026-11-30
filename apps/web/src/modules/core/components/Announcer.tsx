import { useEffect, useState } from 'react';

type Urgency = 'polite' | 'assertive';

const ANNOUNCE_DELAY_MS = 120;
const listeners = new Set<(message: string, urgency: Urgency) => void>();

export function announce(message: string, urgency: Urgency = 'polite'): void {
  for (const listener of listeners) listener(message, urgency);
}

function useRegionText(urgency: Urgency): string {
  const [text, setText] = useState('');

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const listener = (message: string, target: Urgency) => {
      if (target !== urgency) return;
      setText('');
      clearTimeout(timer);
      timer = setTimeout(() => setText(message), ANNOUNCE_DELAY_MS);
    };
    listeners.add(listener);
    return () => {
      clearTimeout(timer);
      listeners.delete(listener);
    };
  }, [urgency]);

  return text;
}

export function Announcer() {
  const polite = useRegionText('polite');
  const assertive = useRegionText('assertive');

  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {polite}
      </div>
      <div className="sr-only" role="alert" aria-atomic="true">
        {assertive}
      </div>
    </>
  );
}
