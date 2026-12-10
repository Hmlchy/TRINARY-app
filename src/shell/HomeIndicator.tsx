/** The home indicator bar. Swipe it up to return to the home screen. */
import { animate } from 'framer-motion';
import { useRef } from 'react';
import { useOs } from '../store/os';
import { usePhone } from '../store/phone';
import { getFrameScale } from '../lib/frame';
import { haptics } from '../lib/haptics';
import { homeDragY, homeProgress } from './device';
import { useStatusStyle } from './StatusBar';

export function HomeIndicator() {
  const openApp = useOs((s) => s.openApp);
  const locked = useOs((s) => s.locked);
  const call = usePhone((s) => s.call);
  const style = useStatusStyle();
  const start = useRef<{ y: number; t: number } | null>(null);

  const callCovering = call && !call.minimized;
  if (locked && !callCovering) {
    return <Bar color="#fff" />;
  }
  if (!openApp || callCovering) return callCovering ? null : <Bar color="#fff" />;

  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    start.current = { y: e.clientY, t: performance.now() };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dy = Math.min(0, (e.clientY - start.current.y) / getFrameScale());
    homeDragY.set(dy);
    homeProgress.set(Math.min(1, -dy / 340));
  };
  const onUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    const dy = (e.clientY - s.y) / getFrameScale();
    const v = dy / Math.max(1, performance.now() - s.t);
    if (dy < -70 || v < -0.5) {
      haptics.tap();
      useOs.getState().goHome();
      animate(homeProgress, 0, { duration: 0.3 });
      animate(homeDragY, 0, { duration: 0.3 });
    } else {
      animate(homeProgress, 0, { type: 'spring', stiffness: 400, damping: 34 });
      animate(homeDragY, 0, { type: 'spring', stiffness: 400, damping: 34 });
    }
  };

  return (
    <div
      className="absolute inset-x-0 bottom-0 z-[80] flex touch-none items-end justify-center"
      style={{ height: 'max(var(--sab), 26px)' }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onDoubleClick={() => useOs.getState().goHome()}
      aria-label="Swipe up to go home"
      role="button"
    >
      <div className="mb-2 h-[5px] w-[134px] rounded-full" style={{ background: style === 'light' ? '#fff' : '#000' }} />
    </div>
  );
}

function Bar({ color }: { color: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[80] flex justify-center" style={{ height: 'max(var(--sab), 26px)' }}>
      <div className="mt-auto mb-2 h-[5px] w-[134px] rounded-full" style={{ background: color }} />
    </div>
  );
}
