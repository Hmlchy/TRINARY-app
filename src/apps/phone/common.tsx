import { artUri } from '../../lib/art';
import { makeRng } from '../../lib/rng';

export function initials(name: string) {
  const parts = name.replace(/[^A-Za-z| ]/g, ' ').trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase();
}

const MONO = [
  ['#A8B4C8', '#7C8AA0'],
  ['#9FD3B4', '#5EA57D'],
  ['#C4B0F0', '#8B6FD6'],
  ['#F2C29B', '#D6905E'],
  ['#9CC9F0', '#5B95CF'],
];

export function Monogram({ name, size = 40, seed }: { name: string; size?: number; seed?: string }) {
  const [a, b] = makeRng(seed ?? name).pick(MONO);
  return (
    <div className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white" style={{ width: size, height: size, fontSize: size * 0.4, background: `linear-gradient(180deg, ${a}, ${b})` }}>
      {initials(name)}
    </div>
  );
}

/** The full-bleed "contact poster" background for calls. */
export function posterUri(seed: string) {
  const style = seed.includes('Bonk') ? 9 : seed.includes('Sicnorp') ? 7 : seed.includes('yourself') ? 0 : undefined;
  return artUri(seed, 390, 844, style);
}
