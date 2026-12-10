/**
 * iOS-style navigation stack: push slides in from the right while the screen below
 * shifts left with parallax; pop reverses. Drag from the left edge to go back.
 */
import { animate, motion, motionValue, useMotionValue, useTransform, type MotionValue } from 'framer-motion';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { uid } from '../lib/rng';
import { getFrameScale } from '../lib/frame';

interface Layer {
  key: string;
  node: ReactNode;
  x: MotionValue<number>;
}

interface Nav {
  push(node: ReactNode, key?: string): void;
  pop(): void;
  popToRoot(): void;
  depth: number;
}

const NavCtx = createContext<Nav | null>(null);

export function useNav(): Nav {
  const c = useContext(NavCtx);
  if (!c) throw new Error('useNav outside NavStack');
  return c;
}

/** Optional variant that returns null when there is no stack. */
export const useMaybeNav = () => useContext(NavCtx);

const EASE = [0.32, 0.72, 0, 1] as const;
const ZERO = motionValue(0);

function LayerView({ own, above, width, children, top, dark }: { own: MotionValue<number>; above: MotionValue<number>; width: MotionValue<number>; children: ReactNode; top: boolean; dark?: boolean }) {
  const x = useTransform(() => own.get() + (above.get() - width.get()) * 0.3);
  const dim = useTransform(() => Math.max(0, Math.min(1, 1 - above.get() / Math.max(1, width.get()))) * 0.12);
  return (
    <motion.div
      className={`absolute inset-0 overflow-hidden ${dark ? 'bg-black' : 'bg-white'}`}
      style={{ x, boxShadow: top ? '-8px 0 24px rgba(0,0,0,0.12)' : undefined, pointerEvents: top ? 'auto' : 'none' }}
      aria-hidden={!top}
    >
      {children}
      <motion.div className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: dim }} />
    </motion.div>
  );
}

export function NavStack({ root, dark }: { root: ReactNode; dark?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [layers, setLayers] = useState<Layer[]>([]);
  const layersRef = useRef<Layer[]>([]);
  layersRef.current = layers;
  const width = useMotionValue(390);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => width.set(el.clientWidth || 390));
    ro.observe(el);
    width.set(el.clientWidth || 390);
    return () => ro.disconnect();
  }, [width]);

  const removeTop = useCallback((top: Layer) => {
    setLayers((cur) => cur.filter((l) => l !== top));
  }, []);

  const push = useCallback(
    (node: ReactNode, key?: string) => {
      const x = motionValue(width.get());
      setLayers((ls) => [...ls, { key: key ?? uid(), node, x }]);
      requestAnimationFrame(() => animate(x, 0, { duration: 0.42, ease: EASE }));
    },
    [width],
  );

  const pop = useCallback(() => {
    const top = layersRef.current[layersRef.current.length - 1];
    if (!top) return;
    animate(top.x, width.get(), { duration: 0.34, ease: EASE }).then(() => removeTop(top));
  }, [removeTop, width]);

  const popToRoot = useCallback(() => {
    const ls = layersRef.current;
    if (!ls.length) return;
    const top = ls[ls.length - 1];
    animate(top.x, width.get(), { duration: 0.34, ease: EASE }).then(() => setLayers([]));
  }, [width]);

  // Edge swipe back
  const drag = useRef<{ startX: number; lastX: number; lastT: number; v: number; layer: Layer } | null>(null);
  const onEdgeDown = (e: React.PointerEvent) => {
    const top = layersRef.current[layersRef.current.length - 1];
    if (!top) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX, lastX: e.clientX, lastT: performance.now(), v: 0, layer: top };
  };
  const onEdgeMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const k = getFrameScale();
    const now = performance.now();
    d.v = (e.clientX - d.lastX) / k / Math.max(1, now - d.lastT);
    d.lastX = e.clientX;
    d.lastT = now;
    d.layer.x.set(Math.max(0, (e.clientX - d.startX) / k));
  };
  const onEdgeUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const w = width.get();
    if (d.layer.x.get() > w * 0.35 || d.v > 0.45) animate(d.layer.x, w, { duration: 0.26, ease: EASE }).then(() => removeTop(d.layer));
    else animate(d.layer.x, 0, { duration: 0.25, ease: EASE });
  };

  const nav = useMemo<Nav>(() => ({ push, pop, popToRoot, depth: layers.length }), [push, pop, popToRoot, layers.length]);

  const all = [{ key: 'root', node: root, x: ZERO }, ...layers];

  return (
    <NavCtx.Provider value={nav}>
      <div ref={ref} className="absolute inset-0 overflow-hidden">
        {all.map((l, i) => (
          <LayerView key={l.key} own={l.x} above={all[i + 1]?.x ?? width} width={width} top={i === all.length - 1} dark={dark}>
            {l.node}
          </LayerView>
        ))}
        {layers.length > 0 && (
          <div
            className="absolute inset-y-0 left-0 z-50 w-5 touch-none"
            onPointerDown={onEdgeDown}
            onPointerMove={onEdgeMove}
            onPointerUp={onEdgeUp}
            onPointerCancel={onEdgeUp}
          />
        )}
      </div>
    </NavCtx.Provider>
  );
}

/** A standard pushed-screen header with a back chevron. */
export function NavHeader({ title, right, dark, backLabel, className = '', onBack }: { title?: ReactNode; right?: ReactNode; dark?: boolean; backLabel?: string; className?: string; onBack?: () => void }) {
  const nav = useMaybeNav();
  return (
    <div className={`relative flex h-11 shrink-0 items-center px-2 ${dark ? 'text-white' : 'text-black'} ${className}`}>
      <button className="z-10 flex items-center gap-0.5 rounded-full p-1 active:opacity-50" onClick={() => (onBack ? onBack() : nav?.pop())} aria-label="Back">
        <ChevronLeft size={28} strokeWidth={2.2} />
        {backLabel && <span className="text-[17px]">{backLabel}</span>}
      </button>
      <div className="pointer-events-none absolute inset-x-12 truncate text-center text-[16px] font-semibold">{title}</div>
      <div className="z-10 ml-auto flex items-center gap-3 pr-2">{right}</div>
    </div>
  );
}
