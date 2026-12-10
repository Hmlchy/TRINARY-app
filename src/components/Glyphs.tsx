/** Original icons for TRINARY's third options. Not derived from any brand's assets. */
import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number; filled?: boolean };

const base = (size = 24, props: SVGProps<SVGSVGElement>) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  ...props,
});

/** Plecc: a vertical bar that forks three ways at its root. */
export function PleccGlyph({ size, filled, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M12 2.5v12" strokeWidth={filled ? 3.2 : 2.2} />
      <path d="M12 14.5 6.5 20.5M12 14.5l5.5 6M12 14.5v7" />
      {filled && <circle cx="12" cy="14.5" r="2.2" fill="currentColor" stroke="none" />}
    </svg>
  );
}

/** Sicnorp: three nodes on an open orbit. */
export function SicnorpGlyph({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M5.2 16.8A8 8 0 1 1 18.8 16.8" />
      <circle cx="12" cy="7.5" r="1.9" fill="currentColor" />
      <circle cx="8.2" cy="14" r="1.9" fill="currentColor" />
      <circle cx="15.8" cy="14" r="1.9" fill="currentColor" />
      <path d="M12 9.5v1.6M10.2 12.8l-.8.4M13.8 12.8l.8.4" strokeWidth={1.4} />
    </svg>
  );
}

/** Pord: a mote drifting sideways, trailing its own direction. */
export function PordGlyph({ size, filled, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <circle cx="15.5" cy="12" r="4.2" fill={filled ? 'currentColor' : 'none'} />
      <path d="M2.5 9.5h6M4 12h5M2.5 14.5h6" />
    </svg>
  );
}

/** The Bonk: a peanut-shaped moon. */
export function BonkGlyph({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M7.5 5.5a4.5 4.5 0 0 1 4.2 2.9 4.5 4.5 0 1 1 0 7.2A4.5 4.5 0 1 1 7.5 5.5Z" transform="rotate(-25 12 12)" />
    </svg>
  );
}

/** Thidroom: a door with a third hinge. */
export function ThidroomGlyph({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <rect x="6" y="3" width="12" height="18" rx="1.5" />
      <path d="M6 7h-1.5M6 12h-1.5M6 17h-1.5" />
      <circle cx="15" cy="12" r="1" fill="currentColor" />
    </svg>
  );
}

/** Three-way fork arrow used for Plecc Markets. */
export function ForkArrowGlyph({ size, ...p }: P) {
  return (
    <svg {...base(size, p)}>
      <path d="M12 21v-8M12 13 5 6M12 13l7-7M12 13V3" />
      <path d="M5 10V6h4M19 10V6h-4M9.5 5.5 12 3l2.5 2.5" />
    </svg>
  );
}

/** Cellular bars, flipped: the strongest bar comes first. */
export function SignalIcon({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" fill={color} style={{ transform: 'scaleX(-1)' }}>
      <rect x="0" y="8" width="3" height="4" rx="1" />
      <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
      <rect x="10" y="3" width="3" height="9" rx="1" />
      <rect x="15" y="0" width="3" height="12" rx="1" />
    </svg>
  );
}

/** Wi-Fi, upside down. */
export function WifiIcon({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg width="16" height="12" viewBox="0 0 16 12" fill={color} style={{ transform: 'rotate(180deg)' }}>
      <path d="M8 2.4c2.4 0 4.6.9 6.2 2.4l1.2-1.3A10.6 10.6 0 0 0 8 .6C5.1.6 2.5 1.7.6 3.5l1.2 1.3A8.8 8.8 0 0 1 8 2.4Z" />
      <path d="M8 5.8c1.5 0 2.8.5 3.8 1.4L13 5.9A7.2 7.2 0 0 0 8 4a7.2 7.2 0 0 0-5 1.9l1.2 1.3c1-.9 2.3-1.4 3.8-1.4Z" />
      <path d="M8 9.2c.6 0 1.1.2 1.5.6L8 11.4 6.5 9.8c.4-.4.9-.6 1.5-.6Z" />
    </svg>
  );
}

export function BatteryIcon({ level, color = 'currentColor', plecc }: { level: number; color?: string; plecc?: boolean }) {
  const w = Math.max(2, (level / 100) * 19);
  return (
    <svg width="27" height="13" viewBox="0 0 27 13">
      <rect x=".5" y=".5" width="23" height="12" rx="3.6" fill="none" stroke={color} strokeOpacity=".4" />
      <rect x="2.5" y="2.5" width={w} height="8" rx="2" fill={plecc ? '#9B5CFF' : level < 20 ? '#FF3B30' : color} />
      <path d="M25 4.5v4c.8-.3 1.4-1.1 1.4-2s-.6-1.7-1.4-2Z" fill={color} fillOpacity=".45" />
    </svg>
  );
}
