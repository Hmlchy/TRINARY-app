/** Order flow: amount on a custom keypad → review → swipe up to submit → filled (with confetti). */
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Segmented } from '../../components/ui';
import { ChevronUp, Delete, X } from 'lucide-react';
import { BottomSheet } from '../../components/BottomSheet';
import { Confetti } from '../../components/Effects';
import { useMarket, type Order, type OrderSide } from '../../store/market';
import { formatTri } from '../../lib/pleccative';
import { haptics } from '../../lib/haptics';
import { sfx } from '../../lib/audio';
import { PLECC, UP } from './common';

const SIDE_COLOR: Record<OrderSide, string> = { buy: UP, sell: '#FF5B37', plecc: PLECC };

function SwipeUp({ color, onSubmit }: { color: string; onSubmit: () => void }) {
  const y = useMotionValue(0);
  const opacity = useTransform(y, [-120, 0], [0.2, 1]);
  return (
    <div className="relative flex h-[120px] flex-col items-center justify-end">
      <motion.div
        className="flex cursor-grab flex-col items-center"
        style={{ y }}
        drag="y"
        dragConstraints={{ top: -140, bottom: 0 }}
        dragElastic={0.1}
        dragMomentum={false}
        onDragEnd={() => {
          if (y.get() < -90) {
            haptics.success();
            onSubmit();
          } else animate(y, 0, { type: 'spring', stiffness: 500, damping: 30 });
        }}
      >
        <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1.4 }}>
          <ChevronUp size={30} style={{ color }} />
        </motion.div>
        <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ background: color }}>
          <ChevronUp size={28} color="#000" strokeWidth={3} />
        </div>
      </motion.div>
      <motion.div className="mt-2 text-[15px] font-semibold text-white/80" style={{ opacity }}>
        Swipe up to submit
      </motion.div>
      <button className="sr-only" onClick={onSubmit}>Submit order</button>
    </div>
  );
}

