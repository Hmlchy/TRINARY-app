/** Plecc Markets: a parody trading app where prices can go pleccative. All money is fake. */
import { useEffect, useMemo, useState } from 'react';
import { Bell, CircleUser, Home, PieChart, Search } from 'lucide-react';
import { NavStack, useNav } from '../../components/NavStack';
import { Chart, Sparkline } from '../../components/Chart';
import { useMarket, portfolioValue, equityValue } from '../../store/market';
import { useOs } from '../../store/os';
import { TICKERS, tickerBySymbol } from '../../data/tickers';
import { formatTri, mul, signColor, type Tri } from '../../lib/pleccative';
import { labelFor, type Timeframe } from '../../lib/marketHistory';
import { timeAgoShort } from '../../lib/time';
import { ChangeLine, PricePill, TF_LABEL, TimeframeChips, changeColor, useSeries, PLECC } from './common';
import { StockDetail } from './StockDetail';
import { ForkArrowGlyph } from '../../components/Glyphs';

type Tab = 'home' | 'investing' | 'search' | 'notifications' | 'account';

function StockRow({ symbol }: { symbol: string }) {
  const nav = useNav();
  const held = useMarket((s) => s.holdings[symbol]);
  const prev = useMarket((s) => s.prevClose[symbol]);
  const price = useMarket((s) => s.prices[symbol]);
  const series = useMarket((s) => s.intraday[symbol]);
  const t = tickerBySymbol.get(symbol)!;
  const color = t.halted ? '#666' : changeColor(prev, price);
  return (
    <button className="flex w-full items-center gap-3 border-b border-white/10 py-3 text-left" onClick={() => nav.push(<StockDetail symbol={symbol} />)}>
      <div className="min-w-0 flex-1">
        <div className="text-[16px] font-bold">${symbol}</div>
        <div className="truncate text-[13px] text-white/55">{held ? `${formatTri(held, { decimals: held.m % 1 ? 3 : 0 })} shares` : t.name}</div>
      </div>
      <div className="text-white/50">{series && <Sparkline points={series} color={color} baseline={prev?.m} />}</div>
      <PricePill symbol={symbol} />
    </button>
  );
}

function BigChart({ symbol, baseline, onScrubLabel }: { symbol: 'portfolio'; baseline?: Tri; onScrubLabel?: (v: Tri | null, label: string | null) => void }) {
  const [tf, setTf] = useState<Timeframe>('1D');
  const series = useSeries(symbol, tf);
  const current = series[series.length - 1]?.v;
  const base = tf === '1D' ? baseline ?? series[0]?.v : series[0]?.v;
  const color = changeColor(base, current);
  return (
    <>
      <div className="mt-3 text-white">
        <Chart
          points={series}
          color={color}
          baseline={tf === '1D' ? base?.m : undefined}
          onScrub={(i) => onScrubLabel?.(i == null ? null : series[i]?.v ?? null, i == null ? TF_LABEL[tf] : labelFor(tf, series[i]?.t ?? Date.now()))}
        />
      </div>
      <div className="mt-2">
        <TimeframeChips value={tf} onChange={(t) => { setTf(t); onScrubLabel?.(null, TF_LABEL[t]); }} color={color} />
      </div>
    </>
  );
}

function HomeTab() {
  const holdings = useMarket((s) => s.holdings);
  const prices = useMarket((s) => s.prices);
  const bp = useMarket((s) => s.buyingPower);
  const watchlist = useMarket((s) => s.watchlist);
  const intraday = useMarket((s) => s.portfolioIntraday);
  const total = portfolioValue({ holdings, prices, buyingPower: bp });
  const [scrubV, setScrubV] = useState<Tri | null>(null);
  const [label, setLabel] = useState('Today');
  const base = intraday[0]?.v;
  const shown = scrubV ?? total;
  const owned = Object.keys(holdings);
  const watchOnly = watchlist.filter((s) => !owned.includes(s));
  return (
    <div className="h-full overflow-y-auto overscroll-contain pb-24" style={{ paddingTop: 'var(--sat)' }}>
      <div className="px-5 pt-4">
        <div className="text-[13px] font-semibold text-white/55">Investing</div>
        {/* the big number is always written pleccative */}
        <div className="tabular text-[36px] font-semibold leading-tight">
          <span style={{ color: PLECC }}>|</span>
          {formatTri({ m: shown.m, s: '+' }, { prefix: '$' })}
        </div>
        <ChangeLine from={base} to={shown} label={label} />
      </div>
      <BigChart symbol="portfolio" baseline={base} onScrubLabel={(v, l) => { setScrubV(v); if (l) setLabel(l); }} />
      <button className="mt-5 flex w-full items-center justify-between border-y border-white/10 px-5 py-3.5 text-[16px]" onClick={() => useOs.getState().showToast('Deposits are pord-only this week')}>
        <span>Buying power</span>
        <span className="tabular font-semibold"><span style={{ color: PLECC }}>|</span>{formatTri({ m: bp.m, s: '+' }, { prefix: '$' })} ›</span>
      </button>
      <div className="px-5 pt-6">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[22px] font-bold">Stocks</h2>
          <span className="text-[12px] text-white/45">tap a price to switch: $ · % · |</span>
        </div>
        {owned.map((s) => <StockRow key={s} symbol={s} />)}
        {watchOnly.length > 0 && <h2 className="mt-6 text-[22px] font-bold">Watchlist</h2>}
        {watchOnly.map((s) => <StockRow key={s} symbol={s} />)}
      </div>
    </div>
  );
}

