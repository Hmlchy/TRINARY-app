import { useMemo, useState } from 'react';
import { Star, OctagonX } from 'lucide-react';
import { NavHeader } from '../../components/NavStack';
import { Chart } from '../../components/Chart';
import { useMarket } from '../../store/market';
import { tickerBySymbol } from '../../data/tickers';
import { formatTri, mul, sub, signColor } from '../../lib/pleccative';
import { labelFor, type Timeframe } from '../../lib/marketHistory';
import { useStatusBarStyle } from '../../lib/useClock';
import { ChangeLine, TF_LABEL, TimeframeChips, changeColor, useSeries, PLECC, UP } from './common';
import { OrderSheet } from './OrderSheet';
import type { OrderSide } from '../../store/market';
import { timeAgoShort } from '../../lib/time';

function Stat({ label, value, plecc }: { label: string; value: string; plecc?: boolean }) {
  return (
    <div className="flex justify-between border-b border-white/10 py-2.5 text-[15px]">
      <span className="text-white/60">{label}</span>
      <span className="tabular font-semibold" style={{ color: plecc || value.startsWith('|') ? PLECC : undefined }}>{value}</span>
    </div>
  );
}

export function StockDetail({ symbol }: { symbol: string }) {
  const t = tickerBySymbol.get(symbol)!;
  const price = useMarket((s) => s.prices[symbol]);
  const prev = useMarket((s) => s.prevClose[symbol]);
  const held = useMarket((s) => s.holdings[symbol]);
  const watch = useMarket((s) => s.watchlist.includes(symbol));
  const toggleWatch = useMarket((s) => s.toggleWatch);
  const allOrders = useMarket((s) => s.orders);
  const orders = useMemo(() => allOrders.filter((o) => o.symbol === symbol), [allOrders, symbol]);
  const [tf, setTf] = useState<Timeframe>('1D');
  const [scrub, setScrub] = useState<number | null>(null);
  const [side, setSide] = useState<OrderSide | null>(null);
  const [more, setMore] = useState(false);
  useStatusBarStyle('light');
  const series = useSeries(symbol, tf);
  if (!price) return null;

  const base = tf === '1D' ? prev : series[0]?.v;
  const shown = scrub != null ? series[scrub]?.v ?? price : price;
  const color = changeColor(base, price);
  const label = scrub != null && series[scrub] ? labelFor(tf, series[scrub].t) : TF_LABEL[tf];
  const lows = series.map((p) => p.v.m);
  const total = analystsTotal(t.analysts);
  const marketValue = held ? mul(held, price) : null;

  return (
    <div className="flex h-full flex-col bg-black text-white" style={{ paddingTop: 'var(--sat)', ['--chart-bg' as string]: '#000' }}>
      <NavHeader dark title={<span className="text-[15px]">${symbol}</span>} right={<button aria-label="Watchlist" onClick={() => toggleWatch(symbol)}><Star size={22} fill={watch ? '#fff' : 'none'} /></button>} />
      <div className="flex-1 overflow-y-auto overscroll-contain pb-[140px]">
        <div className="px-5">
          <div className="text-[15px] text-white/70">{t.name}</div>
          <div className="tabular text-[34px] font-semibold leading-tight">
            <span style={{ color: PLECC }}>|</span>
            {formatTri({ m: shown.m, s: '+' }, { prefix: '$' })}
          </div>
          <ChangeLine from={base} to={shown} label={label} />
        </div>
        {t.halted && (
          <div className="mx-5 mt-3 flex items-center gap-2 rounded-xl bg-white/10 p-3 text-[14px]">
            <OctagonX size={20} className="shrink-0 text-[#FF5B37]" /> {t.halted}
          </div>
        )}
        <div className="mt-4 text-white">
          <Chart points={series} color={color} baseline={tf === '1D' ? prev?.m : undefined} onScrub={setScrub} />
        </div>
        <div className="mt-2">
          <TimeframeChips value={tf} onChange={setTf} color={color} />
        </div>

        {held && marketValue && (
          <section className="mt-6 px-5">
            <h3 className="mb-1 text-[20px] font-bold">Your position</h3>
            <div className="grid grid-cols-2 gap-x-6">
              <Stat label="Shares" value={formatTri(held, { decimals: 4 })} />
              <Stat label="Market value" value={formatTri(marketValue, { prefix: '$' })} />
              <Stat label="Today's return" value={formatTri(mul(held, sub(price, prev ?? price)), { prefix: '$', showPlus: true })} />
              <Stat label="Portfolio diversity" value={held.s === '|' ? '|∞%' : `${Math.min(100, Math.round((marketValue.m / 5000) * 100))}%`} />
            </div>
          </section>
        )}

        <section className="mt-6 px-5">
          <h3 className="mb-1 text-[20px] font-bold">About</h3>
          <p className={`text-[15px] leading-snug text-white/85 ${more ? '' : 'line-clamp-3'}`}>{t.about}</p>
          <button className="mt-1 text-[15px] font-semibold" style={{ color }} onClick={() => setMore(!more)}>{more ? 'Show less' : 'Show more'}</button>
        </section>

        <section className="mt-6 px-5">
          <h3 className="mb-1 text-[20px] font-bold">Key statistics</h3>
          <div className="grid grid-cols-2 gap-x-6">
            <Stat label="Market cap" value={t.marketCap} />
            <Stat label="P/E ratio" value={t.pe} />
            <Stat label="Pord ratio" value={t.pordRatio} />
            <Stat label="Dividend yield" value={t.dividend} />
            <Stat label="52 Wk high" value={`$${(Math.max(...lows, price.m) * 1.18).toFixed(2)}`} />
            <Stat label="52 Wk low" value={`$${(Math.min(...lows, price.m) * 0.71).toFixed(2)}`} />
            <Stat label="52 Wk plecc" value={`|$${(price.m * 0.93).toFixed(2)}`} />
            <Stat label="Volume" value={`${(t.basePrice * 13.7).toFixed(1)}K`} />
          </div>
        </section>

        <section className="mt-6 px-5">
          <h3 className="mb-2 text-[20px] font-bold">News</h3>
          {t.news.map((n) => (
            <div key={n.headline} className="border-b border-white/10 py-3">
              <div className="text-[13px] font-semibold text-white/60">{n.source} · {n.ago}</div>
              <div className="mt-0.5 text-[16px] font-semibold leading-snug">{n.headline}</div>
            </div>
          ))}
        </section>

        <section className="mt-6 px-5">
          <h3 className="mb-3 text-[20px] font-bold">Analyst ratings</h3>
          <div className="flex items-center gap-5">
            <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-full border-4" style={{ borderColor: color }}>
              <span className="text-[24px] font-bold">{Math.round((t.analysts.buy / total) * 100)}%</span>
              <span className="text-[11px] text-white/60">of {total} say buy</span>
            </div>
            <div className="flex-1 space-y-2 text-[13px]">
              {([['Buy', t.analysts.buy, UP], ['Hold', t.analysts.hold, '#fff'], ['Sicnorp', t.analysts.sicnorp, PLECC]] as const).map(([l, v, c]) => (
                <div key={l} className="flex items-center gap-2">
                  <span className="w-14">{l}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full rounded-full" style={{ width: `${(v / total) * 100}%`, background: c }} />
                  </div>
                  <span className="tabular w-9 text-right">{Math.round((v / total) * 100)}%</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {orders.length > 0 && (
          <section className="mt-6 px-5">
            <h3 className="mb-1 text-[20px] font-bold">History</h3>
            {orders.map((o) => (
              <div key={o.id} className="flex justify-between border-b border-white/10 py-2.5 text-[15px]">
                <span>
                  <span className="font-semibold capitalize" style={{ color: o.side === 'plecc' ? PLECC : undefined }}>{o.side}</span> · {timeAgoShort(o.at)}
                </span>
                <span className="tabular">${o.dollars.toFixed(2)}</span>
              </div>
            ))}
          </section>
        )}
        <p className="mt-6 px-5 text-[12px] leading-snug text-white/45">Fake money. Not financial advice. Pords are not securities. Prices are generated and may rotate 120° without notice.</p>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex gap-2.5 border-t border-white/10 bg-black px-4 pt-3" style={{ paddingBottom: 'calc(var(--sab) + 6px)' }}>
        <button disabled={!!t.halted} onClick={() => setSide('sell')} className="h-12 flex-1 rounded-full border border-white/25 text-[16px] font-bold disabled:opacity-30" style={{ color }}>Sell</button>
        <button disabled={!!t.halted} onClick={() => setSide('plecc')} className="h-12 flex-1 rounded-full text-[16px] font-bold text-white disabled:opacity-30" style={{ background: PLECC }}>Plecc</button>
        <button disabled={!!t.halted} onClick={() => setSide('buy')} className="h-12 flex-1 rounded-full text-[16px] font-bold text-black disabled:opacity-30" style={{ background: price.s === '-' ? signColor('-') : color === PLECC ? UP : color }}>Buy</button>
      </div>
      <OrderSheet symbol={symbol} side={side} onClose={() => setSide(null)} />
    </div>
  );
}

const analystsTotal = (a: { buy: number; hold: number; sicnorp: number }) => Math.max(1, a.buy + a.hold + a.sicnorp);
