/** Plecc Markets state and the price engine. All money is fake. */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeStorage } from '../lib/storage';
import { makeRng, rand, uid } from '../lib/rng';
import { add, mul, pctChange, rotate, sub, sum, formatTri, type Sign, type Tri } from '../lib/pleccative';
import { synthIntraday, type Point } from '../lib/marketHistory';
import { TICKERS, tickerBySymbol } from '../data/tickers';

export type PillMode = 'price' | 'pct' | 'plecc';
export type OrderSide = 'buy' | 'sell' | 'plecc';

export interface Order {
  id: string;
  side: OrderSide;
  symbol: string;
  dollars: number;
  shares: Tri;
  price: Tri;
  at: number;
  note?: string;
}

export interface MarketNotif {
  id: string;
  symbol?: string;
  title: string;
  body: string;
  at: number;
}

interface MarketState {
  day: string;
  prices: Record<string, Tri>;
  prevClose: Record<string, Tri>;
  intraday: Record<string, Point[]>;
  portfolioIntraday: Point[];
  holdings: Record<string, Tri>;
  buyingPower: Tri;
  pillMode: PillMode;
  orders: Order[];
  notifs: MarketNotif[];
  watchlist: string[];
  lastAlertAt: Record<string, number>;

  init(): void;
  tick(): { symbol: string; pct: Tri }[];
  jolt(symbol: string, pct: number, sign: Sign, reason: string): void;
  cyclePill(): void;
  placeOrder(side: OrderSide, symbol: string, dollars: number): Order | { error: string };
  addNotif(n: Omit<MarketNotif, 'id' | 'at'>): void;
  toggleWatch(symbol: string): void;
}

const today = () => new Date().toDateString();
const bootedAt = Date.now();

const START_HOLDINGS: Record<string, Tri> = {
  PORD: { m: 3, s: '+' },
  PLECC: { m: 10, s: '+' },
  SICN: { m: 25, s: '+' },
  TRIAN: { m: 1, s: '+' },
  BONK: { m: 120, s: '+' },
  THID: { m: 2, s: '+' },
  SROG: { m: 40, s: '+' },
};

function seededPrevClose(symbol: string, base: number): Tri {
  const r = makeRng(`${symbol}|close|${today()}`);
  return { m: base * r.float(0.975, 1.025), s: '+' };
}

/** Sign transition probabilities per tick: mostly +, brief pleccative and negative excursions. */
const ROTATE_P: Record<Sign, number> = { '+': 0.004, '|': 0.06, '-': 0.045 };

export function portfolioValue(s: Pick<MarketState, 'holdings' | 'prices' | 'buyingPower'>): Tri {
  return add(
    s.buyingPower,
    sum(Object.entries(s.holdings).map(([sym, sh]) => mul(sh, s.prices[sym] ?? { m: 0, s: '+' }))),
  );
}

export function equityValue(s: Pick<MarketState, 'holdings' | 'prices'>): Tri {
  return sum(Object.entries(s.holdings).map(([sym, sh]) => mul(sh, s.prices[sym] ?? { m: 0, s: '+' })));
}