const ALLOC_COLORS = ['#2EE06F', '#9B5CFF', '#FFD43B', '#4D96FF', '#FF6B6B', '#FF9F0A', '#6EDE8A'];

function InvestingTab() {
  const holdings = useMarket((s) => s.holdings);
  const prices = useMarket((s) => s.prices);
  const bp = useMarket((s) => s.buyingPower);
  const equity = equityValue({ holdings, prices });
  const rows = Object.entries(holdings).map(([sym, sh]) => ({ sym, value: mul(sh, prices[sym] ?? { m: 0, s: '+' }) }));
  const sumM = rows.reduce((a, r) => a + r.value.m, 0) || 1;
  return (
    <div className="h-full overflow-y-auto overscroll-contain px-5 pb-24" style={{ paddingTop: 'calc(var(--sat) + 16px)' }}>
      <div className="text-[13px] font-semibold text-white/55">Total investing</div>
      <div className="tabular text-[34px] font-semibold"><span style={{ color: PLECC }}>|</span>{formatTri({ m: equity.m, s: '+' }, { prefix: '$' })}</div>
      <div className="mt-4 flex h-3 overflow-hidden rounded-full">
        {rows.map((r, i) => (
          <div key={r.sym} style={{ width: `${(r.value.m / sumM) * 100}%`, background: r.value.s === '|' ? PLECC : ALLOC_COLORS[i % ALLOC_COLORS.length] }} />
        ))}
      </div>
      <div className="mt-5 space-y-0">
        {rows.map((r, i) => (
          <div key={r.sym} className="flex items-center gap-3 border-b border-white/10 py-3">
            <span className="h-3 w-3 rounded-full" style={{ background: r.value.s === '|' ? PLECC : ALLOC_COLORS[i % ALLOC_COLORS.length] }} />
            <span className="flex-1 font-semibold">${r.sym}</span>
            <span className="tabular text-white/70">{Math.round((r.value.m / sumM) * 100)}%</span>
            <span className="tabular w-28 text-right font-semibold" style={{ color: signColor(r.value.s === '+' ? '+' : r.value.s) === '#1FD05C' ? '#fff' : signColor(r.value.s) }}>{formatTri(r.value, { prefix: '$' })}</span>
          </div>
        ))}
        <div className="flex items-center gap-3 py-3">
          <span className="h-3 w-3 rounded-full bg-white/40" />
          <span className="flex-1 font-semibold">Cash</span>
          <span className="tabular font-semibold">{formatTri(bp, { prefix: '$' })}</span>
        </div>
      </div>
    </div>
  );
}

const LISTS = [
  { name: 'Third Options', syms: ['PORD', 'PLECC', 'SICN'] },
  { name: 'Trian Plays', syms: ['TRIAN', 'BONK'] },
  { name: 'Real Estate (incl. thidrooms)', syms: ['THID'] },
  { name: 'Delisted (do not look)', syms: ['SROG'] },
];

function SearchTab() {
  const [q, setQ] = useState('');
  const results = TICKERS.filter((t) => !q || t.symbol.toLowerCase().includes(q.toLowerCase()) || t.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="h-full overflow-y-auto overscroll-contain px-5 pb-24" style={{ paddingTop: 'calc(var(--sat) + 10px)' }}>
      <div className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5">
        <Search size={18} className="text-white/50" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tickers" className="flex-1 bg-transparent text-white outline-none placeholder:text-white/40" />
      </div>
      {!q && (
        <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto">
          {LISTS.map((l) => (
            <button key={l.name} onClick={() => setQ(l.syms[0])} className="shrink-0 rounded-full border border-white/20 px-3.5 py-1.5 text-[14px] font-semibold">
              {l.name}
            </button>
          ))}
        </div>
      )}
      <div className="mt-3">
        {results.map((t) => <StockRow key={t.symbol} symbol={t.symbol} />)}
      </div>
    </div>
  );
}

