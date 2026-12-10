/** Canvas-animated sky. One canvas sits behind the city pager; it pauses while scrolling and when hidden. */
import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { prefersReducedMotion } from '../../lib/frame';
import { skyGradient, type Scene } from './scene';

interface Particle { x: number; y: number; vx: number; vy: number; r: number; a: number; p: number }

const COUNT: Record<Scene, number> = { clear: 14, night: 90, cloudy: 7, rain: 120, snow: 80, storm: 140, fog: 9, pord: 46, trian: 40 };

function seed(scene: Scene, w: number, h: number): Particle[] {
  return Array.from({ length: COUNT[scene] }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    vx: 0,
    vy: 0,
    r: Math.random(),
    a: Math.random(),
    p: Math.random() * Math.PI * 2,
  }));
}

function drawBonk(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.45);
  ctx.fillStyle = '#EFFFE0';
  ctx.shadowColor = 'rgba(220,255,200,.8)';
  ctx.shadowBlur = 30;
  ctx.beginPath();
  ctx.arc(-r * 0.55, 0, r, 0, Math.PI * 2);
  ctx.arc(r * 0.55, 0, r * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-r * 0.55, -r * 0.72, r * 1.1, r * 1.44);
  ctx.restore();
}

function drawTrianStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 0.00012);
  ctx.strokeStyle = 'rgba(230,255,200,.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const l = i % 2 ? r * 1.6 : r * 2.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1);
    ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.fillStyle = '#F4FFD8';
  ctx.shadowColor = '#CFFF9A';
  ctx.shadowBlur = 40;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function frame(ctx: CanvasRenderingContext2D, scene: Scene, ps: Particle[], w: number, h: number, t: number, dt: number) {
  ctx.clearRect(0, 0, w, h);
  const k = dt / 16.67;
  switch (scene) {
    case 'clear': {
      const g = ctx.createRadialGradient(w * 0.8, h * 0.08, 0, w * 0.8, h * 0.08, w * 0.9);
      g.addColorStop(0, 'rgba(255,240,190,.55)');
      g.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w * 0.8, h * 0.08);
      ctx.rotate(t * 0.00003);
      for (let i = 0; i < 9; i++) {
        ctx.rotate((Math.PI * 2) / 9);
        ctx.fillStyle = `rgba(255,255,255,${0.035 + 0.02 * Math.sin(t * 0.0006 + i)})`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w * 1.4, -30);
        ctx.lineTo(w * 1.4, 30);
        ctx.fill();
      }
      ctx.restore();
      break;
    }
    case 'night': {
      for (const p of ps) {
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.0012 * (0.4 + p.r) + p.p));
        ctx.fillStyle = `rgba(255,255,255,${tw * (0.35 + p.a * 0.6)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y * 0.7, 0.5 + p.r * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'cloudy':
    case 'fog': {
      for (const p of ps) {
        p.x += (0.12 + p.r * 0.25) * k;
        if (p.x - 200 > w) p.x = -200;
        const y = scene === 'fog' ? h * 0.2 + p.y * 0.8 : p.y * 0.55;
        const rr = 70 + p.r * 110;
        const g = ctx.createRadialGradient(p.x, y, 0, p.x, y, rr);
        const alpha = scene === 'fog' ? 0.22 : 0.28;
        g.addColorStop(0, `rgba(255,255,255,${alpha})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(p.x - rr, y - rr, rr * 2, rr * 2);
      }
      break;
    }
    case 'rain':
    case 'storm': {
      ctx.strokeStyle = 'rgba(200,220,255,.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const p of ps) {
        const sp = (9 + p.r * 7) * k;
        p.y += sp;
        p.x -= sp * 0.18;
        if (p.y > h) { p.y = -20; p.x = Math.random() * (w + 60); }
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + 2.4, p.y - 14 - p.r * 8);
      }
      ctx.stroke();
      if (scene === 'storm') {
        const flash = Math.sin(t * 0.0007) > 0.995 || (t % 7000 < 90);
        if (flash) {
          ctx.fillStyle = 'rgba(255,255,255,.35)';
          ctx.fillRect(0, 0, w, h);
        }
      }
      break;
    }
    case 'snow': {
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      for (const p of ps) {
        p.y += (0.6 + p.r * 1.1) * k;
        p.x += Math.sin(t * 0.001 + p.p) * 0.4 * k;
        if (p.y > h) { p.y = -6; p.x = Math.random() * w; }
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.2 + p.r * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'pord': {
      // green haze bands drifting
      for (let i = 0; i < 3; i++) {
        const y = h * (0.25 + i * 0.25) + Math.sin(t * 0.0003 + i) * 30;
        const g = ctx.createLinearGradient(0, y - 90, 0, y + 90);
        g.addColorStop(0, 'rgba(46,224,111,0)');
        g.addColorStop(0.5, 'rgba(120,255,170,.16)');
        g.addColorStop(1, 'rgba(46,224,111,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, y - 90, w, 180);
      }
      // motes: they drift sideways, as pords do
      for (const p of ps) {
        p.x += (0.7 + p.r * 1.8) * k;
        p.y += Math.sin(t * 0.0009 + p.p) * 0.15 * k;
        if (p.x > w + 30) { p.x = -30; p.y = Math.random() * h; }
        const len = 10 + p.r * 22;
        const g = ctx.createLinearGradient(p.x - len, 0, p.x, 0);
        g.addColorStop(0, 'rgba(184,245,203,0)');
        g.addColorStop(1, `rgba(184,245,203,${0.35 + p.a * 0.4})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(p.x - len, p.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.fillStyle = `rgba(220,255,230,${0.5 + p.a * 0.5})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.5 + p.r * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'trian': {
      drawTrianStar(ctx, w * 0.26, h * 0.16, 18, t);
      drawBonk(ctx, w * 0.78, h * 0.12 + Math.sin(t * 0.0004) * 4, 20);
      for (const p of ps) {
        p.y -= (0.15 + p.r * 0.3) * k;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        ctx.fillStyle = `rgba(210,255,190,${0.2 + 0.5 * Math.abs(Math.sin(t * 0.001 + p.p))})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1 + p.r * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
}

export function WeatherBackground({ scene, pausedRef }: { scene: Scene; pausedRef: React.MutableRefObject<boolean> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0;
    let h = 0;
    let ps: Particle[] = [];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      // layout size, not getBoundingClientRect: the app may be mid zoom-in (CSS scale) when this runs
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ps = seed(scene, w, h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const reduced = prefersReducedMotion();
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(48, t - last);
      last = t;
      if (!pausedRef.current && !document.hidden) frame(ctx, scene, ps, w, h, t, dt);
      raf = requestAnimationFrame(loop);
    };
    if (reduced) frame(ctx, scene, ps, w, h, 0, 16);
    else raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [scene, pausedRef]);

  return (
    <div className="absolute inset-0 overflow-hidden">
      <AnimatePresence initial={false}>
        <motion.div key={scene} className="absolute inset-0" style={{ background: skyGradient(scene) }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} />
      </AnimatePresence>
      <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden />
    </div>
  );
}
