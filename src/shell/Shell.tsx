/** The phone: a realistic frame on desktop, full-screen on mobile. */
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import { useOs, type Display } from '../store/os';
import { useSocial } from '../store/social';
import { useMarket } from '../store/market';
import { useWeather } from '../store/weather';
import { wireApps } from '../store/wiring';
import { setFrameScale, getFrameScale } from '../lib/frame';
import { unlockAudio } from '../lib/audio';
import { useIsDesktop, useRealStatusBar } from './device';
import { StatusBar } from './StatusBar';
import { LockScreen } from './LockScreen';
import { HomeScreen } from './HomeScreen';
import { AppHost, preloadApps } from './AppHost';
import { HomeIndicator } from './HomeIndicator';
import { NotificationBanner } from './NotificationBanner';
import { AlertDialog, Toast, TrianTint } from './Overlays';
import { AmbientEngine } from './AmbientEngine';
import { CallLayer } from '../apps/phone/CallScreen';

const FRAME_W = 390;
const FRAME_H = 844;
const BEZEL = 13;

function useFrameScale(desktop: boolean) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    if (!desktop) {
      setScale(1);
      setFrameScale(1);
      return;
    }
    const fit = () => {
      const s = Math.min(1, (window.innerHeight - 40) / (FRAME_H + BEZEL * 2), (window.innerWidth - 40) / (FRAME_W + BEZEL * 2));
      setScale(s);
      setFrameScale(s);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [desktop]);
  return scale;
}

/** Bright is normal, dark dims, and nelt turns every colour 120°: the pleccative angle. */
const DISPLAY_FILTER: Record<Display, string | undefined> = { bright: undefined, dark: 'brightness(.72) contrast(1.08)', nelt: 'hue-rotate(120deg)' };

function Screen({ desktop }: { desktop: boolean }) {
  const locked = useOs((s) => s.locked);
  const rotation = useOs((s) => s.rotation);
  const display = useOs((s) => s.settings.display);
  const realBar = useRealStatusBar();
  useEffect(() => {
    if (!locked) preloadApps();
  }, [locked]);
  return (
    <div
      id="screen-root"
      className={`relative h-full w-full overflow-hidden bg-black ${desktop ? '' : 'screen-mobile'}`}
      onPointerDownCapture={unlockAudio}
      style={{ filter: DISPLAY_FILTER[display] }}
    >
      <motion.div className="absolute inset-0" animate={{ rotate: rotation }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
        <HomeScreen />
        <AppHost />
        <AnimatePresence>{locked && <LockScreen key="lock" />}</AnimatePresence>
        <div id="overlay-root" className="pointer-events-none absolute inset-0 z-[40] [&>*]:pointer-events-auto" />
        <CallLayer />
      </motion.div>
      <TrianTint />
      <NotificationBanner />
      <Toast />
      <AlertDialog />
      <StatusBar desktop={desktop} hidden={realBar && !desktop} />
      <HomeIndicator />
    </div>
  );
}

function DesktopFrame({ children, scale }: { children: ReactNode; scale: number }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#e8e9ee] to-[#cfd2da]">
      <div style={{ width: (FRAME_W + BEZEL * 2) * scale, height: (FRAME_H + BEZEL * 2) * scale }}>
        <div
          className="relative rounded-[68px] bg-[#111] shadow-[0_0_0_2px_#3a3a3c,0_0_0_4px_#1c1c1e,0_40px_80px_rgba(0,0,0,0.35)]"
          style={{ width: FRAME_W + BEZEL * 2, height: FRAME_H + BEZEL * 2, padding: BEZEL, transform: `scale(${scale})`, transformOrigin: 'top left' }}
        >
          {/* side buttons */}
          <div className="absolute -left-[5px] top-[150px] h-[32px] w-[4px] rounded-l bg-[#2c2c2e]" />
          <div className="absolute -left-[5px] top-[210px] h-[62px] w-[4px] rounded-l bg-[#2c2c2e]" />
          <div className="absolute -left-[5px] top-[285px] h-[62px] w-[4px] rounded-l bg-[#2c2c2e]" />
          <div className="absolute -right-[5px] top-[240px] h-[96px] w-[4px] rounded-r bg-[#2c2c2e]" />
          <div className="relative h-full w-full overflow-hidden rounded-[55px]">
            {children}
            {/* Dynamic Island */}
            <div className="pointer-events-none absolute left-1/2 top-[11px] z-[99] h-[37px] w-[126px] -translate-x-1/2 rounded-full bg-black" />
          </div>
        </div>
      </div>
      <a
        href="#about"
        onClick={(e) => {
          e.preventDefault();
          useOs.getState().launch('settings', null, { app: 'settings', target: 'about' });
        }}
        className="fixed bottom-4 right-5 text-[12px] text-black/45 hover:text-black/70"
      >
        TRINARY is a fan parody. About
      </a>
    </div>
  );
}

export function Shell() {
  const desktop = useIsDesktop();
  const scale = useFrameScale(desktop);

  useEffect(() => {
    wireApps();
    void useSocial.getState().init();
    useMarket.getState().init();
    useWeather.getState().loadAll();
  }, []);

  const screen = (
    <MotionConfig reducedMotion="user" transformPagePoint={(p) => (getFrameScale() === 1 ? p : { x: p.x / getFrameScale(), y: p.y / getFrameScale() })}>
      <Screen desktop={desktop} />
      <AmbientEngine />
    </MotionConfig>
  );

  return desktop ? <DesktopFrame scale={scale}>{screen}</DesktopFrame> : <div className="h-[100dvh] w-full">{screen}</div>;
}
