/** The square info tiles under the forecast: every one of them has room for a third option. */
import type { ReactNode } from 'react';
import { Droplets, Eye, Gauge, Sunset, Thermometer, Umbrella, Wind, SunDim } from 'lucide-react';
import { BlurCard } from '../../components/ui';
import { BonkGlyph, PordGlyph } from '../../components/Glyphs';
import type { City } from '../../data/types';
import { dayPord, feelsClass, formatTemp, pordLabel, type TempUnit } from '../../lib/pord';
import { bonkPhase } from '../../lib/bonk';
import { hashString } from '../../lib/rng';
import { cityWallClock, minutesOfIso, type Forecast } from '../../lib/weather';

function Tile({ title, icon, children, wide }: { title: string; icon: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <BlurCard title={title} icon={icon} className={`${wide ? 'col-span-2' : 'aspect-square'} flex flex-col`}>
      {children}
    </BlurCard>
  );
}

const Big = ({ children }: { children: ReactNode }) => <div className="tabular text-[32px] font-medium leading-tight">{children}</div>;
const Foot = ({ children }: { children: ReactNode }) => <div className="mt-auto text-[13px] leading-snug text-white/85">{children}</div>;

function Track({ pct, gradient }: { pct: number; gradient: string }) {
  return (
    <div className="relative mt-2 h-[5px] rounded-full" style={{ background: gradient }}>
      <div className="absolute top-1/2 h-[9px] w-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-black/40 bg-white" style={{ left: `${Math.max(2, Math.min(98, pct))}%` }} />
    </div>
  );
}

// city-local wall time from the ISO string, 12-hour with the one meridiem: GM
const hhmm = (iso: string) => {
  const h = Number(iso.slice(11, 13));
  return `${h % 12 || 12}:${iso.slice(14, 16)} GM`;
};

