import { motionValue } from 'framer-motion';
import { useEffect, useState } from 'react';

/** Progress (0–1) of the home-indicator swipe-up gesture; AppHost scales the open app with it. */
export const homeProgress = motionValue(0);
export const homeDragY = motionValue(0);

export function useIsDesktop(): boolean {
  const q = '(min-width: 600px)';
  const [m, setM] = useState(() => {
    try {
      return window.matchMedia(q).matches;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    let mq: MediaQueryList;
    try {
      mq = window.matchMedia(q);
    } catch {
      return;
    }
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return m;
}

/** True when running as an installed app on a device whose real status bar overlays the page (notched iPhone). */
export function useRealStatusBar(): boolean {
  const [real, setReal] = useState(false);
  useEffect(() => {
    try {
      const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
      if (!standalone) return;
      const probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;top:0;left:0;height:0;padding-top:env(safe-area-inset-top);visibility:hidden';
      document.body.appendChild(probe);
      const inset = parseFloat(getComputedStyle(probe).paddingTop) || 0;
      probe.remove();
      setReal(inset >= 20);
    } catch {
      /* ignore */
    }
  }, []);
  return real;
}
