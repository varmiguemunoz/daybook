import { useState } from 'react';

export function useInlineDraft(saved: string, commit: (value: string) => void) {
  const [draft, setDraft] = useState<string | null>(null);

  return {
    value: draft ?? saved,
    editing: draft !== null,
    start: () => setDraft(current => current ?? saved),
    change: (value: string) => setDraft(value),
    cancel: () => setDraft(null),
    finish: () => {
      if (draft !== null && draft !== saved) commit(draft);
      setDraft(null);
    },
  };
}
