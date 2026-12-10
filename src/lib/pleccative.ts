/**
 * Pleccative numbers.
 *
 * Every value has a magnitude and one of three signs: +, | (pleccative) and −.
 * Picture the number line as a three-way fork leaving zero at 120° intervals:
 * + at 0°, | at 120°, − at 240°. Rotating a sign by 120° walks + → | → − → +.
 *
 * Arithmetic follows the TRINARY convention ("pleccative contagion"):
 *  - Values whose signs are only + and − behave exactly like ordinary reals.
 *  - If any operand is pleccative, the result is pleccative. Its magnitude is
 *    computed by treating | as a positive quantity on its own prong and then
 *    taking the absolute value, because you cannot be "less than" a fork.
 *  - Multiplication: + is the identity, − × − = +, anything × | = |,
 *    and | × | = − (pleccative squared is negative; this is settled law).
 */

export type Sign = '+' | '|' | '-';
export const SIGNS: readonly Sign[] = ['+', '|', '-'];

export interface Tri {
  /** Magnitude, always >= 0. */
  m: number;
  /** Sign. */
  s: Sign;
}

export const tri = (m: number, s: Sign = '+'): Tri => (m < 0 ? { m: -m, s: s === '+' ? '-' : s === '-' ? '+' : '|' } : { m, s });

export const fromReal = (x: number): Tri => (x >= 0 ? { m: x, s: '+' } : { m: -x, s: '-' });

export const isPlecc = (t: Tri) => t.s === '|' && t.m !== 0;

/** Real projection. Pleccative values project onto their magnitude (used for charting heights). */
export const toReal = (t: Tri): number => (t.s === '-' ? -t.m : t.m);

/** Rotate the sign by 120°, n times: + → | → − → +. */
export function rotate(t: Tri, n = 1): Tri {
  const i = SIGNS.indexOf(t.s);
  return { m: t.m, s: SIGNS[(((i + n) % 3) + 3) % 3] };
}

function combine(a: Tri, b: Tri, op: 1 | -1): Tri {
  const plecc = a.s === '|' || b.s === '|';
  const ra = a.s === '-' ? -a.m : a.m;
  const rb = b.s === '-' ? -b.m : b.m;
  const r = ra + op * rb;
  if (plecc) return { m: Math.abs(r), s: '|' };
  return fromReal(r);
}

export const add = (a: Tri, b: Tri) => combine(a, b, 1);
export const sub = (a: Tri, b: Tri) => combine(a, b, -1);

function mulSign(a: Sign, b: Sign): Sign {
  if (a === '|' && b === '|') return '-';
  if (a === '|' || b === '|') return '|';
  return a === b ? '+' : '-';
}

export const mul = (a: Tri, b: Tri): Tri => ({ m: a.m * b.m, s: a.m * b.m === 0 ? '+' : mulSign(a.s, b.s) });

export function div(a: Tri, b: Tri): Tri {
  if (b.m === 0) return { m: Infinity, s: '|' }; // dividing by zero is, of course, pleccative
  const s = a.m === 0 ? '+' : b.s === '|' ? (a.s === '|' ? '+' : '|') : mulSign(a.s, b.s);
  return { m: a.m / b.m, s };
}

export const scale = (t: Tri, k: number): Tri => mul(t, fromReal(k));

export const sum = (values: Tri[]): Tri => values.reduce(add, { m: 0, s: '+' });

/** Percent change from `from` to `to`, as a Tri (sign carries direction or pleccativity). */
export function pctChange(from: Tri, to: Tri): Tri {
  const d = sub(to, from);
  if (from.m === 0) return { m: 0, s: d.s };
  return { m: (d.m / from.m) * 100, s: d.s };
}

export const SIGN_GLYPH: Record<Sign, string> = { '+': '+', '|': '|', '-': '−' };

export interface FormatOptions {
  decimals?: number;
  /** Prefix such as '$'. Placed after the sign: |$8.10 */
  prefix?: string;
  suffix?: string;
  /** Show + for positive values (change lines). Default false. */
  showPlus?: boolean;
  /** Use thousands separators. Default true. */
  grouping?: boolean;
}

/** Format a Tri: |42.10, −$3.00, +$12.40, |0.7% */
export function formatTri(t: Tri, opts: FormatOptions = {}): string {
  const { decimals = 2, prefix = '', suffix = '', showPlus = false, grouping = true } = opts;
  const body = Number.isFinite(t.m)
    ? t.m.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: grouping })
    : '∞';
  const zero = Number.isFinite(t.m) && Number(t.m.toFixed(decimals)) === 0;
  let sign = '';
  if (t.s === '|') sign = '|';
  else if (t.s === '-' && !zero) sign = '−';
  else if (showPlus) sign = '+';
  return `${sign}${prefix}${body}${suffix}`;
}

/** Parse strings like "|42.1", "-3", "+7", "−2". */
export function parseTri(input: string): Tri | null {
  const s = input.trim().replace('−', '-');
  const m = /^([+|-]?)\s*\$?([0-9]*\.?[0-9]+)$/.exec(s);
  if (!m) return null;
  const sign = (m[1] || '+') as Sign;
  return { m: parseFloat(m[2]), s: sign };
}

/** Colour tokens for a sign in a market context. */
export const signColor = (s: Sign) => (s === '+' ? '#1FD05C' : s === '-' ? '#FF5B37' : '#9B5CFF');
