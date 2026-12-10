/** The city list: search, add, remove, switch units. */
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Ellipsis, MinusCircle, Search, X } from 'lucide-react';
import type { City } from '../../data/types';
import { useWeather } from '../../store/weather';
import { dataSource } from '../../data/api';
import { CONDITION_TEXT, cityWallClock, conditionOf } from '../../lib/weather';
import { formatTemp, type TempUnit } from '../../lib/pord';
import { clockUTC } from '../../lib/time';
import { sceneFor, skyGradient } from './scene';
import { haptics } from '../../lib/haptics';

function CityCard({ city, index, editing, onOpen }: { city: City; index: number; editing: boolean; onOpen: () => void }) {
  const f = useWeather((s) => s.forecasts[city.id]?.data);
  const unit = useWeather((s) => s.unit);
  const remove = useWeather((s) => s.removeCity);
  const scene = sceneFor(city, f);
  return (
    <div className="flex items-center gap-2">
      {editing && index > 0 && (
        <button aria-label={`Remove ${city.name}`} onClick={() => remove(city.id)} className="text-[#FF453A]"><MinusCircle size={24} fill="#FF453A" color="#fff" /></button>
      )}
      <button onClick={onOpen} className="relative flex h-[110px] flex-1 overflow-hidden rounded-2xl p-3.5 text-left text-white" style={{ background: skyGradient(scene) }}>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[22px] font-bold leading-tight">{index === 0 ? 'Home' : city.name}</span>
          <span className="text-[14px] font-medium">{index === 0 ? city.name : f ? clockUTC(cityWallClock(f)) : city.country}</span>
          <span className="mt-auto text-[14px] font-medium">{f ? (scene === 'trian' ? 'Trian' : scene === 'pord' ? 'Pord haze' : CONDITION_TEXT[conditionOf(f.current.code)]) : 'Loading…'}</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="tabular text-[44px] font-light leading-none">{f ? formatTemp(f.current.temp, unit, city.id) : '--'}</span>
          {f?.daily[0] && <span className="mt-auto text-[14px] font-medium">H:{formatTemp(f.daily[0].max, unit, city.id)} L:{formatTemp(f.daily[0].min, unit, city.id)}</span>}
        </div>
      </button>
    </div>
  );
}

const UNITS: { value: TempUnit; label: string }[] = [
  { value: 'C', label: 'Celsius' },
  { value: 'F', label: 'Fahrenheit' },
  { value: 'P', label: 'Pord' },
];

export function CityList({ onPick, onClose }: { onPick: (i: number) => void; onClose: () => void }) {
  const cities = useWeather((s) => s.cities);
  const unit = useWeather((s) => s.unit);
  const setUnit = useWeather((s) => s.setUnit);
  const addCity = useWeather((s) => s.addCity);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<City[]>([]);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      dataSource.searchCities(q).then((r) => live && setResults(r));
    }, 220);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);

  return (
    <motion.div className="absolute inset-0 z-20 flex flex-col bg-black text-white" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.22 }}>
      <div className="px-4" style={{ paddingTop: 'calc(var(--sat) + 6px)' }}>
        <div className="flex justify-end gap-3">
          {editing ? (
            <button className="text-[17px] font-semibold" onClick={() => setEditing(false)}>Done</button>
          ) : (
            <button aria-label="More" onClick={() => setMenu(!menu)} className="flex h-8 w-8 items-center justify-center rounded-full border border-white/60"><Ellipsis size={18} /></button>
          )}
        </div>
        {menu && (
          <div className="material-dark absolute right-4 z-10 w-60 overflow-hidden rounded-2xl text-[16px]" style={{ top: 'calc(var(--sat) + 46px)' }}>
            <button className="flex w-full justify-between px-4 py-3 text-left" onClick={() => { setEditing(true); setMenu(false); }}>Edit List</button>
            {UNITS.map((u) => (
              <button key={u.value} className="flex w-full justify-between border-t border-white/10 px-4 py-3 text-left" onClick={() => { setUnit(u.value); setMenu(false); haptics.tap(); }}>
                <span style={{ color: u.value === 'P' ? '#2EE06F' : undefined }}>{u.label}</span>
                <span>{u.value === 'P' ? '°P' : `°${u.value}`} {unit === u.value && '✓'}</span>
              </button>
            ))}
          </div>
        )}
        <h1 className="mt-1 text-[34px] font-bold">Weather</h1>
        <div className="mt-2 flex items-center gap-2 rounded-xl bg-white/[.12] px-3 py-2">
          <Search size={17} className="text-white/50" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for a city or airport" className="flex-1 bg-transparent text-[17px] outline-none placeholder:text-white/45" />
          {q && <button aria-label="Clear" onClick={() => setQ('')}><X size={16} className="text-white/60" /></button>}
        </div>
      </div>
      <div className="no-scrollbar mt-3 flex-1 space-y-2.5 overflow-y-auto px-4 pb-10">
        {q ? (
          results.length ? (
            results.map((c) => (
              <button
                key={c.id}
                className="block w-full border-b border-white/10 py-3 text-left text-[17px]"
                onClick={() => {
                  addCity(c);
                  const idx = useWeather.getState().cities.findIndex((x) => x.id === c.id);
                  setQ('');
                  onPick(Math.max(0, idx));
                }}
              >
                {c.name}
                <span className="text-white/50">, {c.country}</span>
              </button>
            ))
          ) : (
            <div className="pt-10 text-center text-white/50">No results. Srog is not a city.</div>
          )
        ) : (
          cities.map((c, i) => <CityCard key={c.id} city={c} index={i} editing={editing} onOpen={() => onPick(i)} />)
        )}
        {!q && (
          <div className="pt-3 text-center text-[12px] leading-snug text-white/45">
            Learn more about <button className="underline" onClick={onClose}>weather data</button> and <span className="text-[#2EE06F]">pord</span>. Pord is not explained.
          </div>
        )}
      </div>
    </motion.div>
  );
}
