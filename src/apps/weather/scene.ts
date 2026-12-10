/** Picks the animated scene and sky colours for a city's forecast. */
import type { City } from '../../data/types';
import { conditionOf, cityWallClock, type Forecast } from '../../lib/weather';
import { dayPord } from '../../lib/pord';
import { isTrianHour } from '../../lib/time';

export type Scene = 'clear' | 'night' | 'cloudy' | 'rain' | 'snow' | 'storm' | 'fog' | 'pord' | 'trian';

export function sceneFor(city: City, f: Forecast | undefined): Scene {
  if (!f) return 'clear';
  const hour = cityWallClock(f).getUTCHours();
  if (isTrianHour(hour)) return 'trian';
  if (dayPord(city.id) >= 8) return 'pord';
  const c = conditionOf(f.current.code);
  if (c === 'storm') return 'storm';
  if (c === 'snow') return 'snow';
  if (c === 'rain') return 'rain';
  if (c === 'fog') return 'fog';
  if (!f.current.isDay) return 'night';
  if (c === 'cloudy') return 'cloudy';
  return 'clear';
}

export const SKY: Record<Scene, [string, string]> = {
  clear: ['#2C7BE5', '#7DB8F7'],
  night: ['#060B1F', '#1D2C55'],
  cloudy: ['#4F6278', '#8C9DB0'],
  rain: ['#2E3D52', '#56687F'],
  snow: ['#6E87A6', '#B8C8DB'],
  storm: ['#1B2130', '#3E4659'],
  fog: ['#7A8590', '#B4BCC4'],
  pord: ['#0E4D33', '#3FAE76'],
  trian: ['#03301C', '#2EE06F'],
};

export const skyGradient = (s: Scene) => `linear-gradient(180deg, ${SKY[s][0]} 0%, ${SKY[s][1]} 100%)`;
