/** Haptics via navigator.vibrate where supported (Android Chrome). iOS Safari silently ignores. */
let mode: 'on' | 'off' | 'clorp' = 'on';
export const setHapticsMode = (v: 'on' | 'off' | 'clorp') => {
  mode = v;
};

let lastTick = 0;

function vibrate(pattern: number | number[]) {
  if (mode === 'off' || (mode === 'clorp' && Math.random() < 0.5)) return;
  try {
    if (typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
    // browsers refuse (and log) vibration before the first tap, e.g. when a call rings at startup
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    if (ua && !ua.hasBeenActive) return;
    navigator.vibrate(pattern);
  } catch {
    /* ignore */
  }
}

export const haptics = {
  tap: () => vibrate(8),
  /** Throttled light tick for scrubbing. */
  tick: () => {
    const now = performance.now();
    if (now - lastTick < 35) return;
    lastTick = now;
    vibrate(3);
  },
  success: () => vibrate([10, 40, 18]),
  heavy: () => vibrate(25),
  plecc: () => vibrate([6, 30, 6, 30, 6]),
  ring: () => vibrate([400, 200, 400, 1000]),
  stop: () => vibrate(0),
};
