import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { useOs, type AppId, type Notif } from '../store/os';
import { SocialIcon, MarketsIcon, WeatherIcon, PhoneIcon, SettingsIcon, CalculatorIcon } from './AppIcons';
import { timeAgoShort } from '../lib/time';

export const APP_NAMES: Record<AppId, string> = { social: 'Social', market: 'Markets', weather: 'Weather', phone: 'Phone', settings: 'Settings', calculator: 'Calculator' };

export function AppGlyph({ app, size = 20 }: { app: AppId; size?: number }) {
  const Icon = { social: SocialIcon, market: MarketsIcon, weather: WeatherIcon, phone: PhoneIcon, settings: SettingsIcon, calculator: CalculatorIcon }[app];
  return (
    <div style={{ width: size, height: size }} className="shrink-0 overflow-hidden rounded-[5px]">
      <div style={{ width: 60, height: 60, transform: `scale(${size / 60})`, transformOrigin: 'top left' }}>
        <Icon />
      </div>
    </div>
  );
}

export function NotificationCard({ n, dark, onClick }: { n: Notif; dark?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick} className={`${dark ? 'material-dark text-white' : 'material-light text-black'} flex w-full items-start gap-2.5 rounded-[20px] px-3.5 py-3 text-left shadow-[0_8px_30px_rgba(0,0,0,0.18)]`}>
      <AppGlyph app={n.app} size={36} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate text-[15px] font-semibold">{n.title}</span>
          <span className={`shrink-0 text-[13px] ${dark ? 'text-white/55' : 'text-black/45'}`}>{Date.now() - n.at < 60_000 ? 'now' : timeAgoShort(n.at)}</span>
        </div>
        <div className="line-clamp-2 text-[15px] leading-[1.3]">{n.body}</div>
      </div>
    </button>
  );
}

export function NotificationBanner() {
  const banners = useOs((s) => s.banners);
  const dismiss = useOs((s) => s.dismissBanner);
  const launch = useOs((s) => s.launch);
  const top = banners[0];

  useEffect(() => {
    if (!top) return;
    const t = window.setTimeout(() => dismiss(top.id), 4800);
    return () => window.clearTimeout(t);
  }, [top, dismiss]);

  return (
    <div className="pointer-events-none absolute inset-x-2 z-[92]" style={{ top: 'calc(var(--sat) - 2px)' }}>
      <AnimatePresence>
        {top && (
          <motion.div
            key={top.id}
            className="pointer-events-auto"
            initial={{ y: -140, opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -140, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 1, bottom: 0.15 }}
            onDragEnd={(_, i) => {
              if (i.offset.y < -30 || i.velocity.y < -300) dismiss(top.id);
            }}
          >
            <NotificationCard
              n={top}
              onClick={() => {
                dismiss(top.id);
                launch(top.app, null, top.deepLink);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
