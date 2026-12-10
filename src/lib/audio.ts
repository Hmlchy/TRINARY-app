/**
 * All sound in TRINARY is synthesised live with the Web Audio API. No sound files, no borrowed ringtones.
 * The AudioContext is created lazily and resumed on the first user gesture (browser autoplay rules).
 */
import { makeRng } from './rng';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** Loud, quiet, or knútil (the third loudness: quieter than loud, louder than quiet, and slightly out of tune). */
let volume: 'loud' | 'quiet' | 'knutil' = 'loud';
const GAIN = { loud: 0.6, quiet: 0.12, knutil: 0.38 };
/** Knútil detunes every sound by a third of a semitone. */
export const detune = () => (volume === 'knutil' ? Math.pow(2, 1 / 36) : 1);

export const setVolumeMode = (v: 'loud' | 'quiet' | 'knutil') => {
  volume = v;
  if (master) master.gain.value = GAIN[v];
};

function getCtx(): AudioContext | null {
  if (ctx) return ctx;
  // browsers refuse audio before the first tap (and log about it); stay silent until then
  const ua = typeof navigator !== 'undefined' ? (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation : undefined;
  if (ua && !ua.hasBeenActive) return null;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = GAIN[volume];
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

/** Call from a user gesture. Safe to call repeatedly. */
export function unlockAudio() {
  const c = getCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => undefined);
}

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

interface NoteOpts {
  type?: OscillatorType;
  vol?: number;
  attack?: number;
  release?: number;
  dest?: AudioNode;
  glideTo?: number;
}

function note(freq: number, start: number, dur: number, o: NoteOpts = {}) {
  const c = getCtx();
  if (!c || !master) return;
  const { type = 'sine', vol = 0.3, attack = 0.005, release = 0.12, dest = master, glideTo } = o;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq * detune(), start);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo * detune(), start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur + release);
  osc.connect(g).connect(dest);
  osc.start(start);
  osc.stop(start + dur + release + 0.02);
}

/** A soft mallet: fundamental plus a quiet octave partial. */
function mallet(freq: number, start: number, dur = 0.18, vol = 0.25) {
  note(freq, start, dur, { type: 'sine', vol, release: 0.35 });
  note(freq * 2.01, start, dur * 0.5, { type: 'triangle', vol: vol * 0.25, release: 0.15 });
}

/* ---------------------------------------------------------------- ringtone */

// An original waltz-time phrase. Three beats to a bar, naturally.
const RING_PHRASE: [number, number][] = [
  [76, 0], [83, 0.18], [79, 0.36], [88, 0.62], [86, 0.8], [83, 0.98],
  [79, 1.3], [81, 1.48], [84, 1.66], [91, 1.95], [88, 2.13], [86, 2.31],
];
const RING_LEN = 3.1;
let ringTimer: number | null = null;

export function startRingtone() {
  const c = getCtx();
  if (!c) return;
  stopRingtone();
  const play = () => {
    const t = c.currentTime + 0.05;
    for (const [n, at] of RING_PHRASE) mallet(midi(n), t + at, 0.14, 0.22);
  };
  play();
  ringTimer = window.setInterval(play, RING_LEN * 1000);
}

export function stopRingtone() {
  if (ringTimer != null) window.clearInterval(ringTimer);
  ringTimer = null;
}

/* ---------------------------------------------------------------- effects */

export type Sfx = 'pop' | 'plecc' | 'cash' | 'whoosh' | 'lock' | 'unlock' | 'sicnorp' | 'error' | 'notify' | 'tick';

