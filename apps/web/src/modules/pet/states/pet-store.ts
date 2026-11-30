import { create } from 'zustand';

export type PetMood = 'idle' | 'work' | 'celebrate' | 'rest' | 'sleep' | 'ready';
export type PetVisibility = 'shown' | 'minimized' | 'hidden';
type Drowsiness = 'awake' | 'resting' | 'sleeping';

const VISIBILITY_KEY = 'sprintos-pet';
const VISIBILITIES: PetVisibility[] = ['shown', 'minimized', 'hidden'];

function storedVisibility(): PetVisibility {
  try {
    const value = localStorage.getItem(VISIBILITY_KEY) as PetVisibility | null;
    return value && VISIBILITIES.includes(value) ? value : 'shown';
  } catch {
    return 'shown';
  }
}

interface PetState {
  typing: boolean;
  saving: boolean;
  celebrating: boolean;
  waking: boolean;
  drowsiness: Drowsiness;
  forcedMood: PetMood | null;
  visibility: PetVisibility;
  bubble: string | null;
  set: (patch: Partial<Omit<PetState, 'set' | 'setVisibility'>>) => void;
  setVisibility: (visibility: PetVisibility) => void;
}

export const usePetStore = create<PetState>(set => ({
  typing: false,
  saving: false,
  celebrating: false,
  waking: false,
  drowsiness: 'awake',
  forcedMood: null,
  visibility: storedVisibility(),
  bubble: null,
  set: patch => set(patch),
  setVisibility: visibility => {
    try {
      localStorage.setItem(VISIBILITY_KEY, visibility);
    } catch {
      // Storage can be blocked; the choice still applies for this session.
    }
    set({ visibility });
  },
}));

export function selectMood(state: PetState): PetMood {
  if (state.forcedMood) return state.forcedMood;
  if (state.celebrating) return 'celebrate';
  if (state.typing || state.saving) return 'work';
  if (state.waking) return 'ready';
  if (state.drowsiness === 'sleeping') return 'sleep';
  if (state.drowsiness === 'resting') return 'rest';
  return 'idle';
}
