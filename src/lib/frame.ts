/** The desktop phone frame may be scaled down to fit. Gesture code divides pointer deltas by this. */
let scale = 1;
export const setFrameScale = (s: number) => {
  scale = s || 1;
};
export const getFrameScale = () => scale;

/** The element apps render into; overlays portal here so they stay inside the phone. */
export const overlayRoot = () => document.getElementById('overlay-root');
export const screenRoot = () => document.getElementById('screen-root');

/** Rect of an element relative to the phone screen, in unscaled screen pixels. */
export function rectInScreen(el: Element) {
  const r = el.getBoundingClientRect();
  const s = screenRoot()?.getBoundingClientRect();
  const k = getFrameScale();
  return {
    x: (r.left - (s?.left ?? 0)) / k,
    y: (r.top - (s?.top ?? 0)) / k,
    w: r.width / k,
    h: r.height / k,
  };
}

export const prefersReducedMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};
