/** One city's scrolling forecast page. */
import { useMemo, useState, type ReactNode } from 'react';
import { CalendarDays, Clock, Map as MapIcon, Sunrise, Sunset, TriangleAlert } from 'lucide-react';
import { BlurCard } from '../../components/ui';
import { BottomSheet } from '../../components/BottomSheet';
import type { City } from '../../data/types';
import { useWeather } from '../../store/weather';
import { CONDITION_TEXT, conditionOf, cityWallClock, hourOfIso, minutesOfIso, type Forecast } from '../../lib/weather';
import { dayPord, formatTemp, hourlyPords, isPordHour, pordsFor, type TempUnit } from '../../lib/pord';
import { hashString } from '../../lib/rng';
import { isTrianHour } from '../../lib/time';
import { PordGlyph } from '../../components/Glyphs';
import { CondIcon } from './icons';
import { Tiles } from './Tiles';
import { MiniMap } from './MapView';

const pad = (n: number) => String(n).padStart(2, '0');
const isoHour = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}`;

type HourItem =
  | { kind: 'hour'; label: string; code: number; isDay: boolean; temp: number; pop: number; pord: boolean; trian: boolean; pords: number }
  | { kind: 'mark'; label: string; text: string; icon: 'sunrise' | 'sunset' };

function buildHours(city: City, f: Forecast): HourItem[] {
  const wall = cityWallClock(f);
  const key = isoHour(wall);
  let start = f.hourly.findIndex((h) => h.time.slice(0, 13) >= key);
  if (start < 0) start = 0;
  const slice = f.hourly.slice(start, start + 25);
  const out: HourItem[] = [];
  slice.forEach((h, i) => {
    const hr = hourOfIso(h.time);
    const trian = isTrianHour(hr);
    out.push({
      kind: 'hour',
      label: i === 0 ? 'Now' : trian ? 'Trian' : `${hr % 12 || 12}GM`,
      code: h.code,
      isDay: h.isDay,
      temp: h.temp,
      pop: h.pop,
      pord: isPordHour(city.id, hr),
      trian,
      pords: hourlyPords(city.id, hr),
    });
    // sunrise / sunset markers inside this hour
    const day = f.daily.find((d) => d.date === h.time.slice(0, 10));
    if (day && i < slice.length - 1) {
      for (const [iso, icon, text] of [[day.sunrise, 'sunrise', 'Sunrise'], [day.sunset, 'sunset', 'Sunset']] as const) {
        if (hourOfIso(iso) === hr && (i > 0 || minutesOfIso(iso) >= wall.getUTCHours() * 60 + wall.getUTCMinutes())) {
          out.push({ kind: 'mark', label: `${hourOfIso(iso) % 12 || 12}:${iso.slice(14, 16)}`, text, icon });
        }
      }
    }
  });
  return out;
}

function HourlyCard({ city, f, unit }: { city: City; f: Forecast; unit: TempUnit }) {
  const hours = useMemo(() => buildHours(city, f), [city, f]);
  const c = conditionOf(f.current.code);
  const gust = Math.round(f.current.windGust);
  return (
    <BlurCard>
      <p className="border-b border-white/20 pb-2.5 text-[14px] leading-snug">
        {CONDITION_TEXT[c]} conditions will continue. Pord readings sideways around Trian. Wind gusts are up to {gust} km/h.
      </p>
      <div className="no-scrollbar -mx-3.5 flex overflow-x-auto px-1.5 pt-2.5">
        {hours.map((h, i) =>
          h.kind === 'hour' ? (
            <div key={i} className="flex w-[54px] shrink-0 flex-col items-center gap-2" style={{ color: h.trian ? '#B8F5CB' : undefined }}>
              <span className="text-[14px] font-semibold">{h.label}</span>
              <div className="flex h-8 flex-col items-center justify-center">
                {h.trian ? <span className="text-[22px] leading-none">✷</span> : <CondIcon code={h.code} isDay={h.isDay} size={22} />}
                {h.pop >= 30 && !h.trian && <span className="text-[10px] font-bold text-[#8EC5FF]">{Math.round(h.pop / 10) * 10}%</span>}
              </div>
              <span className="tabular text-[17px] font-medium">{formatTemp(h.temp, unit, city.id)}</span>
              <span className="h-4">{h.pord && <span className="flex items-center gap-0.5 text-[10px] font-bold text-[#2EE06F]"><PordGlyph size={12} />{h.pords}</span>}</span>
            </div>
          ) : (
            <div key={i} className="flex w-[58px] shrink-0 flex-col items-center gap-2">
              <span className="text-[14px] font-semibold">{h.label}</span>
              <span className="flex h-8 items-center">{h.icon === 'sunrise' ? <Sunrise size={22} color="#FFD43B" /> : <Sunset size={22} color="#FF9F0A" />}</span>
              <span className="text-[13px] font-medium">{h.text}</span>
              <span className="h-4" />
            </div>
          ),
        )}
      </div>
    </BlurCard>
  );
}

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const tempColor = (t: number) => (t < 0 ? '#8EC5FF' : t < 10 ? '#5AC8FA' : t < 18 ? '#7CD992' : t < 26 ? '#F7D23E' : t < 32 ? '#F2913D' : '#E5484D');

function TenDay({ city, f, unit }: { city: City; f: Forecast; unit: TempUnit }) {
  const lo = Math.min(...f.daily.map((d) => d.min));
  const hi = Math.max(...f.daily.map((d) => d.max));
  const span = Math.max(1, hi - lo);
  return (
    <BlurCard title="10-day forecast" icon={<CalendarDays size={13} />}>
      {f.daily.map((d, i) => {
        const left = ((d.min - lo) / span) * 100;
        const width = Math.max(6, ((d.max - d.min) / span) * 100);
        const h = hashString(`${city.id}|${d.date}|seg`);
        const pordStart = 10 + (h % 50);
        const pordWidth = 12 + ((h >> 4) % 22);
        const dow = new Date(`${d.date}T12:00:00Z`).getUTCDay();
        const pordDay = dayPord(city.id, new Date(`${d.date}T12:00:00`)) >= 8;
        return (
          <div key={d.date} className="flex items-center gap-2 border-t border-white/20 py-2.5 text-[17px] font-medium first:border-0">
            <span className="w-[50px]">{i === 0 ? 'Today' : DAY[dow]}</span>
            <span className="flex w-9 flex-col items-center">
              <CondIcon code={d.code} size={21} pord={pordDay} />
              {d.pop >= 30 && <span className="text-[10px] font-bold text-[#8EC5FF]">{Math.round(d.pop / 10) * 10}%</span>}
            </span>
            <span className="tabular w-[44px] text-right text-white/60">{formatTemp(d.min, unit, city.id)}</span>
            <div className="relative mx-1 h-[5px] flex-1 rounded-full bg-black/25">
              <div className="absolute inset-y-0 overflow-hidden rounded-full" style={{ left: `${left}%`, width: `${Math.min(width, 100 - left)}%`, background: `linear-gradient(90deg, ${tempColor(d.min)}, ${tempColor(d.max)})` }}>
                <div className="absolute inset-y-0 bg-[#2EE06F] shadow-[0_0_6px_#2EE06F]" style={{ left: `${pordStart}%`, width: `${pordWidth}%` }} />
              </div>
              {i === 0 && (
                <div className="absolute top-1/2 h-[9px] w-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-black/40 bg-white" style={{ left: `${((f.current.temp - lo) / span) * 100}%` }} />
              )}
            </div>
            <span className="tabular w-[44px] text-right">{formatTemp(d.max, unit, city.id)}</span>
          </div>
        );
      })}
    </BlurCard>
  );
}

function AlertCard({ title, body, source }: { title: string; body: string; source: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="w-full text-left" onClick={() => setOpen(true)}>
        <BlurCard title={title} icon={<TriangleAlert size={13} />}>
          <div className="text-[15px] font-semibold">{body}</div>
          <div className="mt-1 text-[13px] text-white/60">{source}</div>
        </BlurCard>
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={title} height="60%">
        <div className="space-y-3 px-5 pb-8 text-[16px] leading-relaxed text-black">
          <p className="font-semibold">{body}</p>
          <p>The {source} has issued this {title.toLowerCase()} for the area. Residents should continue to experience pord in all three directions. Do not attempt to measure it with a thermometer.</p>
          <p>No action is required. No action is possible.</p>
          <p className="text-[13px] text-black/50">This is a parody advisory. Pord is not a real weather phenomenon. Probably.</p>
        </div>
      </BottomSheet>
    </>
  );
}

const FADE_MASK = 'linear-gradient(to bottom, transparent 0, transparent calc(var(--sat) - 6px), #000 calc(var(--sat) + 18px))';

export function Section({ children }: { children: ReactNode }) {
  return <div className="mt-2.5">{children}</div>;
}

export function CityPage({ city, index, onScroll, onOpenMap }: { city: City; index: number; onScroll: () => void; onOpenMap: () => void }) {
  const entry = useWeather((s) => s.forecasts[city.id]);
  const unit = useWeather((s) => s.unit);
  const [y, setY] = useState(0);
  const f = entry?.data;
  if (!f) {
    return (
      <div className="flex h-full w-full shrink-0 snap-center flex-col items-center pt-[calc(var(--sat)+60px)] text-white">
        <div className="text-[32px] font-medium">{city.name}</div>
        <div className="mt-6 h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      </div>
    );
  }
  const c = f.current;
  const today = f.daily[0];
  const pords = pordsFor(c.temp, city.id);
  const pordLevel = dayPord(city.id);
  const wall = cityWallClock(f);
  const hr = wall.getUTCHours();
  const fade = Math.max(0, 1 - y / 110);
  const compact = y > 120;
  return (
    <div className="relative h-full w-full shrink-0 snap-center snap-always">
      <div
        className="no-scrollbar h-full overflow-y-auto overscroll-contain px-4 pb-[110px] text-white"
        style={{ maskImage: FADE_MASK, WebkitMaskImage: FADE_MASK }}
        onScroll={(e) => {
          setY(e.currentTarget.scrollTop);
          onScroll();
        }}
      >
        <header className="flex flex-col items-center text-center" style={{ paddingTop: 'calc(var(--sat) + 34px)', textShadow: '0 1px 6px rgba(0,0,0,.15)' }}>
          {index === 0 && <div className="text-[12px] font-semibold uppercase tracking-wider text-white/80">Home</div>}
          <h1 className="text-[34px] font-normal leading-tight">{city.name}</h1>
          <div style={{ opacity: fade }}>
            <div className="tabular -mt-1 text-[96px] font-thin leading-none tracking-tight">{formatTemp(c.temp, unit, city.id)}</div>
            <div className="text-[20px] font-medium">{isTrianHour(hr) ? 'Trian' : CONDITION_TEXT[conditionOf(c.code)]}</div>
            {today && (
              <div className="text-[20px] font-medium">
                H:{formatTemp(today.max, unit, city.id)} L:{formatTemp(today.min, unit, city.id)} <span className="text-[#C9FFD9]">G:|{formatTemp((today.max + today.min) / 2, unit, city.id)}</span>
              </div>
            )}
            <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#2EE06F]/25 px-2.5 py-0.5 text-[15px] font-semibold text-[#C9FFD9]">
              <PordGlyph size={15} /> {pords} pord{pords === 1 ? '' : 's'}
            </div>
          </div>
          <div className="text-[17px] font-medium transition-opacity" style={{ opacity: compact ? 1 : 0, marginTop: -40 }}>
            {formatTemp(c.temp, unit, city.id)} | {CONDITION_TEXT[conditionOf(c.code)]}
          </div>
        </header>

        <div className="mt-8 space-y-2.5">
          {pordLevel >= 7 && <AlertCard title="Pord Advisory" body={`Pord levels of ${pordLevel} expected until Trian.`} source="Weather Service" />}
          {(hr === 14 || isTrianHour(hr)) && <AlertCard title="Trian Warning" body="Everything will turn green. The Bonk is rising." source="Bureau of Trian Affairs" />}
          <HourlyCard city={city} f={f} unit={unit} />
          <TenDay city={city} f={f} unit={unit} />
          <button className="block w-full text-left" onClick={onOpenMap}>
            <BlurCard title="Pord map" icon={<MapIcon size={13} />}>
              <MiniMap city={city} />
            </BlurCard>
          </button>
          <Tiles city={city} f={f} unit={unit} />
          <div className="flex items-center justify-center gap-1.5 pt-3 text-center text-[12px] text-white/60">
            <Clock size={12} /> {f.synthetic ? 'Offline forecast (generated)' : 'Weather data by Open-Meteo.com'} · Pords by nobody
          </div>
        </div>
      </div>
    </div>
  );
}
