import { useEffect, useState } from 'react';

export function useClock(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const untilNextMinute = 60_000 - (now.getSeconds() * 1_000 + now.getMilliseconds());
    const timer = window.setTimeout(() => setNow(new Date()), untilNextMinute);
    return () => window.clearTimeout(timer);
  }, [now]);

  return now;
}
