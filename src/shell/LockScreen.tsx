import { motion } from 'framer-motion';
import { Camera, Flashlight, Lock } from 'lucide-react';
import { useState } from 'react';
import { useOs } from '../store/os';
import { useWeather } from '../store/weather';
import { useMarket } from '../store/market';
import { useClock } from '../lib/useClock';
import { isTrian, longDate, trianClock } from '../lib/time';
import { wallpaperUri } from '../lib/art';
import { dayPord } from '../lib/pord';
import { bonkPhase } from '../lib/bonk';
import { formatTri, pctChange, signColor } from '../lib/pleccative';
import { NotificationCard } from './NotificationBanner';
import { BonkGlyph, PordGlyph } from '../components/Glyphs';
import { haptics } from '../lib/haptics';

function Widgets() {
  const city = useWeather((s) => s.cities[0]);
  const fc = useWeather((s) => (city ? s.forecasts[city.id] : undefined));
  const price = useMarket((s) => s.prices.PORD);
  const prev = useMarket((s) => s.prevClose.PORD);
  const bonk = bonkPhase();
  const pct = price && prev ? pctChange(prev, price) : null;
  const pords = city ? dayPord(city.id) : 0;
  return (
    <div className="mt-2 flex justify-center gap-2 text-white">
      <div className="material flex h-[62px] w-[100px] flex-col items-center justify-center rounded-2xl" style={{ background: pords >= 6 ? 'rgba(46,224,111,.35)' : undefined }}>
        <PordGlyph size={16} className="text-pord" />
        <div className="text-[15px] font-semibold">{city ? `${pords} pord${pords === 1 ? '' : 's'}` : '— pords'}</div>
        <div className="text-[10px] text-white/70">Forecast{fc ? ` · ${Math.round(fc.data.current.temp)}°` : ''}</div>
      </div>
      <div className="material flex h-[62px] w-[100px] flex-col items-center justify-center rounded-2xl">
        <BonkGlyph size={16} />
        <div className="text-[12px] font-semibold leading-tight">{bonk.name}</div>
        <div className="text-[10px] text-white/70">|{bonk.illumination}% bonked</div>
      </div>
      <div className="material flex h-[62px] w-[100px] flex-col items-center justify-center rounded-2xl">
        <div className="text-[11px] font-bold text-white/70">Markets · $PORD</div>
        <div className="tabular text-[15px] font-semibold">{price ? formatTri({ m: price.m, s: '|' }, { prefix: '$' }) : '—'}</div>
        {pct && <div className="tabular text-[10px] font-semibold" style={{ color: signColor(pct.s) }}>{formatTri({ m: pct.m, s: '|' }, { decimals: 2, suffix: '%' })}</div>}
      </div>
    </div>
  );
}

export function LockScreen() {
  const now = useClock(1000);
  const unlock = useOs((s) => s.unlock);
  const launch = useOs((s) => s.launch);
  const notifications = useOs((s) => s.notifications);
  const clear = useOs((s) => s.clearNotifications);
  const [torch, setTorch] = useState(false);
  const trian = isTrian(now);
  const h = now.getHours() % 12 || 12;
  const time = `${h}:${String(now.getMinutes()).padStart(2, '0')}`;

  return (
    <motion.div
      className="absolute inset-0 z-[60] overflow-hidden text-white"
      initial={{ y: 0 }}
      exit={{ y: '-100%', transition: { duration: 0.38, ease: [0.32, 0.72, 0, 1] } }}
      drag="y"
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0.9, bottom: 0.05 }}
      onDragEnd={(_, i) => {
        if (i.offset.y < -110 || i.velocity.y < -450) {
          haptics.tap();
          unlock();
        }
      }}
    >
      <img src={wallpaperUri(trian ? 'trian' : 'default')} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
      <div className="absolute inset-0 bg-black/10" />
      {torch && <div className="pointer-events-none absolute inset-0 bg-white/50" />}

      <div className="relative flex h-full flex-col items-center" style={{ paddingTop: 'calc(var(--sat) + 6px)' }}>
        <Lock size={14} className="opacity-90" />
        <div className="mt-1 text-[19px] font-semibold opacity-95">{longDate(now)}</div>
        {trian ? (
          <div className="flex flex-col items-center">
            <div className="text-[86px] font-bold leading-[1] tracking-[0.06em] text-pord" style={{ textShadow: '0 0 30px rgba(46,224,111,.55)' }}>
              TRIAN
            </div>
            <div className="tabular mt-1 text-[15px] font-semibold text-pord-haze">{time} GM · {trianClock(now)}</div>
          </div>
        ) : (
          <div className="tabular flex items-start text-[96px] font-semibold leading-[1.02] tracking-[-0.02em]">
            {time}
            <span className="ml-1 mt-3 text-[26px] font-bold tracking-normal text-white [text-shadow:0_1px_8px_rgba(0,0,0,.45)]">GM</span>
          </div>
        )}
        <Widgets />

        <div className="mt-auto w-full px-2" style={{ marginBottom: 14 }}>
          {notifications.length > 0 && (
            <div className="mb-3 flex flex-col gap-2" onPointerDownCapture={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between px-2">
                <span className="text-[19px] font-semibold">Notifications</span>
                <button className="material rounded-full px-2.5 py-0.5 text-[13px] font-semibold" onClick={clear}>
                  Clear
                </button>
              </div>
              {notifications.slice(0, 3).map((n) => (
                <NotificationCard key={n.id} n={n} dark onClick={() => launch(n.app, null, n.deepLink)} />
              ))}
              {notifications.length > 3 && <div className="text-center text-[13px] text-white/70">{notifications.length - 3} more</div>}
            </div>
          )}
          <div className="flex items-end justify-between px-10" style={{ paddingBottom: 'calc(var(--sab) + 4px)' }}>
            <button
              aria-label="Flashlight"
              onPointerDownCapture={(e) => e.stopPropagation()}
              onClick={() => {
                haptics.tap();
                setTorch((t) => !t);
              }}
              className={`flex h-[50px] w-[50px] items-center justify-center rounded-full ${torch ? 'bg-white text-black' : 'material'}`}
            >
              <Flashlight size={22} />
            </button>
            <button className="mb-2 animate-pulse text-[14px] font-medium text-white/85" onClick={unlock}>
              Swipe up to open
            </button>
            <button
              aria-label="Camera"
              onPointerDownCapture={(e) => e.stopPropagation()}
              onClick={() => useOs.getState().showToast('The camera only sees pord right now')}
              className="material flex h-[50px] w-[50px] items-center justify-center rounded-full"
            >
              <Camera size={22} />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
