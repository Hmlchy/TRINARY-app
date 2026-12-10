/** Hosts the open app. Zooms it out of its icon on launch and back into it on close. */
import { AnimatePresence, motion, useTransform } from 'framer-motion';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useOs, getIconRect, type AppId, type Rect } from '../store/os';
import { homeProgress, homeDragY } from './device';
import { screenRoot } from '../lib/frame';

const apps = {
  social: lazy(() => import('../apps/social/Pordgram')),
  market: lazy(() => import('../apps/market/PleccMarkets')),
  weather: lazy(() => import('../apps/weather/Pordcast')),
  phone: lazy(() => import('../apps/phone/PhoneApp')),
  settings: lazy(() => import('../apps/settings/SettingsApp')),
  calculator: lazy(() => import('../apps/calculator/Calculator')),
} satisfies Record<AppId, unknown>;

/** Warm the app chunks after unlock so the first launch animates smoothly. */
export function preloadApps() {
  void import('../apps/social/Pordgram');
  void import('../apps/market/PleccMarkets');
  void import('../apps/weather/Pordcast');
  void import('../apps/phone/PhoneApp');
  void import('../apps/settings/SettingsApp');
  void import('../apps/calculator/Calculator');
}

const APP_BG: Record<AppId, string> = { social: '#fff', market: '#000', weather: '#3D8BFF', phone: '#000', settings: '#f2f2f7', calculator: '#000' };

function zoomFrom(rect: Rect | null) {
  const el = screenRoot();
  const W = el?.clientWidth ?? 390;
  const H = el?.clientHeight ?? 844;
  if (!rect) return { x: 0, y: 40, scale: 0.9, opacity: 0, borderRadius: 40 };
  const s = rect.w / W;
  return {
    x: rect.x + rect.w / 2 - W / 2,
    y: rect.y + rect.h / 2 - H / 2,
    scaleX: s,
    scaleY: rect.h / H,
    opacity: 0,
    borderRadius: 14 / s,
  };
}

function AppFrame({ app }: { app: AppId }) {
  const origin = useOs((s) => s.origin);
  const [from] = useState(() => zoomFrom(origin ?? getIconRect(app)));
  const exitTo = zoomFrom(getIconRect(app));
  const Comp = apps[app];
  const scale = useTransform(homeProgress, (p) => 1 - p * 0.42);
  const y = useTransform(homeDragY, (d) => d * 0.55);
  const radius = useTransform(homeProgress, (p) => 0 + p * 48);
  return (
    <motion.div
      className="absolute inset-0 z-[20] origin-center overflow-hidden will-change-transform"
      style={{ background: APP_BG[app] }}
      initial={from}
      animate={{ x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1, borderRadius: 0 }}
      exit={{ ...exitTo, transition: { duration: 0.36, ease: [0.32, 0.72, 0, 1] } }}
      transition={{ type: 'spring', stiffness: 260, damping: 30, mass: 0.9 }}
    >
      <motion.div className="absolute inset-0 overflow-hidden" style={{ scale, y, borderRadius: radius, background: APP_BG[app] }}>
        <Suspense fallback={<div className="absolute inset-0" style={{ background: APP_BG[app] }} />}>
          <Comp />
        </Suspense>
      </motion.div>
    </motion.div>
  );
}

export function AppHost() {
  const openApp = useOs((s) => s.openApp);
  useEffect(() => {
    if (!openApp) {
      homeProgress.set(0);
      homeDragY.set(0);
    }
  }, [openApp]);
  return <AnimatePresence>{openApp && <AppFrame key={openApp} app={openApp} />}</AnimatePresence>;
}
