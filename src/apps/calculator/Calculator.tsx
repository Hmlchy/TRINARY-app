/** Calculator: the familiar layout, but the maths is pleccative and every answer comes back pleccative. */
import { useRef, useState } from 'react';
import { Delete } from 'lucide-react';
import { rotate, type Sign, type Tri } from '../../lib/pleccative';
import { answer, evaluate, pickNotation, plainNumber, SIGN_TEXT, type Answer, type Op, type Token } from '../../lib/calc';
import { useStatusBarStyle } from '../../lib/useClock';
import { haptics } from '../../lib/haptics';
import { sfx } from '../../lib/audio';

interface State {
  tokens: Token[];
  /** Digits being typed, e.g. "12.5". Empty when nothing is being typed. */
  entry: string;
  sign: Sign;
  /** The answer on screen after "=", until the next key. */
  result: Answer | null;
  /** The expression that produced the answer, shown small above it. */
  lastExpr: string;
}

const START: State = { tokens: [], entry: '', sign: '+', result: null, lastExpr: '' };
const MAX_DIGITS = 9;

const tokenText = (t: Token) => (typeof t === 'string' ? t : `${SIGN_TEXT[t.s]}${plainNumber(t.m)}`);
const exprText = (tokens: Token[]) => tokens.map(tokenText).join(' ');

function entryTri(s: State): Tri | null {
  if (!s.entry) return null;
  const m = parseFloat(s.entry);
  return Number.isFinite(m) ? { m, s: s.sign } : null;
}

function entryText(s: State) {
  const [int, frac] = s.entry.split('.');
  const grouped = Number(int || '0').toLocaleString('en-US');
  return `${SIGN_TEXT[s.sign]}${grouped}${s.entry.includes('.') ? `.${frac ?? ''}` : ''}`;
}

type Key = { id: string; label: React.ReactNode; kind: 'fn' | 'num' | 'op' | 'plecc'; aria: string };

