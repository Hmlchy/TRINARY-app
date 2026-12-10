/** Small shared UI bits. */
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { haptics } from '../lib/haptics';

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => {
        haptics.tap();
        onChange(!on);
      }}
      className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors ${on ? 'bg-[#34C759]' : 'bg-[#e9e9ea] dark:bg-[#39393d]'}`}
    >
      <motion.span className="absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow" animate={{ left: on ? 22 : 2 }} transition={{ type: 'spring', stiffness: 500, damping: 34 }} />
    </button>
  );
}

type Pos = 'off' | 'clorp' | 'on';
const POS_X: Record<Pos, number> = { off: 2, clorp: 23, on: 44 };
const POS_BG: Record<Pos, string> = { off: '#e9e9ea', clorp: 'linear-gradient(90deg,#9B5CFF,#2EE06F)', on: '#34C759' };

/** A switch with a third position. Tap the left, middle or right of it to pick off, clorp or on. */
export function Switch3({ value, onChange, label }: { value: Pos; onChange: (v: Pos) => void; label?: string }) {
  return (
    <button
      role="slider"
      aria-label={label}
      aria-valuetext={value}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const f = (e.clientX - r.left) / Math.max(1, r.width);
        // a tap that lands exactly where the thumb already is cycles onward instead
        let next: Pos = f < 0.36 ? 'off' : f > 0.64 ? 'on' : 'clorp';
        if (next === value) next = value === 'off' ? 'on' : value === 'on' ? 'clorp' : 'off';
        haptics.tap();
        onChange(next);
      }}
      className="relative h-[31px] w-[73px] shrink-0 rounded-full transition-[background] duration-200"
      style={{ background: POS_BG[value] }}
    >
      <span className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/15" />
      <motion.span className="absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow" animate={{ left: POS_X[value] }} transition={{ type: 'spring', stiffness: 500, damping: 34 }} />
    </button>
  );
}

export function Segmented<T extends string>({ options, value, onChange, dark }: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; dark?: boolean }) {
  return (
    <div className={`flex rounded-[9px] p-[2px] ${dark ? 'bg-white/15' : 'bg-[#767680]/15'}`}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => {
            haptics.tap();
            onChange(o.value);
          }}
          className={`relative flex-1 rounded-[7px] px-3 py-[5px] text-[13px] font-semibold ${value === o.value ? (dark ? 'bg-white/30 text-white' : 'bg-white text-black shadow-sm') : dark ? 'text-white/80' : 'text-black/70'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A translucent blurred material card, as in iOS Weather. */
export function BlurCard({ children, className = '', title, icon }: { children: ReactNode; className?: string; title?: ReactNode; icon?: ReactNode }) {
  return (
    <div className={`material rounded-2xl px-3.5 py-3 text-white ${className}`}>
      {title && (
        <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-white/55">
          {icon}
          <span>{title}</span>
        </div>
      )}
      {children}
    </div>
  );
}

export function IconButton({ children, onClick, label, className = '' }: { children: ReactNode; onClick?: () => void; label: string; className?: string }) {
  return (
    <button aria-label={label} onClick={onClick} className={`flex items-center justify-center rounded-full p-1.5 active:opacity-50 ${className}`}>
      {children}
    </button>
  );
}
