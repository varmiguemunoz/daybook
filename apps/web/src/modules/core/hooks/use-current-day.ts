import { useEffect, useState } from 'react';
import { isoDate, today } from '../utils/dates';

const CHECK_EVERY_MS = 60_000;

export function useCurrentDay(): string {
  const [day, setDay] = useState(() => isoDate(today()));

  useEffect(() => {
    const timer = window.setInterval(() => setDay(isoDate(today())), CHECK_EVERY_MS);
    return () => window.clearInterval(timer);
  }, []);

  return day;
}
