/** Deterministic synthetic price histories that always end at the current price. */
import { makeRng, hashString } from './rng';
import type { Tri, Sign } from './pleccative';

export type Timeframe = '1D' | '1W' | '1M' | '3M' | '1Y' | 'ALL' | 'TRIAN';
export const TIMEFRAMES: Timeframe[] = ['1D', '1W', '1M', '3M', '1Y', 'ALL', 'TRIAN'];

export interface Point {
  t: number;
  v: Tri;
}

const SPEC: Record<Exclude<Timeframe, '1D'>, { n: number; stepMs: number; volMul: number }> = {
  '1W': { n: 91, stepMs: 3600_000 * 1.85, volMul: 2.2 },
  '1M': { n: 90, stepMs: 8 * 3600_000, volMul: 3.5 },
  '3M': { n: 90, stepMs: 24 * 3600_000, volMul: 5 },
  '1Y': { n: 120, stepMs: 3 * 24 * 3600_000, volMul: 8 },
  ALL: { n: 140, stepMs: 14 * 24 * 3600_000, volMul: 12 },
  TRIAN: { n: 144, stepMs: 15 * 60_000, volMul: 1.6 },
};

/**
 * Random walk backwards from `current`. Some (key, timeframe) pairs include a short
 * pleccative run so the chart visibly bends off into the third direction.
 */
export function synthHistory(key: string, tf: Exclude<Timeframe, '1D'>, current: Tri, vol: number, now = Date.now()): Point[] {
  const { n, stepMs, volMul } = SPEC[tf];
  const r = makeRng(`${key}|${tf}|${new Date(now).toDateString()}`);
  const mags: number[] = new Array(n);
  mags[n - 1] = current.m || 1;
  const drift = r.float(-0.002, 0.004);
  for (let i = n - 2; i >= 0; i--) {
    const shock = (r.next() + r.next() + r.next() - 1.5) * vol * volMul;
    mags[i] = Math.max(0.01, mags[i + 1] / (1 + drift + shock));
  }
  const signs: Sign[] = new Array(n).fill('+');
  if (hashString(`${key}${tf}`) % 3 === 0) {
    const len = r.int(Math.floor(n * 0.06), Math.floor(n * 0.14));
    const start = r.int(Math.floor(n * 0.3), n - len - 8);
    for (let i = start; i < start + len; i++) signs[i] = '|';
  }
  signs[n - 1] = current.s;
  return mags.map((m, i) => ({ t: now - (n - 1 - i) * stepMs, v: { m, s: signs[i] } }));
}

/** An intraday (1D) series for today: 5-minute points from the open until now. */
export function synthIntraday(key: string, current: Tri, vol: number, now = Date.now()): Point[] {
  const open = new Date(now);
  open.setHours(9, 30, 0, 0);
  let start = open.getTime();
  if (now - start < 60 * 60_000) start = now - 6.5 * 3600_000; // early hours: show the last session
  const n = Math.max(20, Math.min(160, Math.floor((now - start) / (5 * 60_000))));
  const r = makeRng(`${key}|1D|${new Date(now).toDateString()}`);
  const mags: number[] = new Array(n);
  mags[n - 1] = current.m || 1;
  for (let i = n - 2; i >= 0; i--) mags[i] = Math.max(0.01, mags[i + 1] / (1 + (r.next() + r.next() - 1) * vol * 1.4));
  const signs: Sign[] = new Array(n).fill('+');
  signs[n - 1] = current.s;
  return mags.map((m, i) => ({ t: now - (n - 1 - i) * 5 * 60_000, v: { m, s: signs[i] } }));
}

export function labelFor(tf: Timeframe, t: number, now = Date.now()): string {
  const d = new Date(t);
  if (tf === '1D') return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  if (tf === 'TRIAN') {
    const mins = Math.round((now - t) / 60_000 / (2 / 3));
    return mins <= 0 ? 'Now (Trian)' : `T−${Math.floor(mins / 60)}h ${mins % 60}m`;
  }
  if (tf === '1W' || tf === '1M') return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const TF_LABEL: Record<Timeframe, string> = {
  '1D': 'Today', '1W': 'Past week', '1M': 'Past month', '3M': 'Past 3 months', '1Y': 'Past year', ALL: 'All time', TRIAN: 'Past Trian (36h)',
};