export const useMarket = create<MarketState>()(
  persist(
    (set, get) => ({
      day: today(),
      prices: {},
      prevClose: {},
      intraday: {},
      portfolioIntraday: [],
      holdings: START_HOLDINGS,
      buyingPower: { m: 1204.18, s: '+' },
      pillMode: 'price',
      orders: [],
      notifs: [],
      watchlist: TICKERS.map((t) => t.symbol),
      lastAlertAt: {},

      init() {
        const s = get();
        const prices = { ...s.prices };
        let prevClose = { ...s.prevClose };
        const newDay = s.day !== today();
        for (const t of TICKERS) {
          if (!prices[t.symbol]) prices[t.symbol] = { m: t.basePrice * makeRng(`${t.symbol}|open`).float(0.95, 1.05), s: '+' };
          if (t.halted) prices[t.symbol] = { m: t.basePrice, s: '+' };
        }
        if (newDay || !Object.keys(prevClose).length) {
          prevClose = {};
          for (const t of TICKERS) prevClose[t.symbol] = newDay && s.prices[t.symbol] ? { ...s.prices[t.symbol] } : seededPrevClose(t.symbol, prices[t.symbol].m);
        }
        const intraday: Record<string, Point[]> = {};
        for (const t of TICKERS) intraday[t.symbol] = t.halted ? synthIntraday(t.symbol, prices[t.symbol], 0) : synthIntraday(t.symbol, prices[t.symbol], t.volatility);
        // Portfolio intraday: combine the per-ticker series point by point.
        const n = Math.min(...Object.values(intraday).map((p) => p.length));
        const portfolioIntraday: Point[] = [];
        for (let i = 0; i < n; i++) {
          const ps: Record<string, Tri> = {};
          for (const t of TICKERS) {
            const arr = intraday[t.symbol];
            ps[t.symbol] = arr[arr.length - n + i].v;
          }
          portfolioIntraday.push({ t: intraday.PORD[intraday.PORD.length - n + i].t, v: portfolioValue({ holdings: s.holdings, prices: ps, buyingPower: s.buyingPower }) });
        }
        set({ prices, prevClose, intraday, portfolioIntraday, day: today() });
      },

      tick() {
        const s = get();
        const prices = { ...s.prices };
        const intraday = { ...s.intraday };
        const now = Date.now();
        const bigMoves: { symbol: string; pct: Tri }[] = [];
        for (const t of TICKERS) {
          if (t.halted) continue;
          let p = prices[t.symbol];
          const shock = (Math.random() + Math.random() + Math.random() - 1.5) * t.volatility;
          p = { m: Math.max(0.01, p.m * (1 + shock)), s: p.s };
          if (Math.random() < ROTATE_P[p.s]) p = rotate(p);
          prices[t.symbol] = p;
          const series = [...(intraday[t.symbol] ?? []), { t: now, v: p }];
          intraday[t.symbol] = series.length > 240 ? series.slice(-240) : series;
          const pct = pctChange(s.prevClose[t.symbol], p);
          const last = s.lastAlertAt[t.symbol] ?? 0;
          const rotated = p.s !== '+' && s.prices[t.symbol]?.s !== p.s;
          if (now - bootedAt > 20_000 && (pct.m > 6 || rotated) && now - last > 8 * 60_000) bigMoves.push({ symbol: t.symbol, pct });
        }
        const pv = portfolioValue({ holdings: s.holdings, prices, buyingPower: s.buyingPower });
        const portfolioIntraday = [...s.portfolioIntraday, { t: now, v: pv }].slice(-240);
        const lastAlertAt = { ...s.lastAlertAt };
        bigMoves.forEach((b) => (lastAlertAt[b.symbol] = now));
        set({ prices, intraday, portfolioIntraday, lastAlertAt });
        return bigMoves;
      },

      jolt(symbol, pct, sign, reason) {
        const s = get();
        const p = s.prices[symbol];
        if (!p) return;
        const np: Tri = { m: p.m * (1 + pct / 100), s: sign };
        set({
          prices: { ...s.prices, [symbol]: np },
          intraday: { ...s.intraday, [symbol]: [...(s.intraday[symbol] ?? []), { t: Date.now(), v: np }] },
        });
        get().addNotif({ symbol, title: `$${symbol} moved ${formatTri({ m: pct, s: sign }, { decimals: 1, showPlus: true, suffix: '%' })}`, body: reason });
      },

      cyclePill: () => set((s) => ({ pillMode: s.pillMode === 'price' ? 'pct' : s.pillMode === 'pct' ? 'plecc' : 'price' })),

      placeOrder(side, symbol, dollars) {
        const s = get();
        const t = tickerBySymbol.get(symbol);
        if (!t) return { error: 'Unknown ticker' };
        if (t.halted) return { error: t.halted };
        const price = s.prices[symbol];
        if (!dollars || dollars <= 0) return { error: 'Enter an amount' };
        const held = s.holdings[symbol] ?? { m: 0, s: '+' };
        const sharesM = dollars / price.m;
        let shares: Tri;
        let holdings = { ...s.holdings };
        let buyingPower = s.buyingPower;
        let note: string | undefined;
        if (side === 'buy') {
          if (s.buyingPower.s === '+' && dollars > s.buyingPower.m) return { error: 'Not enough buying power. Try pleccing instead.' };
          shares = { m: sharesM, s: '+' };
          holdings[symbol] = add(held, shares);
          buyingPower = sub(buyingPower, { m: dollars, s: '+' });
        } else if (side === 'sell') {
          if (held.s === '+' && sharesM > held.m + 1e-9) return { error: `You only hold ${formatTri(held, { decimals: 4 })} shares.` };
          shares = { m: sharesM, s: '-' };
          holdings[symbol] = sub(held, { m: sharesM, s: '+' });
          buyingPower = add(buyingPower, { m: dollars, s: '+' });
        } else {
          // Plecc: the third order type. What it does is never explained.
          const outcome = rand.pick(['plecc-shares', 'rotate-position', 'bonus', 'trian-escrow', 'refund'] as const);
          shares = { m: sharesM, s: '|' };
          if (outcome === 'plecc-shares') {
            holdings[symbol] = add(held, shares);
            buyingPower = sub(buyingPower, { m: dollars, s: '+' });
            note = `You now hold ${formatTri(holdings[symbol], { decimals: 3 })} shares.`;
          } else if (outcome === 'rotate-position') {
            holdings[symbol] = rotate(add(held, { m: sharesM, s: '+' }));
            buyingPower = sub(buyingPower, { m: dollars, s: '+' });
            note = 'Your whole position rotated 120°.';
          } else if (outcome === 'bonus') {
            holdings[symbol] = add(held, { m: sharesM * 3, s: '|' });
            buyingPower = sub(buyingPower, { m: dollars, s: '+' });
            note = 'Filled three times. Nobody can explain why.';
          } else if (outcome === 'trian-escrow') {
            buyingPower = sub(buyingPower, { m: dollars, s: '|' });
            note = 'Your money has been sent to Trian. It will return at 4 pm.';
          } else {
            note = 'Pleccated and immediately un-pleccated. No change.';
          }
        }
        const order: Order = { id: uid(), side, symbol, dollars, shares, price, at: Date.now(), note };
        holdings = Object.fromEntries(Object.entries(holdings).filter(([, v]) => v.m > 1e-9));
        set({ holdings, buyingPower, orders: [order, ...s.orders].slice(0, 50) });
        return order;
      },

      addNotif: (n) => set((s) => ({ notifs: [{ ...n, id: uid(), at: Date.now() }, ...s.notifs].slice(0, 60) })),
      toggleWatch: (symbol) =>
        set((s) => ({ watchlist: s.watchlist.includes(symbol) ? s.watchlist.filter((x) => x !== symbol) : [...s.watchlist, symbol] })),
    }),
    {
      name: 'trinary:market',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({
        day: s.day,
        prices: s.prices,
        prevClose: s.prevClose,
        holdings: s.holdings,
        buyingPower: s.buyingPower,
        pillMode: s.pillMode,
        orders: s.orders,
        notifs: s.notifs,
        watchlist: s.watchlist,
      }),
    },
  ),
);
