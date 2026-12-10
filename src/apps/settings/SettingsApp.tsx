/** Settings: call frequency, haptics, sound, the Force Trian switch, reset, and the About screen. */
import { useEffect, useState, type ReactNode } from 'react';
import { activeBackend, resolveDataSource } from '../../data/api';
import { ChevronRight, Bell, Phone, Vibrate, Volume2, Sun, Info, RotateCcw, Sparkles } from 'lucide-react';
import { NavStack, NavHeader, useNav } from '../../components/NavStack';
import { Toggle } from '../../components/ui';
import { useOs } from '../../store/os';
import { usePhone } from '../../store/phone';
import { safeRemovePrefix, STORAGE_PREFIX } from '../../lib/storage';
import { SicnorpGlyph } from '../../components/Glyphs';

function Group({ children, header, footer }: { children: ReactNode; header?: string; footer?: ReactNode }) {
  return (
    <div className="mx-4 mt-6">
      {header && <div className="mb-1.5 px-4 text-[13px] uppercase text-[#6d6d72]">{header}</div>}
      <div className="overflow-hidden rounded-[10px] bg-white">{children}</div>
      {footer && <div className="mt-1.5 px-4 text-[13px] leading-snug text-[#6d6d72]">{footer}</div>}
    </div>
  );
}

function Row({ icon, iconBg, label, right, onClick, last }: { icon: ReactNode; iconBg: string; label: string; right?: ReactNode; onClick?: () => void; last?: boolean }) {
  return (
    <button onClick={onClick} disabled={!onClick} className="flex w-full items-center gap-3 pl-4 text-left active:bg-black/5 disabled:active:bg-transparent">
      <span className="flex h-[29px] w-[29px] shrink-0 items-center justify-center rounded-[7px] text-white" style={{ background: iconBg }}>
        {icon}
      </span>
      <span className={`flex min-h-[44px] flex-1 items-center justify-between gap-2 py-1.5 pr-4 ${last ? '' : 'border-b border-black/10'}`}>
        <span className="text-[17px] text-black">{label}</span>
        <span className="flex items-center gap-1 text-[17px] text-[#8a8a8e]">{right}</span>
      </span>
    </button>
  );
}

function Stepper({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <span className="flex items-center overflow-hidden rounded-lg bg-[#767680]/15 text-black">
      <button className="px-3 py-1 text-[18px] disabled:opacity-30" disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <span className="tabular w-7 text-center text-[15px]">{value}</span>
      <button className="px-3 py-1 text-[18px] disabled:opacity-30" disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
    </span>
  );
}

function About() {
  const [backend, setBackend] = useState(activeBackend());
  useEffect(() => {
    void resolveDataSource().then((d) => setBackend(d.kind));
  }, []);
  return (
    <div className="flex h-full flex-col bg-[#f2f2f7]" style={{ paddingTop: 'var(--sat)' }}>
      <NavHeader title="About" backLabel="Settings" />
      <div className="flex-1 overflow-y-auto px-5 pb-16 text-[15px] leading-relaxed text-black">
        <div className="mt-2 flex flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-[22px] bg-gradient-to-br from-pord to-plecc text-white shadow-lg">
            <SicnorpGlyph size={44} />
          </div>
          <h1 className="mt-3 text-[26px] font-bold">TRINARY</h1>
          <p className="text-[#6d6d72]">Version |1.0 · a phone with a third option</p>
        </div>
        <h2 className="mt-6 text-[13px] font-semibold uppercase text-[#6d6d72]">What is this?</h2>
        <p className="mt-1">
          TRINARY is a parody phone inspired by the #inventiontwt trend, sometimes called "Third Option Theory": people propose a third option for something that has always been binary, and
          then refuse to explain it. Hot and cold get <b className="text-pord-dark">pord</b>. Plus and minus get <b className="text-plecc">pleccative</b> (|). Accept and Decline get{' '}
          <b>sicnorp</b>. Day and night get <b className="text-pord-dark">Trian</b>, in a 36-hour day, with The Bonk rising.
        </p>
        <p className="mt-2">Every third option in this phone does something. None of them are explained.</p>
        <h2 className="mt-6 text-[13px] font-semibold uppercase text-[#6d6d72]">Inspired by</h2>
        <ul className="mt-1 space-y-1">
          <li><b>@SlimerSlimy</b>: Trian</li>
          <li><b>@slinkybox</b>: Pord</li>
          <li><b>@kittenfacerb</b>: Pleccative numbers</li>
          <li><b>@6MOTI</b>: Sicnorp</li>
        </ul>
        <p className="mt-2 text-[#6d6d72]">Credited as inspiration only. TRINARY is a fan parody and is not affiliated with, or endorsed by, any of these creators or any company.</p>
        <h2 className="mt-6 text-[13px] font-semibold uppercase text-[#6d6d72]">The small print</h2>
        <p className="mt-1">
          Pordgram, Plecc Markets and Pordcast are parody apps. Their layouts nod to familiar social, trading and weather apps, but every name, icon, image and sound here is original. All images are
          generated in your browser. All money is fake. Weather comes from Open-Meteo; pords do not come from anywhere.
        </p>
        <p className="mt-2 text-[#6d6d72]">Fake money. Not financial advice. Pords are not securities. Srog is not discussed.</p>
        <h2 className="mt-6 text-[13px] font-semibold uppercase text-[#6d6d72]">Data</h2>
        <p className="mt-1">
          {backend === 'sqlite'
            ? 'Connected to a TRINARY server (SQLite). Your posts, comments, likes and pleccs are shared with everyone on this server.'
            : 'Offline mode. Everything you post stays on this device.'}
        </p>
      </div>
    </div>
  );
}

