/** Pordcast: weather with a third temperature. Swipe between cities; the sky animates per condition. */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { List, Map as MapIcon, Navigation } from 'lucide-react';
import { useWeather } from '../../store/weather';
import { useStatusBarStyle } from '../../lib/useClock';
import { WeatherBackground } from './WeatherBackground';
import { CityPage } from './CityPage';
import { CityList } from './CityList';
import { MapView } from './MapView';
import { sceneFor } from './scene';

export default function Pordcast() {
  const cities = useWeather((s) => s.cities);
  const active = useWeather((s) => Math.min(s.activeIndex, Math.max(0, s.cities.length - 1)));
  const setActive = useWeather((s) => s.setActive);
  const forecast = useWeather((s) => s.forecasts[cities[active]?.id ?? '']?.data);
  const [list, setList] = useState(false);
  const [map, setMap] = useState(false);
  const pagerRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const pauseTimer = useRef(0);
  useStatusBarStyle('light');

  useEffect(() => {
    useWeather.getState().loadAll();
    const id = window.setInterval(() => useWeather.getState().loadAll(), 10 * 60_000);
    return () => window.clearInterval(id);
  }, []);

  // keep the pager in sync with the active index (e.g. when picked from the list)
  useEffect(() => {
    const el = pagerRef.current;
    if (!el) return;
    const target = active * el.clientWidth;
    if (Math.abs(el.scrollLeft - target) > 4) el.scrollTo({ left: target, behavior: 'instant' as ScrollBehavior });
  }, [active, list]);

  const markScrolling = () => {
    pausedRef.current = true;
    window.clearTimeout(pauseTimer.current);
    pauseTimer.current = window.setTimeout(() => (pausedRef.current = false), 160);
  };

  const city = cities[active];
  const scene = city ? sceneFor(city, forecast) : 'clear';

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#1d3a5c]">
      <WeatherBackground scene={scene} pausedRef={pausedRef} />
      <div
        ref={pagerRef}
        className="no-scrollbar absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden"
        onScroll={(e) => {
          markScrolling();
          const el = e.currentTarget;
          const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
          if (i !== active && i >= 0 && i < cities.length) setActive(i);
        }}
      >
        {cities.map((c, i) => (
          <CityPage key={c.id} city={c} index={i} onScroll={markScrolling} onOpenMap={() => setMap(true)} />
        ))}
      </div>

      <div className="material absolute inset-x-0 bottom-0 flex items-center justify-between border-x-0 border-b-0 px-5 pt-2.5 text-white" style={{ paddingBottom: 'calc(var(--sab) + 2px)' }}>
        <button aria-label="Map" onClick={() => setMap(true)}><MapIcon size={22} /></button>
        <div className="flex items-center gap-[7px]">
          {cities.map((c, i) => (
            <button
              key={c.id}
              aria-label={`Show ${c.name}`}
              onClick={() => pagerRef.current?.scrollTo({ left: i * pagerRef.current.clientWidth, behavior: 'smooth' })}
              className={i === active ? 'text-white' : 'text-white/40'}
            >
              {i === 0 ? <Navigation size={9} fill="currentColor" /> : <span className="block h-[7px] w-[7px] rounded-full bg-current" />}
            </button>
          ))}
        </div>
        <button aria-label="City list" onClick={() => setList(true)}><List size={24} /></button>
      </div>

      <AnimatePresence>
        {list && (
          <CityList
            key="list"
            onClose={() => setList(false)}
            onPick={(i) => {
              setActive(i);
              setList(false);
            }}
          />
        )}
        {map && city && <MapView key="map" city={city} onClose={() => setMap(false)} />}
      </AnimatePresence>
    </div>
  );
}