export default function Calculator() {
  const [st, setSt] = useState<State>(START);
  const swipe = useRef<number | null>(null);
  useStatusBarStyle('light');

  const typing = !!st.entry;
  const pendingOp = !typing && !st.result && typeof st.tokens[st.tokens.length - 1] === 'string' ? (st.tokens[st.tokens.length - 1] as Op) : null;

  const press = (id: string) => {
    haptics.tap();
    sfx(id === '|' || id === 'sign' ? 'plecc' : 'tick');
    setSt((s) => {
      // start fresh from an answer: digits replace it, operators continue from it
      if (s.result && (/^\d$/.test(id) || id === '.')) s = { ...START };
      if (s.result && ['+', '−', '×', '÷'].includes(id)) s = { ...START, tokens: [s.result.value] };

      if (/^\d$/.test(id)) {
        if (s.entry.replace(/[^\d]/g, '').length >= MAX_DIGITS) return s;
        const entry = s.entry === '0' ? id : s.entry + id;
        return { ...s, entry, result: null };
      }
      switch (id) {
        case '.':
          if (s.entry.includes('.')) return s;
          return { ...s, entry: (s.entry || '0') + '.', result: null };
        case 'back':
          return { ...s, entry: s.entry.slice(0, -1), sign: s.entry.length <= 1 ? '+' : s.sign };
        case 'ac':
          return START;
        case 'sign': {
          // + → | → − : one turn of the fork
          if (s.result) return { ...START, entry: String(s.result.value.m), sign: rotate(s.result.value).s };
          return { ...s, sign: rotate({ m: 1, s: s.sign }).s };
        }
        case '|':
          if (s.result) return { ...START, entry: String(s.result.value.m), sign: '|' };
          return { ...s, sign: s.sign === '|' ? '+' : '|', entry: s.entry || '' };
        case '%': {
          const t = entryTri(s) ?? (s.result ? s.result.value : null);
          if (!t) return s;
          return { ...s, result: null, entry: String(t.m / 100), sign: t.s };
        }
        case '+':
        case '−':
        case '×':
        case '÷': {
          const t = entryTri(s);
          const tokens = [...s.tokens];
          if (t) tokens.push(t);
          if (!tokens.length) tokens.push({ m: 0, s: '+' });
          if (typeof tokens[tokens.length - 1] === 'string') tokens[tokens.length - 1] = id as Op;
          else tokens.push(id as Op);
          return { ...s, tokens, entry: '', sign: '+', result: null };
        }
        case '=': {
          // "=" again on an answer re-reads it in another notation
          if (s.result) return { ...s, result: answer(s.result.value, pickNotation(s.result.notation)) };
          const t = entryTri(s);
          const tokens = t ? [...s.tokens, t] : s.tokens;
          const r = evaluate(tokens);
          if (!r) return s;
          return { tokens: [], entry: '', sign: '+', result: answer(r), lastExpr: exprText(tokens) };
        }
      }
      return s;
    });
  };

  const display = st.result ? st.result.text : typing ? entryText(st) : st.sign !== '+' ? SIGN_TEXT[st.sign] || '0' : st.tokens.length ? tokenText([...st.tokens].reverse().find((t) => typeof t !== 'string') ?? { m: 0, s: '+' }) : '0';
  const expr = st.result ? st.lastExpr : exprText(st.tokens);
  const size = display.length <= 6 ? 88 : display.length <= 8 ? 72 : display.length <= 10 ? 58 : 46;

  const keys: Key[] = [
    typing ? { id: 'back', label: <Delete size={30} />, kind: 'fn', aria: 'Delete' } : { id: 'ac', label: 'AC', kind: 'fn', aria: 'All clear' },
    { id: 'sign', label: <span className="text-[26px]">+/|/−</span>, kind: 'fn', aria: 'Rotate sign' },
    { id: '%', label: '%', kind: 'fn', aria: 'Percent' },
    { id: '÷', label: '÷', kind: 'op', aria: 'Divide' },
    { id: '7', label: '7', kind: 'num', aria: '7' },
    { id: '8', label: '8', kind: 'num', aria: '8' },
    { id: '9', label: '9', kind: 'num', aria: '9' },
    { id: '×', label: '×', kind: 'op', aria: 'Multiply' },
    { id: '4', label: '4', kind: 'num', aria: '4' },
    { id: '5', label: '5', kind: 'num', aria: '5' },
    { id: '6', label: '6', kind: 'num', aria: '6' },
    { id: '−', label: '−', kind: 'op', aria: 'Minus' },
    { id: '1', label: '1', kind: 'num', aria: '1' },
    { id: '2', label: '2', kind: 'num', aria: '2' },
    { id: '3', label: '3', kind: 'num', aria: '3' },
    { id: '+', label: '+', kind: 'op', aria: 'Plus' },
    { id: '|', label: '|', kind: 'plecc', aria: 'Pleccative' },
    { id: '0', label: '0', kind: 'num', aria: '0' },
    { id: '.', label: '.', kind: 'num', aria: 'Decimal point' },
    { id: '=', label: '=', kind: 'op', aria: 'Equals' },
  ];

  const keyStyle = (k: Key) => {
    if (k.kind === 'op') {
      const active = pendingOp === k.id;
      return active ? 'bg-white text-[#FF9F0A]' : 'bg-[#FF9F0A] text-white active:bg-[#FCC78D]';
    }
    if (k.kind === 'fn') return 'bg-[#A5A5A5] text-black active:bg-[#D9D9D9]';
    if (k.kind === 'plecc') return `${st.sign === '|' && typing ? 'bg-white text-plecc' : 'bg-plecc text-white'} active:opacity-70`;
    return 'bg-[#333333] text-white active:bg-[#737373]';
  };

  return (
    <div className="flex h-full flex-col bg-black text-white" style={{ paddingTop: 'var(--sat)', paddingBottom: 'calc(var(--sab) + 10px)' }}>
      <div
        className="flex flex-1 flex-col justify-end px-6 pb-3 text-right"
        onPointerDown={(e) => (swipe.current = e.clientX)}
        onPointerUp={(e) => {
          // swipe sideways on the number to delete a digit
          if (swipe.current != null && Math.abs(e.clientX - swipe.current) > 40 && typing) press('back');
          swipe.current = null;
        }}
      >
        <div className="flex min-h-[22px] items-baseline justify-between gap-3 text-[20px] text-white/55">
          <span className="text-[13px] font-semibold uppercase tracking-wide text-plecc">{st.result?.caption ?? ''}</span>
          <span className="tabular truncate">{expr}</span>
        </div>
        <div
          aria-live="polite"
          className="tabular truncate font-light leading-none tracking-tight"
          style={{ fontSize: size, color: st.result && st.result.notation !== 'pleccative' ? '#D9C2FF' : undefined }}
        >
          {display}
        </div>
      </div>
      <div className="grid grid-cols-4 gap-3.5 px-4">
        {keys.map((k) => (
          <button
            key={k.id}
            aria-label={k.aria}
            onClick={() => press(k.id)}
            className={`flex aspect-square items-center justify-center rounded-full text-[38px] font-normal transition-colors ${keyStyle(k)}`}
          >
            {k.label}
          </button>
        ))}
      </div>
    </div>
  );
}
