/** Open-Meteo client (free, no key) with a deterministic synthetic fallback for offline use. */
import type { City } from '../data/types';
import { makeRng } from './rng';

export type Condition = 'clear' | 'partly' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm';

export interface Forecast {
  tz: string;
  utcOffsetSec: number;
  current: {
    temp: number;
    feels: number;
    humidity: number;
    code: number;
    isDay: boolean;
    windSpeed: number;
    windDir: number;
    windGust: number;
    pressure: number;
    visibility: number; // metres
    uv: number;
    precip: number;
  };
  hourly: { time: string; temp: number; code: number; pop: number; isDay: boolean }[];
  daily: { date: string; code: number; max: number; min: number; sunrise: string; sunset: string; uvMax: number; precipSum: number; pop: number }[];
  synthetic?: boolean;
}

export function conditionOf(code: number): Condition {
  if (code === 0 || code === 1) return 'clear';
  if (code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  if (code >= 51) return 'rain';
  return 'cloudy';
}

export const CONDITION_TEXT: Record<Condition, string> = {
  clear: 'Clear', partly: 'Partly Cloudy', cloudy: 'Cloudy', fog: 'Foggy', rain: 'Rain', snow: 'Snow', storm: 'Thunderstorms',
};

const URL_BASE = 'https://api.open-meteo.com/v1/forecast';

export async function fetchForecast(city: City): Promise<Forecast> {
  const params = new URLSearchParams({
    latitude: String(city.lat),
    longitude: String(city.lon),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,visibility,uv_index,precipitation',
    hourly: 'temperature_2m,weather_code,precipitation_probability,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: '10',
  });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const res = await fetch(`${URL_BASE}?${params}`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
    const j = await res.json();
    const c = j.current;
    return {
      tz: j.timezone,
      utcOffsetSec: j.utc_offset_seconds,
      current: {
        temp: c.temperature_2m,
        feels: c.apparent_temperature,
        humidity: c.relative_humidity_2m,
        code: c.weather_code,
        isDay: c.is_day === 1,
        windSpeed: c.wind_speed_10m,
        windDir: c.wind_direction_10m,
        windGust: c.wind_gusts_10m ?? c.wind_speed_10m * 1.4,
        pressure: c.pressure_msl,
        visibility: c.visibility ?? 10000,
        uv: c.uv_index ?? 0,
        precip: c.precipitation ?? 0,
      },
      hourly: (j.hourly.time as string[]).map((time, i) => ({
        time,
        temp: j.hourly.temperature_2m[i],
        code: j.hourly.weather_code[i],
        pop: j.hourly.precipitation_probability?.[i] ?? 0,
        isDay: j.hourly.is_day?.[i] === 1,
      })),
      daily: (j.daily.time as string[]).map((date, i) => ({
        date,
        code: j.daily.weather_code[i],
        max: j.daily.temperature_2m_max[i],
        min: j.daily.temperature_2m_min[i],
        sunrise: j.daily.sunrise[i],
        sunset: j.daily.sunset[i],
        uvMax: j.daily.uv_index_max?.[i] ?? 0,
        precipSum: j.daily.precipitation_sum?.[i] ?? 0,
        pop: j.daily.precipitation_probability_max?.[i] ?? 0,
      })),
    };
  } finally {
    clearTimeout(timer);
  }
}

const pad = (n: number) => String(n).padStart(2, '0');
const isoLocal = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;

/** Plausible weather when offline. Deterministic per city and day. */
export function synthForecast(city: City, now = new Date()): Forecast {
  const r = makeRng(`${city.id}|${now.toDateString()}|wx`);
  const offset = Math.round(city.lon / 15) * 3600;
  const local = new Date(now.getTime() + offset * 1000);
  const month = local.getUTCMonth();
  const north = city.lat >= 0;
  const summer = north ? Math.cos(((month - 6) / 12) * Math.PI * 2) : Math.cos((month / 12) * Math.PI * 2);
  const base = 31 - Math.abs(city.lat) * 0.38 + summer * 6 + r.float(-2.5, 2.5);
  const codes = [0, 1, 2, 3, 3, 61, 63, 80, 45, base < 2 ? 71 : 61];
  const tempAt = (h: number, dayShift = 0) => base + dayShift + Math.sin(((h - 9) / 24) * Math.PI * 2) * 5;
  const hourly = [];
  const startH = new Date(local);
  startH.setUTCMinutes(0, 0, 0);
  for (let i = 0; i < 48; i++) {
    const d = new Date(startH.getTime() + i * 3600_000);
    const h = d.getUTCHours();
    hourly.push({ time: isoLocal(d), temp: tempAt(h, i > 24 ? r.float(-2, 2) : 0), code: r.pick(codes), pop: r.int(0, 80), isDay: h >= 7 && h < 18 });
  }
  const daily = [];
  for (let i = 0; i < 10; i++) {
    const d = new Date(local.getTime() + i * 86400_000);
    const shift = r.float(-4, 4);
    const date = isoLocal(d).slice(0, 10);
    daily.push({ date, code: r.pick(codes), max: base + 5 + shift, min: base - 5 + shift, sunrise: `${date}T07:${pad(r.int(0, 59))}`, sunset: `${date}T17:${pad(r.int(0, 59))}`, uvMax: r.int(0, 9), precipSum: r.float(0, 6), pop: r.int(0, 90) });
  }
  const h = local.getUTCHours();
  return {
    tz: 'local',
    utcOffsetSec: offset,
    current: {
      temp: tempAt(h), feels: tempAt(h) - r.float(0, 3), humidity: r.int(40, 95), code: hourly[0].code, isDay: h >= 7 && h < 18,
      windSpeed: r.int(3, 38), windDir: r.int(0, 359), windGust: r.int(10, 60), pressure: r.int(990, 1030), visibility: r.int(3000, 30000), uv: r.int(0, 8), precip: r.float(0, 3),
    },
    hourly,
    daily,
    synthetic: true,
  };
}

/** The city's local Date expressed as a JS Date whose UTC fields are the city's wall clock. */
export const cityWallClock = (f: Forecast, now = Date.now()) => new Date(now + f.utcOffsetSec * 1000);

export const hourOfIso = (iso: string) => parseInt(iso.slice(11, 13), 10);
export const minutesOfIso = (iso: string) => parseInt(iso.slice(11, 13), 10) * 60 + parseInt(iso.slice(14, 16), 10);
