import { useEffect, useRef } from 'react';
import { useUser } from '@clerk/react';
import { isValidTimeZone, type Member } from '@daybook/domain';
import { browserTimeZone, isLocale, useI18n } from '@/modules/core/i18n/i18n';

export function resolveTimeZone(profileZone: string | undefined): string {
  return profileZone && profileZone !== 'UTC' && isValidTimeZone(profileZone) ? profileZone : browserTimeZone();
}

export function useProfileTimeZone(member: Member | undefined): void {
  const setTimeZone = useI18n(state => state.setTimeZone);
  const zone = resolveTimeZone(member?.timezone);

  useEffect(() => {
    setTimeZone(zone);
  }, [zone, setTimeZone]);
}

export function useLanguageSync(): void {
  const { user } = useUser();
  const locale = useI18n(state => state.locale);
  const setLocale = useI18n(state => state.setLocale);
  const adopted = useRef(false);

  useEffect(() => {
    if (!user) return;
    const saved = user.unsafeMetadata.language;
    if (!adopted.current) {
      adopted.current = true;
      if (isLocale(saved)) {
        if (saved !== locale) setLocale(saved);
        return;
      }
    }
    if (saved !== locale) user.update({ unsafeMetadata: { ...user.unsafeMetadata, language: locale } }).catch(() => undefined);
  }, [user, locale, setLocale]);
}
