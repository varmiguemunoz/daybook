import { useState } from 'react';
import type { InsightScope as Scope } from '@daybook/domain';

const STORAGE_KEY = 'sprintos-home-scope';

function storedScope(): Scope {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'team' ? 'team' : 'me';
  } catch {
    return 'me';
  }
}

export function useHomeScope() {
  const [scope, setScope] = useState<Scope>(storedScope);

  function change(next: Scope) {
    setScope(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      return;
    }
  }

  return [scope, change] as const;
}