export function sfx(kind: Sfx) {
  const c = getCtx();
  if (!c) return;
  const t = c.currentTime + 0.01;
  switch (kind) {
    case 'pop':
      note(midi(84), t, 0.05, { type: 'sine', vol: 0.2, glideTo: midi(91) });
      break;
    case 'plecc':
      [72, 79, 86].forEach((n, i) => mallet(midi(n), t + i * 0.07, 0.08, 0.18));
      break;
    case 'cash':
      [79, 84, 88, 91].forEach((n, i) => mallet(midi(n), t + i * 0.06, 0.1, 0.18));
      break;
    case 'whoosh':
      note(220, t, 0.18, { type: 'sawtooth', vol: 0.03, glideTo: 880 });
      break;
    case 'lock':
      note(1800, t, 0.015, { type: 'square', vol: 0.06, release: 0.02 });
      note(900, t + 0.03, 0.02, { type: 'square', vol: 0.05, release: 0.03 });
      break;
    case 'unlock':
      note(midi(81), t, 0.05, { vol: 0.12 });
      note(midi(88), t + 0.06, 0.06, { vol: 0.12 });
      break;
    case 'sicnorp':
      note(midi(60), t, 0.5, { type: 'triangle', vol: 0.18, glideTo: midi(67) * 1.06 });
      note(midi(67), t + 0.12, 0.4, { type: 'sine', vol: 0.12, glideTo: midi(55) });
      note(midi(74), t + 0.24, 0.3, { type: 'sine', vol: 0.1, glideTo: midi(79) * 0.97 });
      break;
    case 'error':
      note(180, t, 0.12, { type: 'square', vol: 0.06 });
      note(140, t + 0.14, 0.16, { type: 'square', vol: 0.06 });
      break;
    case 'notify':
      mallet(midi(88), t, 0.08, 0.15);
      mallet(midi(83), t + 0.1, 0.1, 0.12);
      break;
    case 'tick':
      note(2400, t, 0.005, { type: 'square', vol: 0.02, release: 0.01 });
      break;
  }
}

/** Standard dual-tone keypad frequencies; '|' gets its own third tone. */
const DTMF: Record<string, [number, number]> = {
  '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
  '*': [941, 1209], '0': [941, 1336], '|': [1020, 1633],
};
export function keyTone(key: string) {
  const c = getCtx();
  const pair = DTMF[key];
  if (!c || !pair) return;
  const t = c.currentTime + 0.005;
  pair.forEach((f) => note(f, t, 0.12, { vol: 0.08, release: 0.04 }));
  if (key === '|') note(1209 * 1.5, t, 0.12, { vol: 0.05, release: 0.04 });
}

/* ---------------------------------------------------------------- caller "voice" */

/** A burst of syllable blips. pitch 1 = normal; pord calls pitch-shift it. */
export function babble(pitch = 1, syllables = 5) {
  const c = getCtx();
  if (!c) return;
  let t = c.currentTime + 0.02;
  for (let i = 0; i < syllables; i++) {
    const f = (180 + Math.random() * 120) * pitch;
    const d = 0.06 + Math.random() * 0.07;
    note(f, t, d, { type: 'triangle', vol: 0.07, glideTo: f * (0.85 + Math.random() * 0.3), release: 0.04 });
    t += d + 0.03 + Math.random() * 0.05;
  }
}

/* ---------------------------------------------------------------- reel loops */

/** A tiny procedural loop for a reel. Returns a stop function. */
export function startLoop(seed: string): () => void {
  const c = getCtx();
  if (!c || !master) return () => undefined;
  const r = makeRng(seed);
  const root = r.pick([45, 48, 50, 52, 53]);
  const scale = r.pick([
    [0, 3, 5, 7, 10],
    [0, 2, 4, 7, 9],
    [0, 4, 6, 7, 11],
  ]);
  const bpm = r.int(96, 132);
  const step = 60 / bpm / 2;
  const pattern = Array.from({ length: 12 }, () => (r.chance(0.7) ? r.pick(scale) + 12 * r.int(1, 2) : null));
  const bass = Array.from({ length: 12 }, (_, i) => (i % 3 === 0 ? r.pick(scale) : null));
  let i = 0;
  let nextTime = c.currentTime + 0.05;
  const timer = window.setInterval(() => {
    while (nextTime < c.currentTime + 0.25) {
      const p = pattern[i % 12];
      const b = bass[i % 12];
      if (p != null) note(midi(root + p), nextTime, step * 0.6, { type: 'triangle', vol: 0.07, release: 0.08 });
      if (b != null) note(midi(root + b - 12), nextTime, step * 1.5, { type: 'sine', vol: 0.12, release: 0.1 });
      nextTime += step;
      i++;
    }
  }, 80);
  return () => window.clearInterval(timer);
}