export function OrderSheet({ symbol, side, onClose }: { symbol: string; side: OrderSide | null; onClose: () => void }) {
  const price = useMarket((s) => s.prices[symbol]);
  const bp = useMarket((s) => s.buyingPower);
  const held = useMarket((s) => s.holdings[symbol]);
  const place = useMarket((s) => s.placeOrder);
  const [amount, setAmount] = useState('');
  const [step, setStep] = useState<'amount' | 'review' | 'done'>('amount');
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [pay, setPay] = useState<'card' | 'cash' | 'cirnk'>('cash');
  const [confetti, setConfetti] = useState(0);

  useEffect(() => {
    if (side) {
      setAmount('');
      setStep('amount');
      setError(null);
      setOrder(null);
    }
  }, [side]);

  if (!price) return null;
  const color = side ? SIDE_COLOR[side] : UP;
  const dollars = parseFloat(amount || '0');
  const verb = side === 'buy' ? 'Buy' : side === 'sell' ? 'Sell' : 'Plecc';

  const press = (k: string) => {
    haptics.tap();
    setError(null);
    setAmount((a) => {
      if (k === 'del') return a.slice(0, -1);
      if (k === '.') return a.includes('.') ? a : (a || '0') + '.';
      const next = a === '0' ? k : a + k;
      const [, dec] = next.split('.');
      if (dec && dec.length > 2) return a;
      if (parseFloat(next) > 1_000_000) return a;
      return next;
    });
  };

  const submit = () => {
    if (!side) return;
    const r = place(side, symbol, dollars);
    if ('error' in r) {
      setError(r.error);
      setStep('amount');
      sfx('error');
      return;
    }
    setOrder(r);
    setStep('done');
    setConfetti((c) => c + 1);
    sfx(side === 'plecc' ? 'plecc' : 'cash');
  };

  return (
    <BottomSheet open={!!side} onClose={onClose} dark height="94%" bare>
      <div className="relative flex h-full flex-col bg-black px-5 text-white">
        <div className="flex h-14 items-center justify-between">
          <button aria-label="Close" onClick={onClose}><X size={26} /></button>
          <span className="text-[13px] font-semibold text-white/60">{step === 'done' ? '' : 'Dollars ▾'}</span>
        </div>
        <AnimatePresence mode="wait">
          {step === 'amount' && (
            <motion.div key="amount" className="flex flex-1 flex-col" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
              <h2 className="text-[26px] font-bold">{verb} ${symbol}</h2>
              <div className="mt-1 text-[14px] text-white/60">
                {side === 'sell' ? `You hold ${formatTri(held ?? { m: 0, s: '+' }, { decimals: 4 })} shares` : `${formatTri(bp, { prefix: '$' })} buying power available`}
              </div>
              <div className="mt-8 flex items-center justify-between border-b border-white/10 pb-3 text-[15px]">
                <span>Amount</span>
                <span className="tabular text-[40px] font-semibold" style={{ color: amount ? '#fff' : 'rgba(255,255,255,.3)' }}>${amount || '0'}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 py-3 text-[15px]">
                <span className="text-white/60">Market price</span>
                <span className="tabular">{formatTri(price, { prefix: '$' })}</span>
              </div>
              <div className="flex justify-between py-3 text-[15px]">
                <span className="text-white/60">Est. shares</span>
                <span className="tabular" style={{ color: side === 'plecc' ? '#9B5CFF' : undefined }}>{side === 'plecc' ? '|' : ''}{(dollars / price.m || 0).toFixed(5)}</span>
              </div>
              {error && <div className="mt-2 rounded-lg bg-[#FF5B37]/15 px-3 py-2 text-[14px] text-[#FF8A70]">{error}</div>}
              <div className="mt-auto grid grid-cols-3 gap-y-1 pb-3 text-[28px] font-medium">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'].map((k) => (
                  <button key={k} onClick={() => press(k)} className="flex h-[58px] items-center justify-center rounded-xl active:bg-white/10" aria-label={k === 'del' ? 'Delete' : k}>
                    {k === 'del' ? <Delete size={26} /> : k}
                  </button>
                ))}
              </div>
              <button
                disabled={!dollars}
                onClick={() => setStep('review')}
                className="mb-3 h-12 rounded-full text-[16px] font-bold text-black disabled:opacity-40"
                style={{ background: color }}
              >
                Review Order
              </button>
            </motion.div>
          )}
          {step === 'review' && (
            <motion.div key="review" className="flex flex-1 flex-col" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
              <h2 className="text-[26px] font-bold">Review</h2>
              <p className="mt-2 text-[15px] leading-snug text-white/75">
                You are placing a market order to {verb.toLowerCase()} <b>${amount}</b> of ${symbol}
                {side === 'plecc' ? '. Pleccing has consequences that have never been explained.' : '. Your order will execute at the best available fake price.'}
              </p>
              <div className="mt-6 space-y-3 text-[15px]">
                <div className="flex justify-between"><span className="text-white/60">Amount</span><span className="tabular">${dollars.toFixed(2)}</span></div>
                <div className="flex justify-between"><span className="text-white/60">Est. price</span><span className="tabular">{formatTri(price, { prefix: '$' })}</span></div>
                <div className="flex justify-between"><span className="text-white/60">Est. shares</span><span className="tabular" style={{ color: side === 'plecc' ? '#9B5CFF' : undefined }}>{side === 'plecc' ? '|' : ''}{(dollars / price.m).toFixed(5)}</span></div>
                <div className="flex justify-between"><span className="text-white/60">Fees</span><span className="tabular">$0.00 (|$0.00)</span></div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-white/60">Pay with</span>
                  <div className="w-[200px]">
                    <Segmented dark value={pay} onChange={setPay} options={[{ value: 'card', label: 'Card' }, { value: 'cash', label: 'Cash' }, { value: 'cirnk', label: 'Cirnk' }]} />
                  </div>
                </div>
                {pay === 'cirnk' && <div className="text-[13px] text-plecc">Cirnk is neither card nor cash. It settles at Trian.</div>}
              </div>
              <button className="mt-4 self-start text-[14px] font-semibold" style={{ color }} onClick={() => setStep('amount')}>Edit</button>
              <div className="mt-auto pb-4">
                <SwipeUp color={color} onSubmit={submit} />
              </div>
            </motion.div>
          )}
          {step === 'done' && order && (
            <motion.div key="done" className="flex flex-1 flex-col items-center justify-center text-center" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <div className="flex h-20 w-20 items-center justify-center rounded-full text-[38px] text-black" style={{ background: color }}>✓</div>
              <h2 className="mt-5 text-[26px] font-bold">{side === 'plecc' ? 'Plecc filled' : 'Order filled'}</h2>
              <p className="mt-2 text-[15px] text-white/75">
                {verb} ${order.dollars.toFixed(2)} of ${symbol} at {formatTri(order.price, { prefix: '$' })}
              </p>
              {order.note && <p className="mt-2 text-[15px] font-semibold" style={{ color }}>{order.note}</p>}
              <button onClick={onClose} className="mb-6 mt-auto h-12 w-full rounded-full text-[16px] font-bold text-black" style={{ background: color }}>
                Done
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <Confetti nonce={confetti} green={side === 'plecc'} />
      </div>
    </BottomSheet>
  );
}
