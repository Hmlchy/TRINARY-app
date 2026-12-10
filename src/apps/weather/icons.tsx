import { Cloud, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Moon, Sun } from 'lucide-react';
import { conditionOf } from '../../lib/weather';
import { PordGlyph } from '../../components/Glyphs';

/** Filled-ish condition icon with the iOS-like palette (yellow sun, white clouds, blue rain). */
export function CondIcon({ code, isDay = true, size = 22, pord }: { code: number; isDay?: boolean; size?: number; pord?: boolean }) {
  if (pord) return <PordGlyph size={size} filled color="#2EE06F" />;
  const c = conditionOf(code);
  const p = { size, strokeWidth: 2 };
  switch (c) {
    case 'clear':
      return isDay ? <Sun {...p} color="#FFD43B" fill="#FFD43B" /> : <Moon {...p} color="#fff" fill="#fff" />;
    case 'partly':
      return isDay ? <CloudSun {...p} color="#fff" /> : <CloudMoon {...p} color="#fff" />;
    case 'cloudy':
      return <Cloud {...p} color="#fff" fill="rgba(255,255,255,.85)" />;
    case 'fog':
      return <CloudFog {...p} color="#fff" />;
    case 'rain':
      return <CloudRain {...p} color="#8EC5FF" />;
    case 'snow':
      return <CloudSnow {...p} color="#fff" />;
    case 'storm':
      return <CloudLightning {...p} color="#FFD43B" />;
  }
}