function SettingsRoot() {
  const settings = useOs((s) => s.settings);
  const update = useOs((s) => s.updateSettings);
  const nav = useNav();
  useEffect(() => {
    const d = useOs.getState().consumeDeepLink('settings');
    if (d?.target === 'about') nav.push(<About />, 'about');
  }, [nav]);
  return (
    <div className="h-full overflow-y-auto overscroll-contain bg-[#f2f2f7] pb-20" style={{ paddingTop: 'var(--sat)' }}>
      <h1 className="px-4 pt-10 text-[34px] font-bold tracking-tight text-black">Settings</h1>
      <Group header="Calls" footer="Fake incoming calls arrive at a random time within this window, over any app.">
        <Row icon={<Phone size={17} fill="#fff" stroke="none" />} iconBg="#34C759" label="Random incoming calls" right={<Toggle on={settings.callsEnabled} onChange={(v) => update({ callsEnabled: v })} label="Random incoming calls" />} />
        <Row icon={<span className="text-[12px] font-bold">min</span>} iconBg="#34C759" label="Earliest (minutes)" right={<Stepper value={settings.callMinMinutes} min={1} max={settings.callMaxMinutes} onChange={(v) => update({ callMinMinutes: v })} />} />
        <Row icon={<span className="text-[12px] font-bold">max</span>} iconBg="#34C759" label="Latest (minutes)" right={<Stepper value={settings.callMaxMinutes} min={settings.callMinMinutes} max={20} onChange={(v) => update({ callMaxMinutes: v })} />} />
        <Row icon={<Phone size={17} />} iconBg="#9B5CFF" label="Ring me now" onClick={() => usePhone.getState().ring()} right={<ChevronRight size={18} className="text-[#c4c4c6]" />} last />
      </Group>
      <Group header="Phone">
        <Row icon={<Bell size={17} />} iconBg="#FF3B30" label="Ambient notifications" right={<Toggle on={settings.ambientNotifications} onChange={(v) => update({ ambientNotifications: v })} label="Ambient notifications" />} />
        <Row icon={<Volume2 size={17} />} iconBg="#FF2D55" label="Sounds" right={<Toggle on={settings.sound} onChange={(v) => update({ sound: v })} label="Sounds" />} />
        <Row icon={<Vibrate size={17} />} iconBg="#FF9500" label="Haptics" right={<Toggle on={settings.haptics} onChange={(v) => update({ haptics: v })} label="Haptics" />} last />
      </Group>
      <Group header="Time" footer="Trian normally occurs between 3 pm and 4 pm. Forcing it is not recommended by the Pord Commission.">
        <Row icon={<Sun size={17} />} iconBg="#2EE06F" label="Force Trian" right={<Toggle on={settings.forceTrian} onChange={(v) => update({ forceTrian: v })} label="Force Trian" />} last />
      </Group>
      <Group>
        <Row icon={<Info size={17} />} iconBg="#8E8E93" label="About TRINARY" onClick={() => nav.push(<About />, 'about')} right={<ChevronRight size={18} className="text-[#c4c4c6]" />} />
        <Row icon={<Sparkles size={17} />} iconBg="#9B5CFF" label="Show me a third option" onClick={() => useOs.getState().showAlert({ title: 'A third option', message: 'There is always a third option. This is not it.' })} right={<ChevronRight size={18} className="text-[#c4c4c6]" />} last />
      </Group>
      <Group footer="Deletes your posts, trades, recents and saved cities from this device.">
        <Row
          icon={<RotateCcw size={17} />}
          iconBg="#FF3B30"
          label="Reset TRINARY"
          last
          onClick={() =>
            useOs.getState().showAlert({
              title: 'Reset TRINARY?',
              message: 'All pords, pleccs and sicnorps on this device will be forgotten.',
              actions: [
                { label: 'Cancel', style: 'cancel' },
                {
                  label: 'Reset',
                  style: 'destructive',
                  onPress: () => {
                    safeRemovePrefix(STORAGE_PREFIX);
                    window.location.reload();
                  },
                },
              ],
            })
          }
        />
      </Group>
    </div>
  );
}

export default function SettingsApp() {
  return <NavStack root={<SettingsRoot />} />;
}
