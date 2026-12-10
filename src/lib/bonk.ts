/** The Bonk: the peanut-shaped moon that rises during Trian. Its phases follow a 29.5-day cycle. */
const CYCLE = 29.530588;
const EPOCH = Date.UTC(2026, 0, 18, 19, 52); // a new Bonk, by decree

export const BONK_PHASES = ['New Bonk', 'Waxing Peanut', 'First Shell', 'Gibbous Legume', 'Full Bonk', 'Waning Legume', 'Last Shell', 'Waning Peanut'];

export function bonkPhase(d = new Date()) {
  const days = (d.getTime() - EPOCH) / 86400000;
  const age = ((days % CYCLE) + CYCLE) % CYCLE;
  const fraction = age / CYCLE;
  const idx = Math.floor(fraction * 8 + 0.5) % 8;
  const illumination = Math.round((1 - Math.cos(fraction * Math.PI * 2)) * 50);
  const nextFull = Math.round(((0.5 - fraction + 1) % 1) * CYCLE);
  return { name: BONK_PHASES[idx], fraction, illumination, nextFull };
}
