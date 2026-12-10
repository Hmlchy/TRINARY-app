/** Haptics via navigator.vibrate where supported (Android Chrome). iOS Safari silently ignores. */
let enabled = true;
export const setHapticsEnabled = (v: boolean) => {
  enabled = v;
};

let lastTick = 0;

function vibrate(pattern: number | number[]) {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pattern);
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