function NotificationsTab() {
  const notifs = useMarket((s) => s.notifs);
  const orders = useMarket((s) => s.orders);
  const items = useMemo(
    () => [...notifs.map((n) => ({ id: n.id, at: n.at, title: n.title, body: n.body })), ...orders.map((o) => ({ id: o.id, at: o.at, title: `${o.side === 'plecc' ? 'Plecc' : o.side === 'buy' ? 'Buy' : 'Sell'} order filled`, body: `$${o.symbol} · $${o.dollars.toFixed(2)}${o.note ? ` · ${o.note}` : ''}` }))].sort((a, b) => b.at - a.at),
    [notifs, orders],
  );
  return (
    <div className="h-full overflow-y-auto overscroll-contain px-5 pb-24" style={{ paddingTop: 'calc(var(--sat) + 16px)' }}>
      <h1 className="text-[28px] font-bold">Notifications</h1>
      {items.length === 0 && <div className="mt-10 text-center text-white/50">Nothing yet. Prices are rotating quietly.</div>}
      {items.map((n) => (
        <div key={n.id} className="border-b border-white/10 py-3">
          <div className="flex justify-between text-[15px] font-semibold">
            <span>{n.title}</span>
            <span className="text-[13px] font-normal text-white/45">{timeAgoShort(n.at)}</span>
          </div>
          <div className="text-[14px] text-white/70">{n.body}</div>
        </div>
      ))}
    </div>
  );
}

function AccountTab() {
  const holdings = useMarket((s) => s.holdings);
  const prices = useMarket((s) => s.prices);
  const bp = useMarket((s) => s.buyingPower);
  const orders = useMarket((s) => s.orders);
  const total = portfolioValue({ holdings, prices, buyingPower: bp });
  return (
    <div className="h-full overflow-y-auto overscroll-contain px-5 pb-24" style={{ paddingTop: 'calc(var(--sat) + 16px)' }}>
      <div className="flex items-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10"><ForkArrowGlyph size={30} stroke="#2EE06F" /></div>
        <div>
          <div className="text-[22px] font-bold">You</div>
          <div className="text-[14px] text-white/55">Markets member since Trian</div>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white/[.07] p-4">
          <div className="text-[13px] text-white/55">Total value</div>
          <div className="tabular text-[20px] font-semibold" style={{ color: total.s === '|' ? PLECC : undefined }}>{formatTri(total, { prefix: '$' })}</div>
        </div>
        <div className="rounded-2xl bg-white/[.07] p-4">
          <div className="text-[13px] text-white/55">Buying power</div>
          <div className="tabular text-[20px] font-semibold" style={{ color: bp.s === '|' ? PLECC : undefined }}>{formatTri(bp, { prefix: '$' })}</div>
        </div>
      </div>
      <div className="mt-6 overflow-hidden rounded-2xl bg-white/[.07] text-[16px]">
        {['Statements & history', 'Settings', 'Pord tax documents', 'Help (sicnorp)'].map((l, i) => (
          <button key={l} className={`flex w-full justify-between px-4 py-3.5 ${i ? 'border-t border-white/10' : ''}`} onClick={() => useOs.getState().showToast(`${l}: available at Trian`)}>
            {l} <span className="text-white/40">›</span>
          </button>
        ))}
      </div>
      <div className="mt-6 text-[13px] font-semibold text-white/55">{orders.length} orders placed</div>
      <div className="mt-6 rounded-2xl border border-white/15 p-4 text-[14px] leading-snug text-white/80">
        <b className="text-white">Fake money. Not financial advice. Pords are not securities.</b>
        <br />
        Markets is a parody inside TRINARY. Prices are randomly generated and can rotate 120° into pleccative territory. No real assets, accounts or money exist.
      </div>
    </div>
  );
}

const TABS: { key: Tab; label: string; icon: JSX.Element }[] = [
  { key: 'home', label: 'Home', icon: <Home size={25} /> },
  { key: 'investing', label: 'Investing', icon: <PieChart size={25} /> },
  { key: 'search', label: 'Search', icon: <Search size={25} /> },
  { key: 'notifications', label: 'Notifications', icon: <Bell size={25} /> },
  { key: 'account', label: 'Account', icon: <CircleUser size={25} /> },
];

function Root() {
  const [tab, setTab] = useState<Tab>('home');
  const nav = useNav();
  useEffect(() => {
    const d = useOs.getState().consumeDeepLink('market');
    if (d?.target?.startsWith('stock:')) {
      const sym = d.target.slice(6);
      if (tickerBySymbol.has(sym)) nav.push(<StockDetail symbol={sym} />);
    }
  }, [nav]);
  return (
    <div className="absolute inset-0 bg-black text-white" style={{ ['--chart-bg' as string]: '#000' }}>
      <div className="absolute inset-0">
        {tab === 'home' && <HomeTab />}
        {tab === 'investing' && <InvestingTab />}
        {tab === 'search' && <SearchTab />}
        {tab === 'notifications' && <NotificationsTab />}
        {tab === 'account' && <AccountTab />}
      </div>
      <nav className="absolute inset-x-0 bottom-0 flex justify-around border-t border-white/10 bg-black pt-2" style={{ paddingBottom: 'calc(var(--sab) - 4px)' }}>
        {TABS.map((t) => (
          <button key={t.key} aria-label={t.label} aria-current={tab === t.key} onClick={() => setTab(t.key)} className={`flex h-10 w-14 items-center justify-center ${tab === t.key ? 'text-white' : 'text-white/40'}`}>
            {t.icon}
          </button>
        ))}
      </nav>
    </div>
  );
}

export default function PleccMarkets() {
  return <NavStack dark root={<Root />} />;
}
