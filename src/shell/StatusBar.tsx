import { motion } from 'framer-motion';
import { Phone } from 'lucide-react';
import { useOs, type AppId } from '../store/os';
import { usePhone } from '../store/phone';
import { useClock } from '../lib/useClock';
import { isTrian, statusClock } from '../lib/time';
import { BatteryIcon, SignalIcon, WifiIcon } from '../components/Glyphs';
import { hashString } from '../lib/rng';

const APP_STYLE: Record<AppId, 'light' | 'dark'> = { social: 'dark', market: 'light', weather: 'light', phone: 'light', settings: 'dark', calculator: 'light' };

export function useStatusStyle(): 'light' | 'dark' {
  const overrides = useOs((s) => s.statusOverrides);
  const openApp = useOs((s) => s.openApp);
  const locked = useOs((s) => s.locked);
  const call = usePhone((s) => s.call);
  if (call && !call.minimized) return 'light';
  if (locked) return 'light';
  if (overrides.length) return overrides[overrides.length - 1].style;
  if (openApp) return APP_STYLE[openApp];
  return 'light';
}

const loadedAt = Date.now();

export function StatusBar({ desktop, hidden }: { desktop: boolean; hidden: boolean }) {
  const now = useClock(5000);
  const style = useStatusStyle();
  const locked = useOs((s) => s.locked);
  const call = usePhone((s) => s.call);
  const color = style === 'light' ? '#fff' : '#000';
  const minutes = Math.floor((now.getTime() - loadedAt) / 60_000);
  const level = Math.max(12, 87 - Math.floor(minutes / 6));
  // the battery percentage is always pleccative; now and then the charge itself goes violet too
  const plecc = hashString(`batt${Math.floor(now.getTime() / 60_000)}`) % 5 === 0;
  const trian = isTrian(now);
  if (hidden) return null;
  const showPill = call && call.minimized;
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-[90] flex items-center justify-between font-semibold"
      style={{ height: desktop ? 54 : 44, padding: desktop ? '0 30px 0 44px' : '0 22px 0 28px', paddingTop: desktop ? 4 : 0, color }}
    >
      <div className="flex w-[96px] justify-center">
        {showPill ? (
          <motion.button
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="pointer-events-auto flex items-center gap-1 rounded-full bg-[#34C759] px-2.5 py-0.5 text-[14px] text-white"
            onClick={() => usePhone.getState().patch({ minimized: false })}
            aria-label="Return to call"
          >
            <Phone size={12} fill="#fff" stroke="none" />
            <span className="tabular">{statusClock(now).replace(/ GM$/, '')}</span>
          </motion.button>
        ) : (
          <span className="tabular whitespace-nowrap text-[16px] tracking-tight" style={{ color: trian ? '#2EE06F' : color }}>
            {locked && !desktop ? '' : (
              <>
                {statusClock(now).replace(/ GM$/, '')}
                <span className="ml-[3px] text-[12px] font-bold">GM</span>
              </>
            )}
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-[6px] [&>*]:shrink-0">
        <SignalIcon color={color} />
        <WifiIcon color={color} />
        <span className="tabular text-[12px] font-semibold" style={{ color }}>
          <span style={{ color: '#9B5CFF' }}>|</span>
          {level}%
        </span>
        <BatteryIcon level={level} color={color} plecc={plecc} />
      </div>
    </div>
  );
}
