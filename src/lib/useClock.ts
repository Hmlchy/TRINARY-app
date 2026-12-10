import { useOs } from '../store/os';
import { useEffect, useState } from 'react';

/** Re-render every `ms` milliseconds, aligned roughly to the wall clock. Returns the current Date. */
export function useClock(ms = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let t: number;
    const tick = () => {
      setNow(new Date());
      t = window.setTimeout(tick, ms - (Date.now() % ms));
    };
    t = window.setTimeout(tick, ms - (Date.now() % ms));
    return () => window.clearTimeout(t);
  }, [ms]);
  return now;
}

/** Push a status bar style while mounted. */
export function useStatusBarStyle(style: 'light' | 'dark' | null) {
  useEffect(() => {
    if (!style) return;
    const id = useOs.getState().pushStatus(style);
    return () => useOs.getState().popStatus(id);
  }, [style]);
}
