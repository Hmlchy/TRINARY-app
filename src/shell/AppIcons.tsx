/** Original home screen icons. Parody apps get their own art, never a real brand's. */
import type { ReactNode } from 'react';
import { Settings as Gear, Phone as Handset, Calculator, CircleHelp } from 'lucide-react';
import { BonkGlyph, ForkArrowGlyph, SicnorpGlyph, ThidroomGlyph } from '../components/Glyphs';

const Tile = ({ bg, children, grey }: { bg: string; children: ReactNode; grey?: boolean }) => (
  <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[22.5%]" style={{ background: bg, filter: grey ? 'grayscale(1) brightness(.7)' : undefined }}>
    {children}
    <div className="pointer-events-none absolute inset-0 rounded-[22.5%] ring-1 ring-inset ring-white/10" />
  </div>
);

export function PordgramIcon() {
  return (
    <Tile bg="linear-gradient(140deg,#2EE06F 0%,#C6F432 28%,#FFB13B 55%,#FF5E7E 78%,#9B5CFF 100%)">
      <svg viewBox="0 0 60 60" className="h-full w-full">
        {/* A "P" whose stem is a thermometer: the third temperature. */}
        <path d="M23 40V14h10.5a9 9 0 0 1 0 18H23" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="23" cy="44" r="6.2" fill="#fff" />
        <circle cx="23" cy="44" r="3.4" fill="#2EE06F" />
        <path d="M37 41h9M39 46h7" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".9" />
      </svg>
    </Tile>
  );
}

export function PleccMarketsIcon() {
  return (
    <Tile bg="#0B0B0F">
      <ForkArrowGlyph size={36} stroke="#2EE06F" strokeWidth={2.6} />
      <span className="absolute bottom-[9px] right-[10px] text-[13px] font-black leading-none text-plecc">|</span>
    </Tile>
  );
}

export function PordcastIcon() {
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

export function ThidroomIcon() {
  return (
    <Tile bg="linear-gradient(160deg,#FFE29A,#FF9F6B)">
      <ThidroomGlyph size={34} stroke="#5A2E0E" strokeWidth={2.2} />
    </Tile>
  );
}

export function BonkClockIcon() {
  return (
    <Tile bg="radial-gradient(circle at 30% 30%,#2B2F77,#0B1026)">
      <BonkGlyph size={34} stroke="#FFF6C8" fill="#FFF6C8" strokeWidth={1.5} />
    </Tile>
  );
}

export function SrogIcon() {
  return (
    <Tile bg="linear-gradient(180deg,#6B7280,#374151)" grey>
      <span className="text-[22px] font-black tracking-tight text-white/80">srog</span>
      <div className="absolute h-[3px] w-[70%] rotate-[-35deg] rounded bg-white/70" />
    </Tile>
  );
}

export function PlecculatorIcon() {
  return (
    <Tile bg="#1C1C1E">
      <Calculator size={30} stroke="#FF9F0A" strokeWidth={2} />
      <span className="absolute bottom-[8px] right-[11px] text-[12px] font-black text-plecc">|</span>
    </Tile>
  );
}

export function SicnorpHelpIcon() {
  return (
    <Tile bg="linear-gradient(135deg,#2EE06F,#9B5CFF)">
      <SicnorpGlyph size={34} stroke="#fff" />
      <CircleHelp size={13} className="absolute right-[8px] top-[8px]" stroke="#fff" />
    </Tile>
  );
}
