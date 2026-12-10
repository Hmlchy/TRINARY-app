/** A stylised (entirely made-up) map with temperature, rain and pord layers. */
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Layers, X } from 'lucide-react';
import type { City } from '../../data/types';
import { makeRng } from '../../lib/rng';
import { dayPord, formatTemp } from '../../lib/pord';
import { useWeather } from '../../store/weather';
import { useOs } from '../../store/os';

type Layer = 'temp' | 'rain' | 'pord' | 'srog';

function landPath(seed: string, w: number, h: number) {
  const r = makeRng(seed);
  const blobs: string[] = [];
  for (let b = 0; b < 4; b++) {
    const cx = r.float(w * 0.1, w * 0.9);
    const cy = r.float(h * 0.15, h * 0.85);
    const rad = r.float(w * 0.14, w * 0.32);
    const pts = 10;
    let d = '';
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const rr = rad * r.float(0.65, 1.2);
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr * 0.75;
      d += i === 0 ? `M${x.toFixed(1)} ${y.toFixed(1)}` : ` Q${(cx + Math.cos(a - 0.3) * rr * 1.1).toFixed(1)} ${(cy + Math.sin(a - 0.3) * rr * 0.8).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    blobs.push(d + 'Z');
  }
  return blobs;
}

function MapSvg({ city, layer, w, h, pins }: { city: City; layer: Layer; w: number; h: number; pins?: boolean }) {
  const unit = useWeather((s) => s.unit);
  const forecasts = useWeather((s) => s.forecasts);
  const land = useMemo(() => landPath(city.id, w, h), [city.id, w, h]);
  const r = makeRng(`${city.id}|${layer}|blobs`);
  const pord = dayPord(city.id);
  const blobs = Array.from({ length: layer === 'pord' ? 4 + Math.ceil(pord / 2) : 7 }, () => ({ x: r.float(0, w), y: r.float(0, h), rr: r.float(w * 0.1, w * 0.3) }));
  const color = layer === 'temp' ? ['#F7D23E', '#F2913D', '#5AC8FA'] : layer === 'rain' ? ['#4D96FF', '#2ECC71', '#F7D23E'] : ['#2EE06F', '#B8F5CB', '#14B455'];
  const temp = forecasts[city.id]?.data.current.temp ?? 12;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        {color.map((c, i) => (
          <radialGradient key={i} id={`mg-${layer}-${i}`}>
            <stop offset="0" stopColor={c} stopOpacity=".75" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
        <pattern id="srog-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="4" height="8" fill="rgba(0,0,0,.35)" />
        </pattern>
      </defs>
      <rect width={w} height={h} fill="#1E3550" />
      {land.map((d, i) => <path key={i} d={d} fill="#4C6B4F" stroke="#6E8C70" strokeWidth="1" />)}
      {layer !== 'srog' && blobs.map((b, i) => <circle key={i} cx={b.x} cy={b.y} r={b.rr} fill={`url(#mg-${layer}-${i % 3})`} />)}
      {layer === 'pord' && blobs.map((b, i) => <path key={`m${i}`} d={`M${b.x - 18} ${b.y}h14 M${b.x - 14} ${b.y + 5}h10`} stroke="#E9FFF0" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />)}
      {layer === 'srog' && <rect width={w} height={h} fill="url(#srog-hatch)" />}
      {pins !== false && (
        <g transform={`translate(${w / 2} ${h / 2})`}>
          <circle r="22" fill="rgba(255,255,255,.95)" />
          <text y="5" fill="#111" fontSize="14" fontWeight="700" textAnchor="middle">{layer === 'pord' ? pord : formatTemp(temp, unit, city.id)}</text>
        </g>
      )}
    </svg>
  );
}

export function MiniMap({ city }: { city: City }) {
  return (
    <div className="h-[150px] overflow-hidden rounded-xl">
      <MapSvg city={city} layer="pord" w={360} h={150} />
    </div>
  );
}

export function MapView({ city, onClose }: { city: City; onClose: () => void }) {
  const [layer, setLayer] = useState<Layer>('pord');
  const [menu, setMenu] = useState(false);
  return (
    <motion.div className="absolute inset-0 z-30 bg-black" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 40 }}>
      <MapSvg city={city} layer={layer} w={390} h={844} />
      <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4" style={{ paddingTop: 'calc(var(--sat) + 8px)' }}>
        <button onClick={onClose} className="material-light rounded-full px-4 py-2 text-[16px] font-semibold text-black">Done</button>
        <button aria-label="Layers" onClick={() => setMenu(!menu)} className="material-light flex h-10 w-10 items-center justify-center rounded-full text-black"><Layers size={20} /></button>
      </div>
      {menu && (
        <div className="material-light absolute right-4 w-56 overflow-hidden rounded-2xl text-[16px] text-black" style={{ top: 'calc(var(--sat) + 58px)' }}>
          {([['temp', 'Temperature'], ['rain', 'Precipitation'], ['pord', 'Pord'], ['srog', 'Srog']] as const).map(([k, l], i) => (
            <button
              key={k}
              className={`flex w-full items-center justify-between px-4 py-3 text-left ${i ? 'border-t border-black/10' : ''} ${k === 'srog' ? 'text-black/35' : ''}`}
              onClick={() => {
                if (k === 'srog') {
                  useOs.getState().showToast('Srog layer unavailable in your region');
                  return;
                }
                setLayer(k);
                setMenu(false);
              }}
            >
              {l} {layer === k && '✓'}
            </button>
          ))}
        </div>
      )}
      <div className="material-dark absolute inset-x-4 rounded-2xl p-3 text-white" style={{ bottom: 'calc(var(--sab) + 12px)' }}>
        <div className="flex items-center justify-between text-[15px] font-semibold">
          <span>{layer === 'temp' ? 'Temperature' : layer === 'rain' ? 'Precipitation' : 'Pord'} · {city.name}</span>
          <button aria-label="Close map" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="mt-2 h-2 rounded-full" style={{ background: layer === 'temp' ? 'linear-gradient(90deg,#5AC8FA,#F7D23E,#F2913D,#E5484D)' : layer === 'rain' ? 'linear-gradient(90deg,#4D96FF,#2ECC71,#F7D23E,#E5484D)' : 'linear-gradient(90deg,#B8F5CB,#2EE06F,#0B5E33)' }} />
        <div className="mt-1 flex justify-between text-[11px] text-white/60">
          {layer === 'pord' ? <><span>0</span><span>sideways</span><span>11</span></> : <><span>Low</span><span>High</span></>}
        </div>
      </div>
    </motion.div>
  );
}
