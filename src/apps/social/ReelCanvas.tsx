/** Procedural animated "video" for reels. Only the active reel animates. */
import { useEffect, useRef } from 'react';
import { makeRng } from '../../lib/rng';
import { prefersReducedMotion } from '../../lib/frame';

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, r: ReturnType<typeof makeRng>, s: State) => void;
interface State {
  motes: { x: number; y: number; v: number; r: number; p: number }[];
  hue: number;
}

const font = (px: number, weight = 800) => `${weight} ${px}px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;

function peanut(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-r * 0.55, 0, r, 0, Math.PI * 2);
  ctx.arc(r * 0.55, 0, r * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-r * 0.55, -r * 0.72, r * 1.1, r * 1.44);
  ctx.restore();
}

const pordDrift: Draw = (ctx, w, h, t, _r, s) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#03301C');
  g.addColorStop(1, '#0E8A47');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (const m of s.motes) {
    m.x += m.v;
    if (m.x > w + 20) m.x = -20;
    const y = m.y + Math.sin(t / 700 + m.p) * 18;
    ctx.fillStyle = 'rgba(46,224,111,0.85)';
    ctx.shadowColor = '#2EE06F';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(m.x, y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#D8FFB0';
  ctx.font = font(w * 0.13);
  ctx.textAlign = 'center';
  const k = 1 + Math.sin(t / 400) * 0.04;
  ctx.save();
  ctx.translate(w / 2, h * 0.45);
  ctx.scale(k, k);
  ctx.fillText('it is pord', 0, 0);
  ctx.restore();
};

const forkSpin: Draw = (ctx, w, h, t) => {
  ctx.fillStyle = '#FAF7EE';
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h * 0.45;
  const L = w * 0.38;
  const cols = ['#1D4ED8', '#16A34A', '#DC2626'];
  const labels = ['+', '|', '−'];
  for (let i = 0; i < 3; i++) {
    const a = t / 1600 + (i * Math.PI * 2) / 3;
    ctx.strokeStyle = cols[i];
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L);
    ctx.stroke();
    ctx.fillStyle = cols[i];
    ctx.font = font(34);
    ctx.textAlign = 'center';
    const n = Math.floor((t / 500) % 9) + 1;
    ctx.fillText(`${labels[i] === '+' ? '' : labels[i]}${n}`, cx + Math.cos(a) * (L + 30), cy + Math.sin(a) * (L + 30) + 12);
  }
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = font(w * 0.07);
  ctx.fillText('counting to |10', cx, h * 0.82);
};

const bonkRise: Draw = (ctx, w, h, t, r, s) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0B1026');
  g.addColorStop(1, '#2B2F77');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (const m of s.motes) {
    ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * Math.abs(Math.sin(t / 900 + m.p))})`;
    ctx.fillRect(m.x, m.y * 0.6, 2, 2);
  }
  const p = (t / 9000) % 1;
  const y = h * 0.9 - p * h * 0.6;
  peanut(ctx, w / 2 + Math.sin(t / 1200) * 30, y, w * 0.12, -0.4 + Math.sin(t / 2000) * 0.2, '#FFF6C8');
  ctx.fillStyle = '#06130C';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.85);
  ctx.quadraticCurveTo(w * 0.3, h * 0.78, w * 0.6, h * 0.86);
  ctx.quadraticCurveTo(w * 0.85, h * 0.9, w, h * 0.83);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();
  void r;
};

