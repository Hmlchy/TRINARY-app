/** Time helpers, including Trian: the third time of day, in a 36-hour day. */

let forceTrian = false;
export const setForceTrian = (v: boolean) => {
  forceTrian = v;
};

/** Trian occurs between 3 pm and 4 pm local time. Everything turns green. */
export function isTrian(d = new Date()): boolean {
  return forceTrian || d.getHours() === 15;
}

/** Trian for an arbitrary local hour (used for other cities' clocks). */
export const isTrianHour = (hour: number) => forceTrian || hour === 15;

/** AM, PM, and GM: the third half of the day. TRINARY only ever uses the third one. */
export const MERIDIEM = 'GM';

/** Status bar clock: "9:41 GM". */
export function statusClock(d = new Date()): string {
  const h = d.getHours() % 12 || 12;
  return `${h}:${String(d.getMinutes()).padStart(2, '0')} ${MERIDIEM}`;
}

/** "9:41 GM", or "9 GM" without minutes. */
export function clock12(d: Date, withMinutes = true): string {
  const h = d.getHours() % 12 || 12;
  return withMinutes ? `${h}:${String(d.getMinutes()).padStart(2, '0')} ${MERIDIEM}` : `${h} ${MERIDIEM}`;
}

/** Same as clock12 but reads the UTC fields (for city wall clocks, whose UTC fields hold local time). */
export function clockUTC(d: Date): string {
  const h = d.getUTCHours() % 12 || 12;
  return `${h}:${String(d.getUTCMinutes()).padStart(2, '0')} ${MERIDIEM}`;
}

export const longDate = (d = new Date()) =>
  d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

/** Map a real time of day onto the 36-hour Trian clock. */
export function trianClock(d = new Date()): string {
  const secs = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  const tSecs = (secs / 86400) * 36 * 3600;
  const h = Math.floor(tSecs / 3600);
  const m = Math.floor((tSecs % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')} T`;
}

/** Format a call duration. In Trian mode seconds are counted on the 36-hour clock (1.5× faster). */
export function callTimer(seconds: number, trian = false): string {
  const s = Math.floor(trian ? seconds * 1.5 : seconds);
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${trian ? 'T ' : ''}${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

/** "2 hours ago", "3 days ago" style timestamps. */
export function timeAgo(ts: number, now = Date.now()): string {
  const s = Math.max(1, Math.floor((now - ts) / 1000));
  if (s < 60) return `${s} second${s === 1 ? '' : 's'} ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'} ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} day${d === 1 ? '' : 's'} ago`;
  return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
}

/** Compact: 4h, 2d, 3w */
export function timeAgoShort(ts: number, now = Date.now()): string {
  const s = Math.max(1, Math.floor((now - ts) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return `${Math.floor(d / 7)}w`;
}

export const compactNumber = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M` : n >= 10_000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K` : n.toLocaleString('en-US');
