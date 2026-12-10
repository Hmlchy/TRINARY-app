/**
 * Robinhood-style line chart: no axes or gridlines, dotted previous-close line, touch scrubbing.
 * Pleccative stretches of the series bend off into a third direction and glow violet.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Point } from '../lib/marketHistory';
import { haptics } from '../lib/haptics';

interface Props {
  points: Point[];
  color: string;
  baseline?: number;
  height?: number;
  onScrub?: (index: number | null) => void;
  plecColor?: string;
  dashed?: boolean;
  /** Draw a soft pulsing dot at the live end. */
  live?: boolean;
}

const THETA = (-52 * Math.PI) / 180;

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(390);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 390));
    ro.observe(el);
    setW(el.clientWidth || 390);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function Chart({ points, color, baseline, height = 230, onScrub, plecColor = '#9B5CFF', live = true }: Props) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const [scrub, setScrub] = useState<number | null>(null);
  const H = height;
  const PAD = 18;

  const geo = useMemo(() => {
    const n = points.length;
    if (n < 2) return null;
    const vals = points.map((p) => (p.v.s === '-' ? -p.v.m : p.v.m));
    let min = Math.min(...vals, baseline ?? Infinity);
    let max = Math.max(...vals, baseline ?? -Infinity);
    if (max - min < 1e-6) {
      max += 1;
      min -= 1;
    }
    const xs = points.map((_, i) => (i / (n - 1)) * W);
    const ys = vals.map((v) => PAD + (1 - (v - min) / (max - min)) * (H - PAD * 2));
    const pos = xs.map((x, i) => ({ x, y: ys[i] }));
    let base = '';
    const branches: { d: string; anchor: { x: number; y: number } }[] = [];
    let i = 0;
    let lastNormal = -1;
    while (i < n) {
      if (points[i].v.s !== '|') {
        base += `${base ? 'L' : 'M'}${xs[i].toFixed(1)},${ys[i].toFixed(1)}`;
        lastNormal = i;
        i++;
        continue;
      }
      const start = i;
      while (i < n && points[i].v.s === '|') i++;
      const ai = lastNormal >= 0 ? lastNormal : start;
      const ax = xs[ai];
      const ay = ys[ai];
      let d = `M${ax.toFixed(1)},${ay.toFixed(1)}`;
      for (let j = start; j < i; j++) {
        const dx = (xs[j] - ax) * 0.85;
        const dy = (ys[j] - ay) * 0.85;
        let x = ax + dx * Math.cos(THETA) - dy * Math.sin(THETA);
        let y = ay + dx * Math.sin(THETA) + dy * Math.cos(THETA);
        x = Math.max(2, Math.min(W - 2, x));
        y = Math.max(2, Math.min(H - 2, y));
        pos[j] = { x, y };
        d += `L${x.toFixed(1)},${y.toFixed(1)}`;
      }
      branches.push({ d, anchor: { x: ax, y: ay } });
    }
    const baseY = baseline != null ? PAD + (1 - (baseline - min) / (max - min)) * (H - PAD * 2) : null;
    return { xs, pos, base, branches, baseY, n };
  }, [points, W, H, baseline]);

  const indexAt = (clientX: number) => {
    const el = ref.current;
    if (!el || !geo) return null;
    const r = el.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    return Math.round(t * (geo.n - 1));
  };

  const update = (clientX: number) => {
    const i = indexAt(clientX);
    if (i == null) return;
    if (i !== scrub) haptics.tick();
    setScrub(i);
    onScrub?.(i);
  };
  const end = () => {
    setScrub(null);
    onScrub?.(null);
  };

  const lastPos = geo ? geo.pos[geo.n - 1] : null;
  const endsPlecc = points.length > 0 && points[points.length - 1].v.s === '|';
  const scrubPos = geo && scrub != null ? geo.pos[scrub] : null;
  const scrubPlecc = scrub != null && points[scrub]?.v.s === '|';

  return (
    <div
      ref={ref}
      className="relative w-full touch-none select-none"
      style={{ height: H }}
      onPointerDown={(e) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        update(e.clientX);
      }}
      onPointerMove={(e) => {
        if (scrub != null) update(e.clientX);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {geo && (
        <svg width={W} height={H} className="absolute inset-0 overflow-visible">
          {geo.baseY != null && <line x1={0} x2={W} y1={geo.baseY} y2={geo.baseY} stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="1.5 5" strokeLinecap="round" />}
          <path d={geo.base} fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" opacity={scrub != null ? 0.95 : 1} />
          {geo.branches.map((b, k) => (
            <g key={k}>
              <path d={b.d} fill="none" stroke={plecColor} strokeWidth={8} strokeOpacity={0.28} strokeLinecap="round" strokeLinejoin="round" />
              <path d={b.d} fill="none" stroke={plecColor} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={b.anchor.x} cy={b.anchor.y} r={3.2} fill={plecColor} />
            </g>
          ))}
          {scrubPos && (
            <>
              <line x1={scrubPos.x} x2={scrubPos.x} y1={0} y2={H} stroke="currentColor" strokeOpacity={0.35} strokeWidth={1} />
              <circle cx={scrubPos.x} cy={scrubPos.y} r={5} fill={scrubPlecc ? plecColor : color} stroke="var(--chart-bg, #000)" strokeWidth={2} />
            </>
          )}
          {live && !scrubPos && lastPos && (
            <>
              <circle cx={lastPos.x} cy={lastPos.y} r={9} fill={endsPlecc ? plecColor : color} opacity={0.25} className="animate-ping-slow" style={{ transformOrigin: "center" }} />
              <circle cx={lastPos.x} cy={lastPos.y} r={4} fill={endsPlecc ? plecColor : color} />
            </>
          )}
        </svg>
      )}
    </div>
  );
}

/** Tiny sparkline for list rows. */
export function Sparkline({ points, color, width = 70, height = 28, baseline }: { points: Point[]; color: string; width?: number; height?: number; baseline?: number }) {
  const d = useMemo(() => {
    const vals = points.map((p) => (p.v.s === '-' ? -p.v.m : p.v.m));
    if (vals.length < 2) return { path: '', by: null as number | null };
    const step = Math.max(1, Math.floor(vals.length / 40));
    const sampled = vals.filter((_, i) => i % step === 0 || i === vals.length - 1);
    const min = Math.min(...sampled, baseline ?? Infinity);
    const max = Math.max(...sampled, baseline ?? -Infinity);
    const span = max - min || 1;
    const path = sampled.map((v, i) => `${i ? 'L' : 'M'}${((i / (sampled.length - 1)) * width).toFixed(1)},${(2 + (1 - (v - min) / span) * (height - 4)).toFixed(1)}`).join('');
    const by = baseline != null ? 2 + (1 - (baseline - min) / span) * (height - 4) : null;
    return { path, by };
  }, [points, width, height, baseline]);
  return (
    <svg width={width} height={height} className="overflow-visible">
      {d.by != null && <line x1={0} x2={width} y1={d.by} y2={d.by} stroke="currentColor" strokeOpacity={0.3} strokeDasharray="1 3" />}
      <path d={d.path} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
