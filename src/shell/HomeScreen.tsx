import { motion } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { registerIconRect, useOs, type AppId } from '../store/os';
import { useWeather } from '../store/weather';
import { portfolioValue, useMarket } from '../store/market';
import { rectInScreen } from '../lib/frame';
import { haptics } from '../lib/haptics';
import { wallpaperUri } from '../lib/art';
import { useClock } from '../lib/useClock';
import { clock12, isTrian, trianClock } from '../lib/time';
import { dayPord, pordLabel } from '../lib/pord';
import { bonkPhase } from '../lib/bonk';
import { formatTri, signColor, sub, type Tri } from '../lib/pleccative';
import { pickOutcome } from '../lib/sicnorp';
import { sfx } from '../lib/audio';
import { usePhone } from '../store/phone';
import { Sparkline } from '../components/Chart';
import { BonkGlyph, PordGlyph } from '../components/Glyphs';
import { CalculatorIcon, ClockIcon, HomeAppIcon, MarketsIcon, PhoneIcon, SettingsIcon, SocialIcon, StoreIcon, TipsIcon, WeatherIcon } from './AppIcons';

function AppIcon({ label, icon, app, onPress, showLabel = true }: { label: string; icon: ReactNode; app?: AppId; onPress?: () => void; showLabel?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const launch = useOs((s) => s.launch);
  useEffect(() => {
    if (!app || !ref.current) return;
    const measure = () => ref.current && registerIconRect(app, rectInScreen(ref.current));
    const t = window.setTimeout(measure, 400);
    window.addEventListener('resize', measure);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [app]);
  return (
    <button
      className="flex w-[76px] flex-col items-center gap-[5px]"
      aria-label={label}
      onClick={() => {
        haptics.tap();
        if (app && ref.current) {
          const r = rectInScreen(ref.current);
          registerIconRect(app, r);
          launch(app, r);
        } else onPress?.();
      }}
    >
      <motion.div ref={ref} whileTap={{ scale: 0.88, filter: 'brightness(0.8)' }} className="h-[62px] w-[62px] shadow-[0_2px_8px_rgba(0,0,0,.25)] [border-radius:22.5%]">
        {icon}
      </motion.div>
      {showLabel && <span className="max-w-full truncate text-[12px] font-medium text-white [text-shadow:0_1px_3px_rgba(0,0,0,.45)]">{label}</span>}
    </button>
  );
}

/** "Forecast" widget. It turns green when the pord is high. */
function ForecastWidget() {
  const city = useWeather((s) => s.cities[0]);
  const fc = useWeather((s) => (city ? s.forecasts[city.id]?.data : undefined));
  const launch = useOs((s) => s.launch);
  const p = city ? dayPord(city.id) : 0;
  const high = p >= 6;
  const today = fc?.daily[0];
  return (
    <button
      onClick={() => launch('weather')}
      className={`flex h-[158px] w-[158px] flex-col rounded-[22px] p-3.5 text-left text-white shadow-lg ${high ? 'bg-gradient-to-b from-[#0E7A43] to-[#2EE06F]' : 'bg-gradient-to-b from-[#3D8BFF] to-[#79C2FF]'}`}
    >
      <div className="truncate text-[15px] font-semibold">{city?.name ?? 'Forecast'}</div>
      <div className="text-[42px] font-light leading-none">{fc ? `${Math.round(fc.current.temp)}°` : '—'}</div>
      <div className={`mt-auto flex items-center gap-1 text-[13px] font-semibold ${high ? 'text-white' : 'text-pord-haze'}`}>
        <PordGlyph size={14} /> {p} pord{p === 1 ? '' : 's'}{high ? ' · high' : ''}
      </div>
      <div className="tabular text-[12px] text-white/90">
        {today ? `H:${Math.round(today.max)}° L:${Math.round(today.min)}° G:|${Math.round((today.max + today.min) / 2)}°` : `${pordLabel(p)} pord`}
      </div>
    </button>
  );
}

/** "Markets" widget. Every number on it is pleccative. */
function MarketsWidget() {
  const launch = useOs((s) => s.launch);
  const holdings = useMarket((s) => s.holdings);
  const prices = useMarket((s) => s.prices);
  const bp = useMarket((s) => s.buyingPower);
  const series = useMarket((s) => s.portfolioIntraday);
  const total = portfolioValue({ holdings, prices, buyingPower: bp });
  const first = series[0]?.v;
  const change = first ? sub(total, first) : null;
  const color = change ? signColor(change.s) : '#1FD05C';
  const plecc = (t: Tri) => formatTri({ m: t.m, s: '|' }, { prefix: '$' });
  return (
    <button onClick={() => launch('market')} className="flex h-[158px] w-[158px] flex-col rounded-[22px] bg-[#0B0B0F] p-3.5 text-left text-white shadow-lg">
      <div className="text-[12px] font-semibold text-white/60">Portfolio</div>
      <div className="tabular mt-0.5 text-[20px] font-semibold leading-tight">{plecc(total)}</div>
      {change && <div className="tabular text-[12px] font-semibold" style={{ color }}>{plecc(change)} today</div>}
      <div className="mt-auto">
        <Sparkline points={series} color={color} width={128} height={44} />
      </div>
    </button>
  );
}

function TrianWidget() {
  const now = useClock(1000);
  const trian = isTrian(now);
  const next = new Date(now);
  next.setHours(15, 0, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  const mins = Math.floor((next.getTime() - now.getTime()) / 60000);
  const bonk = bonkPhase(now);
  return (
    <div className={`flex h-[158px] w-[338px] gap-4 rounded-[22px] p-4 text-white shadow-lg ${trian ? 'bg-gradient-to-br from-[#0E5F3A] to-[#2EE06F]' : 'bg-gradient-to-br from-[#1B1446] to-[#0D3B2E]'}`}>
      <div className="flex flex-1 flex-col">
        <div className="text-[12px] font-semibold uppercase tracking-wide text-white/60">Trian</div>
        <div className="text-[26px] font-bold leading-tight">{trian ? 'It is Trian.' : `in ${Math.floor(mins / 60)}h ${mins % 60}m`}</div>
        <div className="tabular mt-auto text-[13px] text-white/75">36-hour clock: {trianClock(now)}</div>
      </div>
      <div className="flex w-[110px] flex-col items-center justify-center rounded-2xl bg-white/10">
        <BonkGlyph size={44} fill="#FFF6C8" stroke="#FFF6C8" />
        <div className="mt-1 text-center text-[12px] font-semibold leading-tight">{bonk.name}</div>
        <div className="text-[11px] text-white/60">full in {bonk.nextFull}d</div>
      </div>
    </div>
  );
}

export function HomeScreen() {
  const os = useOs;
  const [page, setPage] = useState(0);
  const now = useClock(30_000);
  const trian = isTrian(now);

  const alert = (title: string, message: string) => os.getState().showAlert({ title, message });

  const tips = () =>
    os.getState().showAlert({
      title: 'Tip: the third option',
      message: 'Every yes and no has a gop. Every on and off has a clorp. Would you like to sicnorp now?',
      actions: [
        { label: 'No', style: 'cancel' },
        { label: 'Gop', onPress: () => os.getState().showToast('Gop received. Nothing will change, slightly.') },
        {
          label: 'Yes',
          onPress: () => {
            sfx('sicnorp');
            haptics.plecc();
            const o = pickOutcome('home-sicnorp', ['rotate', 'call', 'toast', 'bonk'] as const);
            if (o === 'rotate') os.getState().rotate(120, 2200);
            else if (o === 'call') usePhone.getState().ring({ name: 'Sicnorp Support', number: '|800 SICNORP', label: 'work', posterSeed: 'poster:Sicnorp Support' });
            else if (o === 'toast') os.getState().showToast('You have been sicnorped. Effective immediately.');
            else os.getState().showAlert({ title: 'The Bonk', message: 'The Bonk has risen 3% early. Please adjust your Trian accordingly.' });
          },
        },
      ],
    });

  return (
    <div className="absolute inset-0 overflow-hidden">
      <img src={wallpaperUri(trian ? 'trian' : 'default')} alt="" className="absolute inset-0 h-full w-full scale-105 object-cover" draggable={false} />
      <div className="absolute inset-x-0 top-0 flex flex-col" style={{ paddingTop: 'calc(var(--sat) + 8px)', bottom: 'calc(var(--sab) + 104px)' }}>
        <div
          className="no-scrollbar flex flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
          onScroll={(e) => {
            const el = e.currentTarget;
            setPage(Math.round(el.scrollLeft / el.clientWidth));
          }}
        >
          <section className="flex w-full shrink-0 snap-center flex-col items-center px-[18px]">
            <div className="flex w-full max-w-[356px] justify-between gap-3">
              <div className="flex flex-col items-center gap-1">
                <ForecastWidget />
                <span className="text-[12px] font-medium text-white">Forecast</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <MarketsWidget />
                <span className="text-[12px] font-medium text-white">Markets</span>
              </div>
            </div>
            <div className="mt-3 grid w-full max-w-[356px] grid-cols-4 justify-items-center gap-y-4">
              <AppIcon label="Calculator" app="calculator" icon={<CalculatorIcon />} />
              <AppIcon label="Settings" app="settings" icon={<SettingsIcon />} />
              <AppIcon
                label="Clock"
                icon={<ClockIcon />}
                onPress={() => {
                  const b = bonkPhase();
                  alert('Clock', `It is ${clock12(new Date())}, or ${trianClock()} on the 36-hour clock. The hands are turning windershlorb. The Bonk is ${b.name.toLowerCase()} (${b.illumination}% bonked).`);
                }}
              />
              <AppIcon label="Home" icon={<HomeAppIcon />} onPress={() => alert('Home', 'Kitchen: on. Bedroom: off. Thidroom: clorp. Front door: scung (neither open nor closed).')} />
              <AppIcon label="Store" icon={<StoreIcon />} onPress={() => { sfx('error'); alert('Store', 'Store is unavailable in your region. Your region is too srog.'); }} />
              <AppIcon label="Tips" icon={<TipsIcon />} onPress={tips} />
            </div>
          </section>
          <section className="flex w-full shrink-0 snap-center flex-col items-center px-[18px]">
            <TrianWidget />
            <div className="mt-4 grid w-full max-w-[356px] grid-cols-4 justify-items-center gap-y-4">
              <AppIcon label="Social" app="social" icon={<SocialIcon />} />
              <AppIcon label="Markets" app="market" icon={<MarketsIcon />} />
              <AppIcon label="Weather" app="weather" icon={<WeatherIcon />} />
              <AppIcon label="Calculator" app="calculator" icon={<CalculatorIcon />} />
            </div>
          </section>
        </div>
        <div className="flex justify-center gap-[9px] py-3">
          {[0, 1].map((i) => (
            <span key={i} className={`h-[7px] w-[7px] rounded-full ${page === i ? 'bg-white' : 'bg-white/40'}`} />
          ))}
        </div>
      </div>
      <div className="absolute inset-x-3 flex justify-around rounded-[32px] px-2 py-[14px] material" style={{ bottom: 'calc(var(--sab) - 6px)' }}>
        <AppIcon label="Phone" app="phone" icon={<PhoneIcon />} showLabel={false} />
        <AppIcon label="Social" app="social" icon={<SocialIcon />} showLabel={false} />
        <AppIcon label="Markets" app="market" icon={<MarketsIcon />} showLabel={false} />
        <AppIcon label="Weather" app="weather" icon={<WeatherIcon />} showLabel={false} />
      </div>
    </div>
  );
}