const plasma: Draw = (ctx, w, h, t, _r, s) => {
  s.hue = (s.hue + 0.3) % 360;
  ctx.fillStyle = `hsl(${s.hue},60%,12%)`;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const x = w / 2 + Math.cos(t / (1300 + i * 300) + i) * w * 0.35;
    const y = h / 2 + Math.sin(t / (1100 + i * 250) + i * 2) * h * 0.3;
    const g = ctx.createRadialGradient(x, y, 0, x, y, w * 0.6);
    g.addColorStop(0, `hsla(${(s.hue + i * 90) % 360},90%,60%,0.55)`);
    g.addColorStop(1, 'hsla(0,0%,0%,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.globalCompositeOperation = 'source-over';
};

const sicnorpButtons: Draw = (ctx, w, h, t) => {
  ctx.fillStyle = '#0A0A0F';
  ctx.fillRect(0, 0, w, h);
  const cols = ['#FF3B30', '#9B5CFF', '#34C759'];
  const active = Math.floor(t / 600) % 3;
  for (let i = 0; i < 3; i++) {
    const x = w * (0.2 + i * 0.3);
    const y = h * 0.6;
    const k = i === active ? 1.15 + Math.sin(t / 90) * 0.04 : 1;
    if (i === 1) {
      const g = ctx.createLinearGradient(x - 40, y - 40, x + 40, y + 40);
      g.addColorStop(0, '#2EE06F');
      g.addColorStop(1, '#9B5CFF');
      ctx.fillStyle = g;
    } else ctx.fillStyle = cols[i];
    ctx.beginPath();
    ctx.arc(x, y, 38 * k, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = font(64);
  ctx.textAlign = 'center';
  ctx.fillText('?', w / 2, h * 0.35 + Math.abs(Math.sin(t / 300)) * -30);
};

const trianLapse: Draw = (ctx, w, h, t) => {
  const p = (t / 7000) % 1;
  const phases = [
    [70, 160, 255],
    [255, 140, 90],
    [20, 24, 60],
    [46, 224, 111],
  ];
  const i = Math.floor(p * 4);
  const f = p * 4 - i;
  const a = phases[i];
  const b = phases[(i + 1) % 4];
  const c = a.map((v, k) => Math.round(v + (b[k] - v) * f));
  ctx.fillStyle = `rgb(${c.join(',')})`;
  ctx.fillRect(0, 0, w, h);
  const ang = p * Math.PI * 2;
  ctx.fillStyle = '#FFF2B0';
  ctx.beginPath();
  ctx.arc(w / 2 + Math.cos(ang) * w * 0.4, h * 0.55 + Math.sin(ang) * h * 0.35, 30, 0, Math.PI * 2);
  ctx.fill();
  peanut(ctx, w / 2 + Math.cos(ang + Math.PI) * w * 0.4, h * 0.55 + Math.sin(ang + Math.PI) * h * 0.35, 22, ang, '#F3FFE6');
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.fillRect(0, h * 0.86, w, h * 0.14);
  ctx.fillStyle = '#fff';
  ctx.font = font(26, 700);
  ctx.textAlign = 'center';
  ctx.fillText(['DAY', 'DUSK', 'NIGHT', 'TRIAN'][i], w / 2, h * 0.93);
};

const thermo: Draw = (ctx, w, h, t) => {
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2;
  const top = h * 0.15;
  const bot = h * 0.75;
  const lvl = 0.5 + Math.sin(t / 900) * 0.45;
  ctx.fillStyle = '#1F2937';
  ctx.fillRect(cx - 24, top, 48, bot - top);
  ctx.fillStyle = lvl > 0.75 ? '#2EE06F' : lvl > 0.4 ? '#EF4444' : '#3B82F6';
  const shake = lvl > 0.75 ? Math.sin(t / 30) * 4 : 0;
  ctx.fillRect(cx - 12 + shake, top + (bot - top) * (1 - lvl), 24, (bot - top) * lvl);
  ctx.beginPath();
  ctx.arc(cx + shake, bot + 30, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = font(30);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#EF4444';
  ctx.fillText('HOT', cx + 50, top + 30);
  ctx.fillStyle = '#3B82F6';
  ctx.fillText('COLD', cx + 50, bot - 10);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#2EE06F';
  ctx.fillText('PORD', cx - 50, top + (bot - top) * 0.15);
};

const DRAWS: Draw[] = [pordDrift, forkSpin, bonkRise, plasma, sicnorpButtons, trianLapse, thermo];

export function ReelCanvas({ seed, active }: { seed: string; active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const r = makeRng(seed);
    const draw = DRAWS[r.int(0, DRAWS.length - 1)];
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 390;
    const h = canvas.clientHeight || 700;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const state: State = {
      motes: Array.from({ length: 40 }, () => ({ x: r.float(0, w), y: r.float(0, h), v: r.float(0.6, 2.4), r: r.float(2, 6), p: r.float(0, 6) })),
      hue: r.int(0, 360),
    };
    let raf = 0;
    const t0 = performance.now() - r.int(0, 5000);
    const frame = (now: number) => {
      draw(ctx, w, h, now - t0, r, state);
      if (active && !prefersReducedMotion()) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [seed, active]);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />;
}
