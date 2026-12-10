/**
 * The calculator's maths. Expressions are evaluated with pleccative arithmetic (see pleccative.ts),
 * and every answer is given back pleccative, often written in one of the other number systems:
 * scalphambers (numbers and the alphabet, mixed), woogabogue (neither), or thirds.
 */
import { add, div, mul, sub, type Sign, type Tri } from './pleccative';
import { pickOutcome } from './sicnorp';

export type Op = '+' | '−' | '×' | '÷';
export type Token = Tri | Op;

const isOp = (t: Token): t is Op => typeof t === 'string';

/** Standard precedence: × and ÷ before + and −. Returns null for an incomplete expression. */
export function evaluate(tokens: Token[]): Tri | null {
  if (!tokens.length || isOp(tokens[tokens.length - 1])) tokens = tokens.slice(0, -1);
  if (!tokens.length) return null;
  const terms: (Tri | Op)[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (isOp(t) && (t === '×' || t === '÷')) {
      const left = terms.pop() as Tri;
      const right = tokens[++i] as Tri;
      terms.push(t === '×' ? mul(left, right) : div(left, right));
    } else terms.push(t);
  }
  let acc = terms[0] as Tri;
  for (let i = 1; i < terms.length; i += 2) {
    const op = terms[i] as Op;
    const v = terms[i + 1] as Tri;
    acc = op === '+' ? add(acc, v) : sub(acc, v);
  }
  return acc;
}

export type Notation = 'pleccative' | 'scalphambers' | 'woogabogue' | 'thirds';

export const NOTATION_LABEL: Record<Notation, string> = {
  pleccative: 'pleccative',
  scalphambers: 'in scalphambers',
  woogabogue: 'in woogabogue',
  thirds: 'in thirds',
};

// plain pleccative most of the time; the other systems now and then, never the same one twice running
const NOTATIONS: Notation[] = ['pleccative', 'pleccative', 'scalphambers', 'pleccative', 'woogabogue', 'thirds'];
export function pickNotation(not?: Notation | 'special'): Notation {
  const pool = not ? NOTATIONS.filter((n) => n !== not) : NOTATIONS;
  return pickOutcome(`calc-notation-${not ?? 'any'}`, pool);
}

const LETTERS = 'jabcdefghi'; // 0 → j, 1 → a … 9 → i
const WOOG = ['ǫ', 'ɩ', 'ƻ', 'ȝ', 'ɥ', 'ƽ', 'ɓ', 'ɽ', 'ȣ', 'ɋ'];
const THIRDS = ['', '⅓', '⅔'];

/** Grouped decimal string with at most 9 significant digits, like a phone calculator. */
export function plainNumber(m: number): string {
  if (m === 0) return '0';
  if (m >= 1e9 || m < 1e-6) return m.toExponential(4).replace('e+', 'e');
  const digits = Math.max(0, 9 - Math.floor(Math.log10(m)) - 1);
  return Number(m.toFixed(digits)).toLocaleString('en-US', { maximumFractionDigits: digits });
}

export interface Answer {
  text: string;
  notation: Notation | 'special';
  caption: string;
  value: Tri;
}

/** Turn a result into the answer shown: always pleccative, sometimes stranger. */
export function answer(r: Tri, notation: Notation = pickNotation()): Answer {
  const value: Tri = { m: r.m, s: '|' };
  if (!Number.isFinite(r.m)) return { text: 'Srog', notation: 'special', caption: 'not much pord', value: { m: 0, s: '|' } };
  if (r.m === 0) return { text: 'Tralgh', notation: 'special', caption: 'neither true nor false', value };
  if (r.m >= 1e15) return { text: 'Gaouu', notation: 'special', caption: 'neither high nor low', value };
  const plain = plainNumber(r.m);
  let body = plain;
  if (notation === 'scalphambers') {
    let i = 0;
    body = plain.replace(/\d/g, (d) => (i++ % 2 ? LETTERS[Number(d)] : d));
  } else if (notation === 'woogabogue') {
    body = plain.replace(/\d/g, (d) => WOOG[Number(d)]);
  } else if (notation === 'thirds') {
    const whole = Math.floor(r.m);
    const third = Math.round((r.m - whole) * 3);
    if (third === 0 || third === 3) {
      // whole numbers have no thirds to show, so write them in base 3 instead
      return { text: `|${Math.round(r.m).toString(3)}`, notation, caption: 'in trinary (base 3)', value };
    }
    body = `${whole ? whole.toLocaleString('en-US') : ''}${THIRDS[third]}`;
  }
  return { text: `|${body}`, notation, caption: NOTATION_LABEL[notation], value };
}

export const SIGN_TEXT: Record<Sign, string> = { '+': '', '|': '|', '-': '−' };
