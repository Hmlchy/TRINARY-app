/** Original home screen icons. Apps have plain names; the third options live inside them. */
import type { ReactNode } from 'react';
import { Settings as Gear, Phone as Handset, Lightbulb, House, ShoppingBag } from 'lucide-react';
import { ForkArrowGlyph } from '../components/Glyphs';

const Tile = ({ bg, children, grey }: { bg: string; children: ReactNode; grey?: boolean }) => (
  <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[22.5%]" style={{ background: bg, filter: grey ? 'grayscale(1) brightness(.7)' : undefined }}>
    {children}
    <div className="pointer-events-none absolute inset-0 rounded-[22.5%] ring-1 ring-inset ring-white/10" />
  </div>
);

/** Social: a speech bubble holding a heart, with a third (green) reaction dot. */
export function SocialIcon() {
  return (
    <Tile bg="linear-gradient(150deg,#2EE06F 0%,#1FB6A6 50%,#9B5CFF 100%)">
      <svg viewBox="0 0 60 60" className="h-full w-full">
        <path d="M16 15h28a6 6 0 0 1 6 6v15a6 6 0 0 1-6 6H29l-8 7v-7h-5a6 6 0 0 1-6-6V21a6 6 0 0 1 6-6Z" fill="#fff" />
        <path d="M30 36.5s-8-4.8-8-10a4.4 4.4 0 0 1 8-2.5 4.4 4.4 0 0 1 8 2.5c0 5.2-8 10-8 10Z" fill="#FF5E7E" />
        <circle cx="45" cy="45" r="5" fill="#2EE06F" stroke="#fff" strokeWidth="2" />
      </svg>
    </Tile>
  );
}

export function MarketsIcon() {
  return (
    <Tile bg="#0B0B0F">
      <ForkArrowGlyph size={36} stroke="#2EE06F" strokeWidth={2.6} />
      <span className="absolute bottom-[9px] right-[10px] text-[13px] font-black leading-none text-plecc">|</span>
    </Tile>
  );
}

export function WeatherIcon() {
  return (
    <Tile bg="linear-gradient(180deg,#3D8BFF 0%,#79C2FF 100%)">
      <svg viewBox="0 0 60 60" className="h-full w-full">
        <circle cx="22" cy="22" r="9" fill="#FFD43B" />
        <path d="M18 42h24a8 8 0 0 0 0-16 11 11 0 0 0-21-1 8.5 8.5 0 0 0-3 17Z" fill="#fff" />
        <circle cx="25" cy="49" r="2.6" fill="#2EE06F" />
        <circle cx="35" cy="51" r="2.6" fill="#2EE06F" />
        <path d="M16 48.5h5M28 50.5h4" stroke="#2EE06F" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </Tile>
  );
}

export function PhoneIcon() {
  return (
    <Tile bg="linear-gradient(180deg,#5BF675 0%,#0CBD2A 100%)">
      <Handset size={32} fill="#fff" stroke="none" />
      <span className="absolute right-[11px] top-[10px] h-[7px] w-[7px] rounded-full bg-plecc ring-2 ring-white/70" />
    </Tile>
  );
}

export function SettingsIcon() {
  return (
    <Tile bg="linear-gradient(180deg,#B8BCC4 0%,#7D828C 100%)">
      <Gear size={38} stroke="#3b3f46" strokeWidth={1.6} fill="#E7E9EC" />
    </Tile>
  );
}

/** Calculator: dark keys, one of them pleccative. */
export function CalculatorIcon() {
  const keys = ['#505050', '#505050', '#FF9F0A', '#505050', '#9B5CFF', '#FF9F0A', '#505050', '#505050', '#FF9F0A'];
  return (
    <Tile bg="#1C1C1E">
      <svg viewBox="0 0 60 60" className="h-full w-full">
        {keys.map((c, i) => (
          <circle key={i} cx={17 + (i % 3) * 13} cy={17 + Math.floor(i / 3) * 13} r="5.2" fill={c} />
        ))}
        <text x="30" y="34" fill="#fff" fontSize="8" fontWeight="900" textAnchor="middle">|</text>
      </svg>
    </Tile>
  );
}

/** Clock: the hands go clockwise, anti-clockwise and windershlorb. */
export function ClockIcon() {
  return (
    <Tile bg="#0B0B0F">
      <svg viewBox="0 0 60 60" className="h-full w-full">
        <circle cx="30" cy="30" r="21" fill="#fff" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <line key={i} x1={30 + Math.sin(a) * 17} y1={30 - Math.cos(a) * 17} x2={30 + Math.sin(a) * 19.5} y2={30 - Math.cos(a) * 19.5} stroke="#111" strokeWidth="1.4" />;
        })}
        <line x1="30" y1="30" x2="30" y2="17" stroke="#111" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="30" y1="30" x2="40" y2="34" stroke="#111" strokeWidth="2" strokeLinecap="round" />
        <line x1="30" y1="30" x2="21" y2="38" stroke="#2EE06F" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="30" cy="30" r="1.8" fill="#FF9F0A" />
      </svg>
    </Tile>
  );
}

export function HomeAppIcon() {
  return (
    <Tile bg="linear-gradient(160deg,#FFE29A,#FF9F6B)">
      <House size={32} stroke="#5A2E0E" strokeWidth={2.2} />
      <span className="absolute bottom-[10px] right-[11px] h-[8px] w-[8px] rounded-sm bg-pord ring-1 ring-[#5A2E0E]" />
    </Tile>
  );
}

export function StoreIcon() {
  return (
    <Tile bg="linear-gradient(180deg,#6B7280,#374151)" grey>
      <ShoppingBag size={30} stroke="#fff" strokeWidth={2} />
    </Tile>
  );
}

export function TipsIcon() {
  return (
    <Tile bg="linear-gradient(135deg,#FFD43B,#FF9F0A)">
      <Lightbulb size={32} stroke="#fff" strokeWidth={2.2} />
    </Tile>
  );
}
