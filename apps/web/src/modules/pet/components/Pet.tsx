import { useEffect } from 'react';
import { Icon } from '@/modules/core/components/Icon';
import { useT } from '@/modules/core/i18n/i18n';
import { usePetActivity } from '../hooks/use-pet-activity';
import { hidePetBubble, showPetBubble } from '../hooks/pet-bubble';
import { selectMood, usePetStore, type PetMood } from '../states/pet-store';

const INVITE_DELAY_MS = 2_000;
const INVITE_SEEN_KEY = 'sprintos-pet-invite-seen';

function useInviteBubble(enabled: boolean, text: string): void {
  useEffect(() => {
    if (!enabled) return;
    try {
      if (sessionStorage.getItem(INVITE_SEEN_KEY)) return;
    } catch {
      // Without session storage the invite simply shows once per load.
    }
    const timer = setTimeout(() => {
      showPetBubble(text, { urgent: true });
      try {
        sessionStorage.setItem(INVITE_SEEN_KEY, '1');
      } catch {
        // Ignored for the same reason as above.
      }
    }, INVITE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [enabled, text]);
}

function useDevControls(): void {
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const target = window as unknown as { sprintosPet?: unknown };
    target.sprintosPet = {
      force: (mood: PetMood | null) => usePetStore.getState().set({ forcedMood: mood }),
      say: (text: string) => showPetBubble(text, { urgent: true }),
    };
    return () => {
      delete target.sprintosPet;
    };
  }, []);
}

function PetBubble({ text }: { text: string }) {
  const t = useT();

  return (
    <div className="pet-bubble">
      <p>{text}</p>
      <button className="pet-bubble-x" type="button" onClick={hidePetBubble} aria-label={t('pet.closeMessage')}>
        <Icon name="x" size={12} />
      </button>
    </div>
  );
}

function MinimizedPet() {
  const t = useT();
  const setVisibility = usePetStore(state => state.setVisibility);

  return (
    <button className="pet-pill" type="button" onClick={() => setVisibility('shown')} aria-label={t('pet.show')} data-tip={t('pet.show')}>
      <span className="pet-sprite pet-sprite-sm" data-mood="idle" aria-hidden="true" />
    </button>
  );
}

/** The pixel companion in the bottom-right corner. Decorative: it never takes focus and never makes a sound. */
export function Pet({ invite = false }: { invite?: boolean }) {
  const t = useT();
  const mood = usePetStore(selectMood);
  const visibility = usePetStore(state => state.visibility);
  const bubble = usePetStore(state => state.bubble);
  const setVisibility = usePetStore(state => state.setVisibility);
  usePetActivity();
  useDevControls();
  useInviteBubble(invite, t('pet.invite'));

  if (visibility === 'hidden') return null;
  if (visibility === 'minimized') {
    return (
      <div className="pet pet-min">
        <MinimizedPet />
      </div>
    );
  }

  return (
    <div className="pet" data-mood={mood}>
      {bubble && <PetBubble text={bubble} />}
      <div className="pet-body">
        <span key={mood} className="pet-sprite" data-mood={mood} aria-hidden="true" />
        <span className="pet-shadow" aria-hidden="true" />
        <button className="pet-hide" type="button" onClick={() => setVisibility('minimized')} aria-label={t('pet.minimize')} data-tip={t('pet.minimize')}>
          <Icon name="minus" size={12} />
        </button>
      </div>
    </div>
  );
}
