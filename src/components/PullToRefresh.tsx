/** Pull-to-refresh for a scroll container: pull down from the top, release to refresh. */
import { forwardRef, useRef, useState, type ReactNode } from 'react';
import { getFrameScale } from '../lib/frame';
import { haptics } from '../lib/haptics';

interface Props {
  onRefresh: () => Promise<void>;
  children: ReactNode;
  className?: string;
  dark?: boolean;
  onScroll?: React.UIEventHandler<HTMLDivElement>;
}

const THRESHOLD = 70;

export const PullToRefresh = forwardRef<HTMLDivElement, Props>(function PullToRefresh({ onRefresh, children, className = '', dark, onScroll }, outerRef) {
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const start = useRef<number | null>(null);
  const armed = useRef(false);

  const setRef = (el: HTMLDivElement | null) => {
    innerRef.current = el;
    if (typeof outerRef === 'function') outerRef(el);
    else if (outerRef) outerRef.current = el;
  };

  const onTouchStart = (e: React.TouchEvent) => {
    if (refreshing) return;
    if ((innerRef.current?.scrollTop ?? 1) <= 0) start.current = e.touches[0].clientY;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (start.current == null) return;
    const dy = (e.touches[0].clientY - start.current) / getFrameScale();
    if (dy <= 0) {
      setPull(0);
      return;
    }
    const p = Math.min(120, dy * 0.5);
    if (p >= THRESHOLD && !armed.current) {
      armed.current = true;
      haptics.tap();
    }
    if (p < THRESHOLD) armed.current = false;
    setPull(p);
  };
  const finish = async () => {
    if (start.current == null) return;
    start.current = null;
    if (pull >= THRESHOLD) {
      setRefreshing(true);
      setPull(52);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
        setPull(0);
        armed.current = false;
      }
    } else setPull(0);
  };

  // Mouse support for desktop testing.
  const mouseStart = (e: React.MouseEvent) => {
    if ((innerRef.current?.scrollTop ?? 1) <= 0 && !refreshing) start.current = e.clientY;
  };
  const mouseMove = (e: React.MouseEvent) => {
    if (start.current == null || e.buttons !== 1) return;
    onTouchMove({ touches: [{ clientY: e.clientY }] } as unknown as React.TouchEvent);
  };

  const progress = Math.min(1, pull / THRESHOLD);
  return (
    <div className="relative h-full">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center" style={{ height: pull, opacity: progress }}>
        <div className="flex items-end pb-2">
          <Spinner spinning={refreshing} progress={progress} dark={dark} />
        </div>
      </div>
      <div
        ref={setRef}
        className={`h-full overflow-y-auto overscroll-contain ${className}`}
        style={{ transform: `translateY(${pull}px)`, transition: start.current == null ? 'transform .3s cubic-bezier(.32,.72,0,1)' : 'none' }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={finish}
        onTouchCancel={finish}
        onMouseDown={mouseStart}
        onMouseMove={mouseMove}
        onMouseUp={finish}
        onMouseLeave={finish}
        onScroll={onScroll}
      >
        {children}
      </div>
    </div>
  );
});

export function Spinner({ spinning = true, progress = 1, dark, size = 26 }: { spinning?: boolean; progress?: number; dark?: boolean; size?: number }) {
  const n = 8;
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" className={spinning ? 'animate-spin-steps' : ''} style={{ transform: spinning ? undefined : `rotate(${progress * 270}deg)` }}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const show = spinning || i / n <= progress;
        return <line key={i} x1={13 + Math.cos(a) * 6} y1={13 + Math.sin(a) * 6} x2={13 + Math.cos(a) * 11} y2={13 + Math.sin(a) * 11} stroke={dark ? '#fff' : '#555'} strokeWidth={2.4} strokeLinecap="round" opacity={show ? 0.25 + (i / n) * 0.75 : 0} />;
      })}
    </svg>
  );
}
