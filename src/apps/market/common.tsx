import { useMemo } from 'react';
import { useMarket, portfolioValue } from '../../store/market';
import { formatTri, pctChange, rotate, signColor, sub, type Tri } from '../../lib/pleccative';
import { synthHistory, type Point, type Timeframe, TIMEFRAMES, TF_LABEL } from '../../lib/marketHistory';
import { tickerBySymbol } from '../../data/tickers';
import { haptics } from '../../lib/haptics';

export const UP = '#1FD05C';
export const DOWN = '#FF5B37';
export const PLECC = '#9B5CFF';

export function useSeries(symbol: string | 'portfolio', tf: Timeframe): Point[] {
  const intraday = useMarket((s) => (symbol === 'portfolio' ? s.portfolioIntraday : s.intraday[symbol]));
  const holdings = useMarket((s) => s.holdings);
  const prices = useMarket((s) => s.prices);
  const bp = useMarket((s) => s.buyingPower);
  const current: Tri | undefined = symbol === 'portfolio' ? portfolioValue({ holdings, prices, buyingPower: bp }) : prices[symbol];
  const vol = symbol === 'portfolio' ? 0.006 : tickerBySymbol.get(symbol)?.volatility ?? 0.005;
  return useMemo(() => {
    if (tf === '1D') return intraday ?? [];
    if (!current) return [];
    return synthHistory(symbol, tf, current, vol || 0.0001);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, tf, tf === '1D' ? intraday : current?.m, current?.s, vol]);
}

/** The change between a baseline and a value, with percent, as Tris. */
export function change(from: Tri | undefined, to: Tri | undefined) {
  if (!from || !to) return null;
  return { abs: sub(to, from), pct: pctChange(from, to) };
}

export function ChangeLine({ from, to, label, className = '' }: { from?: Tri; to?: Tri; label: string; className?: string }) {
  const c = change(from, to);
  if (!c) return null;
  const color = signColor(c.abs.s);
  const arrow = c.abs.s === '+' ? '▲' : c.abs.s === '-' ? '▼' : '⑂';
  return (
    <div className={`tabular flex items-center gap-1.5 text-[15px] font-semibold ${className}`}>
      <span style={{ color }}>
        <span className="mr-1 text-[11px]">{arrow}</span>
        {formatTri(c.abs, { prefix: '$', showPlus: c.abs.s === '+' })} ({formatTri(c.pct, { suffix: '%', showPlus: c.pct.s === '+' })})
      </span>
      <span className="font-normal text-white/60">{label}</span>
    </div>
  );
}

export const changeColor = (from?: Tri, to?: Tri) => {
  const c = change(from, to);
  return c ? signColor(c.abs.s) : UP;
};

export function TimeframeChips({ value, onChange, color }: { value: Timeframe; onChange: (t: Timeframe) => void; color: string }) {
  return (
    <div className="flex justify-between px-3">
      {TIMEFRAMES.map((t) => {
        const active = t === value;
        const trian = t === 'TRIAN';
        return (
          <button
            key={t}
            onClick={() => {
              haptics.tap();
              onChange(t);
            }}
            className={`rounded-full px-2.5 py-1 text-[13px] font-bold ${active ? 'text-black' : trian ? 'text-pord' : 'text-white/80'}`}
            style={{ background: active ? (trian ? '#2EE06F' : color) : 'transparent' }}
            aria-pressed={active}
          >
            {t}
          </button>
        );
      })}
    </div>
  );
}

export function PricePill({ symbol }: { symbol: string }) {
  const price = useMarket((s) => s.prices[symbol]);
  const prev = useMarket((s) => s.prevClose[symbol]);
  const mode = useMarket((s) => s.pillMode);
  const cycle = useMarket((s) => s.cyclePill);
  const halted = tickerBySymbol.get(symbol)?.halted;
  if (!price) return null;
  const c = change(prev, price);
  const bg = halted ? '#3a3a3c' : c ? signColor(c.abs.s) : UP;
  const text = halted
    ? 'Halted'
    : mode === 'price'
      ? formatTri(price, { prefix: '$' })
      : mode === 'pct'
        ? formatTri(c!.pct, { suffix: '%', showPlus: c!.pct.s === '+' })
        : formatTri(rotate(price), { prefix: '$' });
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        haptics.tap();
        cycle();
      }}
      className="tabular min-w-[86px] rounded-md px-2 py-1.5 text-right text-[14px] font-semibold text-black"
      style={{ background: bg, color: halted ? '#aaa' : '#000' }}
      aria-label={`Price for ${symbol}, tap to change display`}
    >
      {text}
    </button>
  );
}

export { TF_LABEL };