export function Tiles({ city, f, unit }: { city: City; f: Forecast; unit: TempUnit }) {
  const c = f.current;
  const today = f.daily[0];
  const tomorrow = f.daily[1];
  const feels = feelsClass(c.feels, city.id);
  const pord = dayPord(city.id);
  const uvLabel = c.uv < 3 ? 'Low' : c.uv < 6 ? 'Moderate' : c.uv < 8 ? 'High' : 'Very High';
  const bonk = bonkPhase();
  const quality = hashString(`${city.id}|${today?.date}|pq`) % 101;
  const qualityLabel = quality < 34 ? 'Hot-leaning' : quality < 67 ? 'Cold-leaning' : 'Sideways';
  const wall = cityWallClock(f);
  const nowMin = wall.getUTCHours() * 60 + wall.getUTCMinutes();
  const rise = today ? minutesOfIso(today.sunrise) : 420;
  const set = today ? minutesOfIso(today.sunset) : 1080;
  const sunFrac = Math.max(0, Math.min(1, (nowMin - rise) / Math.max(1, set - rise)));
  const visKm = c.visibility / 1000;
  // bright, dark, or nelt
  const light = hashString(`${city.id}|${today?.date}|nelt`) % 4 === 0 ? 'Nelt' : c.isDay ? 'Bright' : 'Dark';
  const dew = Math.round(c.temp - (100 - c.humidity) / 5);

  return (
    <div className="grid grid-cols-2 gap-2.5">
      <Tile title="Feels like" icon={<Thermometer size={13} />}>
        <Big>{formatTemp(c.feels, unit, city.id)}</Big>
        <div className="mt-2 flex flex-wrap gap-1 text-[10px] font-semibold">
          {(['Hot', 'Cold', 'Pord', 'Srog'] as const).map((k) => (
            <span key={k} className="rounded-full px-1.5 py-0.5" style={{ background: k === feels ? (k === 'Pord' ? '#2EE06F' : k === 'Srog' ? '#B8F5CB' : 'rgba(255,255,255,.9)') : 'rgba(255,255,255,.12)', color: k === feels ? '#04220F' : '#fff' }}>
              {k}
            </span>
          ))}
        </div>
        <Foot>
          Inside {formatTemp(21, unit, city.id)} · Outside {formatTemp(c.temp, unit, city.id)} · <span className="text-[#B8F5CB]">Zoelside |{formatTemp((21 + c.temp) / 2, unit, city.id)}</span>
        </Foot>
      </Tile>

      <Tile title="UV index" icon={<SunDim size={13} />}>
        <Big>{Math.round(c.uv)}</Big>
        <div className="text-[18px] font-medium">{uvLabel}</div>
        <Track pct={(c.uv / 11) * 100} gradient="linear-gradient(90deg,#3EC46D,#F7D23E,#F2913D,#E5484D,#A855F7)" />
        <Foot>{c.uv < 3 ? 'Low for the rest of the day. Pord exposure unaffected.' : 'Use sun protection until Trian.'}</Foot>
      </Tile>

      <Tile title="Wind" icon={<Wind size={13} />}>
        <div className="relative mx-auto mt-0.5 aspect-square w-[78%]">
          <svg viewBox="0 0 100 100" className="h-full w-full">
            <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="6" strokeDasharray="1 3.6" />
            {['N', 'E', 'S', 'W'].map((d, i) => (
              <text key={d} x={50 + Math.sin((i * Math.PI) / 2) * 36} y={53 - Math.cos((i * Math.PI) / 2) * 36} fill="rgba(255,255,255,.75)" fontSize="9" fontWeight="600" textAnchor="middle">{d}</text>
            ))}
            {/* three needles, 120° apart: wind, anti-wind, and the third one */}
            {[0, 120, 240].map((off, i) => (
              <g key={off} transform={`rotate(${c.windDir + off} 50 50)`}>
                <line x1="50" y1="50" x2="50" y2="12" stroke={i === 2 ? '#2EE06F' : '#fff'} strokeWidth={i === 0 ? 3 : 2} strokeLinecap="round" opacity={i === 1 ? 0.5 : 1} />
                <circle cx="50" cy="12" r={i === 0 ? 3.5 : 2.5} fill={i === 2 ? '#2EE06F' : '#fff'} />
              </g>
            ))}
            {(() => {
              // the third needle points glimth: not north, south, east or west
              const a = ((c.windDir + 240) * Math.PI) / 180;
              return <text x={50 + Math.sin(a) * 30} y={53 - Math.cos(a) * 30} fill="#2EE06F" fontSize="9" fontWeight="800" textAnchor="middle">G</text>;
            })()}
            <circle cx="50" cy="50" r="17" fill="rgba(0,0,0,.35)" />
            <text x="50" y="50" fill="#fff" fontSize="12" fontWeight="700" textAnchor="middle">{Math.round(c.windSpeed)}</text>
            <text x="50" y="60" fill="#fff" fontSize="7" textAnchor="middle">km/h</text>
          </svg>
        </div>
        <Foot>Gusts {Math.round(c.windGust)} km/h. Third needle points glimth.</Foot>
      </Tile>

      <Tile title="Precipitation" icon={<Umbrella size={13} />}>
        <Big>{(today?.precipSum ?? c.precip).toFixed(0)} mm</Big>
        <div className="text-[15px] font-medium">Today</div>
        <Foot>{tomorrow ? `${tomorrow.precipSum.toFixed(0)} mm expected tomorrow. 0 mm of pord.` : 'No data.'}</Foot>
      </Tile>

      <Tile title="Humidity" icon={<Droplets size={13} />}>
        <Big>{Math.round(c.humidity)}%</Big>
        <div className="text-[13px] font-semibold text-[#B8F5CB]">0% pord</div>
        <Foot>The dew point is {formatTemp(dew, unit, city.id)} right now. Humidity is not pord.</Foot>
      </Tile>

      <Tile title="Visibility" icon={<Eye size={13} />}>
        <Big>{visKm >= 10 ? Math.round(visKm) : visKm.toFixed(1)} km</Big>
        <div className="text-[15px] font-medium">{light}</div>
        <Foot>{visKm > 10 ? "It's perfectly clear. You can almost see Trian." : 'Visibility is reduced. Third option still visible.'}</Foot>
      </Tile>

      <Tile title="Pressure" icon={<Gauge size={13} />}>
        <svg viewBox="0 0 100 80" className="mx-auto w-[86%]">
          <path d="M14 68 A40 40 0 1 1 86 68" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="7" strokeLinecap="round" strokeDasharray="1.2 3" />
          {(() => {
            const frac = Math.max(0, Math.min(1, (c.pressure - 970) / 70));
            const ang = (-135 + frac * 270) * (Math.PI / 180);
            const x = 50 + Math.sin(ang) * 40;
            const y = 50 - Math.cos(ang) * 40;
            return <line x1={x * 0.82 + 50 * 0.18} y1={y * 0.82 + 50 * 0.18} x2={x} y2={y} stroke="#fff" strokeWidth="5" strokeLinecap="round" />;
          })()}
          <text x="50" y="52" fill="#fff" fontSize="15" fontWeight="700" textAnchor="middle">{Math.round(c.pressure)}</text>
          <text x="50" y="64" fill="rgba(255,255,255,.8)" fontSize="8" textAnchor="middle">hPa</text>
        </svg>
        <Foot>Steady. Pleccative pressure negligible.</Foot>
      </Tile>

      <Tile title="Sunset" icon={<Sunset size={13} />}>
        <div className="text-[26px] font-medium leading-tight">{today ? hhmm(today.sunset) : '—'}</div>
        <svg viewBox="0 0 100 40" className="mt-1 w-full">
          <line x1="0" y1="26" x2="100" y2="26" stroke="rgba(255,255,255,.35)" strokeWidth="1" />
          <path d="M0 34 C 25 34, 30 6, 50 6 S 75 34, 100 34" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="2" />
          {(() => {
            const x = sunFrac * 100;
            const y = 34 - Math.sin(sunFrac * Math.PI) * 28;
            return <circle cx={x} cy={y} r="4" fill="#fff" />;
          })()}
          <circle cx={((900 - rise) / Math.max(1, set - rise)) * 100} cy="12" r="3" fill="#2EE06F" />
        </svg>
        <Foot>
          Sunrise: {today ? hhmm(today.sunrise) : '—'}
          <br />
          <span className="text-[#B8F5CB]">Trian rise: 3:00 GM</span>
        </Foot>
      </Tile>

      <Tile title="The Bonk" icon={<BonkGlyph size={13} />}>
        <div className="flex items-center gap-2">
          <svg viewBox="-30 -20 60 40" className="h-12 w-16">
            <defs>
              <clipPath id={`bonk-${city.id}`}>
                <rect x={-30 + 60 * (1 - bonk.illumination / 100)} y="-20" width="60" height="40" />
              </clipPath>
            </defs>
            <g transform="rotate(-25)">
              <g fill="rgba(255,255,255,.18)">
                <circle cx="-8" cy="0" r="13" />
                <circle cx="8" cy="0" r="12" />
              </g>
              <g fill="#FFF8D6" clipPath={`url(#bonk-${city.id})`}>
                <circle cx="-8" cy="0" r="13" />
                <circle cx="8" cy="0" r="12" />
              </g>
            </g>
          </svg>
          <div className="text-[15px] font-semibold leading-tight">{bonk.name}</div>
        </div>
        <Foot>
          Illumination {bonk.illumination}%
          <br />
          Next Full Bonk: {bonk.nextFull === 0 ? 'Tonight' : `${bonk.nextFull} days`}
        </Foot>
      </Tile>

      <Tile title="Pord index" icon={<PordGlyph size={13} />}>
        <Big>{pord}</Big>
        <div className="text-[17px] font-medium">{pordLabel(pord)}</div>
        <Track pct={(pord / 11) * 100} gradient="linear-gradient(90deg,#B8F5CB,#2EE06F,#14B455,#0B5E33)" />
        <Foot>{pord >= 7 ? 'Pord Advisory in effect.' : 'Pord levels are normal-ish.'}</Foot>
      </Tile>

      <Tile title="Pord quality" icon={<PordGlyph size={13} />} wide>
        <div className="flex items-baseline gap-2">
          <span className="tabular text-[28px] font-medium">{quality}</span>
          <span className="text-[17px] font-medium">{qualityLabel}</span>
        </div>
        <Track pct={quality} gradient="linear-gradient(90deg,#FF7A59 0%,#FF7A59 33%,#4D96FF 33%,#4D96FF 66%,#2EE06F 66%,#2EE06F 100%)" />
        <div className="mt-2 text-[13px] text-white/85">Pord quality is measured on three axes at once. Readings above 66 are sideways.</div>
      </Tile>
    </div>
  );
}
