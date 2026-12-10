/**
 * Pord: the third temperature. Not humidity. Not lukewarm. Not between hot and cold.
 * It is its own direction. The formulas below are deterministic per city and date,
 * so a city's pord reading is stable for the whole day. Do not ask what they mean.
 */
import { hashString, makeRng } from './rng';

export type TempUnit = 'C' | 'F' | 'P';

export const cToF = (c: number) => (c * 9) / 5 + 32;

export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

/** Base pord level for a city on a given day: 0–11. */
export function dayPord(cityKey: string, date = new Date()): number {
  const r = makeRng(`${cityKey}|${dayKey(date)}|pord`);
  // skewed so that high-pord days are rarer and more alarming
  const v = 1 + Math.pow(r.next(), 1.5) * 10.99;
  return Math.floor(v);
}

/** Pords for a particular temperature reading in a city on a day. Stable for identical inputs. */
export function pordsFor(tempC: number, cityKey: string, date = new Date()): number {
  const base = dayPord(cityKey, date);
  const h = hashString(`${cityKey}|${dayKey(date)}|${Math.round(tempC)}`);
  const wobble = (h % 5) - 2; // −2..+2
  return Math.max(0, base + wobble + Math.round(Math.abs(Math.sin(tempC * 0.618)) * 2));
}

/** Pords at a given hour index (0–23) of the day. */
export function hourlyPords(cityKey: string, hour: number, date = new Date()): number {
  const base = dayPord(cityKey, date);
  const h = hashString(`${cityKey}|${dayKey(date)}|h${hour}`);
  return Math.max(0, base + ((h % 7) - 3));
}

/** Whether a given hour shows a pord icon in the hourly forecast. */
export const isPordHour = (cityKey: string, hour: number, date = new Date()) =>
  hashString(`${cityKey}|${dayKey(date)}|ph${hour}`) % 5 === 0 || (dayPord(cityKey, date) >= 7 && hour % 3 === 1);

export function formatTemp(tempC: number, unit: TempUnit, cityKey: string, date = new Date()): string {
  if (unit === 'F') return `${Math.round(cToF(tempC))}°`;
  if (unit === 'P') return `${pordsFor(tempC, cityKey, date)}°P`;
  return `${Math.round(tempC)}°`;
}

/** "Hot / Cold / Pord / Srog" for the Feels Like tile. Srog is what it feels like when there is not much pord. */
export type Feels = 'Hot' | 'Cold' | 'Pord' | 'Srog';
export function feelsClass(tempC: number, cityKey: string): Feels {
  const p = dayPord(cityKey);
  if (p >= 8 || hashString(`${cityKey}${dayKey()}feel`) % 6 === 0) return 'Pord';
  if (p <= 2) return 'Srog';
  return tempC >= 16 ? 'Hot' : 'Cold';
}

export const PORD_LEVELS = [
  'Srog', 'Srog', 'Faint', 'Low', 'Mild', 'Moderate', 'Noticeable', 'High', 'Very High', 'Severe', 'Extreme', 'Total',
];
export const pordLabel = (n: number) => PORD_LEVELS[Math.max(0, Math.min(11, Math.round(n)))];
