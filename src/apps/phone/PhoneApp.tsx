/** The Phone app, mirroring the iOS Phone layout: Favorites, Recents, Contacts, Keypad, Voicemail. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Clock, Delete, Grid3x3, Info, Mail, MessageCircle, Phone, Play, Pause, Search, Star, UserCircle2, Video, Voicemail as VoicemailIcon } from 'lucide-react';
import { NavStack, NavHeader, useNav } from '../../components/NavStack';
import { usePhone, type Recent } from '../../store/phone';
import { useOs } from '../../store/os';
import { CONTACTS, VOICEMAILS } from '../../data/contacts';
import type { Contact } from '../../data/types';
import { Monogram } from './common';
import { SicnorpGlyph } from '../../components/Glyphs';
import { timeAgoShort } from '../../lib/time';
import { babble, keyTone } from '../../lib/audio';
import { haptics } from '../../lib/haptics';
import { hashString, rand } from '../../lib/rng';
import { Segmented } from '../../components/ui';

type Tab = 'favorites' | 'recents' | 'contacts' | 'keypad' | 'voicemail';

const BLUE = '#0A84FF';

function LargeTitle({ children, right, left }: { children: ReactNode; right?: ReactNode; left?: ReactNode }) {
  return (
    <div className="px-4 pb-2" style={{ paddingTop: 'var(--sat)' }}>
      <div className="flex h-11 items-center justify-between text-[17px]" style={{ color: BLUE }}>
        <div>{left}</div>
        <div>{right}</div>
      </div>
      <h1 className="text-[34px] font-bold tracking-tight text-white">{children}</h1>
    </div>
  );
}

function seedRecents() {
  const p = usePhone.getState();
  if (p.recents.length) return;
  const kinds: Recent['kind'][] = ['incoming', 'missed', 'outgoing', 'sicnorped', 'incoming', 'missed', 'sicnorped', 'outgoing'];
  const now = Date.now();
  const list = kinds.map((kind, i) => {
    const c = CONTACTS[(i * 7) % CONTACTS.length];
    return { id: `seed-${i}`, name: c.name, number: c.number, kind, contactId: c.id, at: now - (i + 1) * 3.3 * 3600_000, note: kind === 'sicnorped' ? 'outcome unknown' : undefined };
  });
  usePhone.setState({ recents: list });
}

function Favorites() {
  const favorites = usePhone((s) => s.favorites);
  const dial = usePhone((s) => s.dial);
  const nav = useNav();
  const list = CONTACTS.filter((c) => favorites.includes(c.id));
  return (
    <div className="h-full overflow-y-auto overscroll-contain pb-24">
      <LargeTitle left={<span>+</span>} right={<span>Edit</span>}>Favorites</LargeTitle>
      <div className="ml-4 border-t border-white/10">
        {list.map((c) => (
          <div key={c.id} className="flex items-center gap-3 border-b border-white/10 py-2 pr-4">
            <button className="flex flex-1 items-center gap-3 text-left" onClick={() => dial(c)}>
              <Monogram name={c.name} seed={c.id} size={42} />
              <div className="min-w-0">
                <div className="truncate text-[17px] text-white">{c.name}</div>
                <div className="flex items-center gap-1 text-[14px] text-white/50"><Phone size={12} fill="currentColor" stroke="none" /> {c.label}</div>
              </div>
            </button>
            <button aria-label="Info" onClick={() => nav.push(<ContactDetail contact={c} />)}><Info size={22} color={BLUE} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function RecentRow({ r }: { r: Recent }) {
  const dial = usePhone((s) => s.dial);
  const nav = useNav();
  const color = r.kind === 'missed' ? '#FF453A' : r.kind === 'sicnorped' ? '#2EE06F' : '#fff';
  const contact = CONTACTS.find((c) => c.id === r.contactId);
  return (
    <div className="flex items-center gap-2 border-b border-white/10 py-2 pr-4">
      <div className="flex w-5 justify-center">
        {r.kind === 'sicnorped' ? <SicnorpGlyph size={16} className="text-pord" /> : r.kind === 'outgoing' ? <Phone size={13} className="text-white/45" /> : null}
      </div>
      <button className="min-w-0 flex-1 text-left" onClick={() => dial(contact ?? r.number)}>
        <div className="truncate text-[17px] font-medium" style={{ color }}>{r.name}</div>
        <div className="truncate text-[14px] text-white/50">
          {r.kind === 'sicnorped' ? `sicnorped · ${r.note ?? 'outcome unknown'}` : r.kind === 'missed' ? 'missed' : contact?.label ?? 'mobile'}
        </div>
      </button>
      <span className="text-[15px] text-white/50">{timeAgoShort(r.at)}</span>
      <button aria-label="Info" onClick={() => contact && nav.push(<ContactDetail contact={contact} />)}><Info size={22} color={BLUE} /></button>
    </div>
  );
}

function Recents() {
  const recents = usePhone((s) => s.recents);
  const [filter, setFilter] = useState<'all' | 'missed'>('all');
  const list = filter === 'all' ? recents : recents.filter((r) => r.kind === 'missed');
  return (
    <div className="h-full overflow-y-auto overscroll-contain pb-24">
      <div className="flex items-center justify-center px-4" style={{ paddingTop: 'calc(var(--sat) + 6px)' }}>
        <div className="w-[200px]">
          <Segmented dark options={[{ value: 'all', label: 'All' }, { value: 'missed', label: 'Missed' }]} value={filter} onChange={setFilter} />
        </div>
      </div>
      <h1 className="px-4 pt-2 text-[34px] font-bold tracking-tight text-white">Recents</h1>
      <div className="ml-2 mt-1 border-t border-white/10">
        {list.length === 0 && <div className="py-10 text-center text-white/50">No recents. Suspiciously quiet.</div>}
        {list.map((r) => <RecentRow key={r.id} r={r} />)}
      </div>
    </div>
  );
}

const LETTERS = '#ABCDEFGHIJKLMNOPQRSTUVWXYZ|'.split('');

function Contacts() {
  const [q, setQ] = useState('');
  const nav = useNav();
  const scroller = useRef<HTMLDivElement>(null);
  const sections = useMemo(() => {
    const filtered = CONTACTS.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name));
    const map = new Map<string, Contact[]>();
    for (const c of filtered) {
      const ch = c.name[0].toUpperCase();
      const key = /[A-Z]/.test(ch) ? ch : ch === '|' ? '|' : '#';
      map.set(key, [...(map.get(key) ?? []), c]);
    }
    return [...map.entries()].sort(([a], [b]) => LETTERS.indexOf(a) - LETTERS.indexOf(b));
  }, [q]);

  const jump = (clientY: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const i = Math.max(0, Math.min(LETTERS.length - 1, Math.floor(((clientY - r.top) / r.height) * LETTERS.length)));
    const target = scroller.current?.querySelector(`[data-letter="${CSS.escape(LETTERS[i])}"]`) as HTMLElement | null;
    if (target && scroller.current) {
      scroller.current.scrollTop = target.offsetTop - 4;
      haptics.tick();
    }
  };

  return (
    <div className="relative h-full">
      <div ref={scroller} className="h-full overflow-y-auto overscroll-contain pb-24">
        <LargeTitle left={<span>Lists</span>} right={<span className="text-[26px] leading-none">+</span>}>Contacts</LargeTitle>
        <div className="px-4 pb-2">
          <div className="flex items-center gap-1.5 rounded-[10px] bg-white/10 px-2 py-[7px] text-white/50">
            <Search size={16} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="w-full bg-transparent text-[17px] text-white outline-none placeholder:text-white/45" />
          </div>
        </div>
        <button className="flex w-full items-center gap-3 border-b border-white/10 px-4 py-3 text-left" onClick={() => useOs.getState().showToast('That is you. Probably.')}>
          <UserCircle2 size={58} className="text-white/40" strokeWidth={1} />
          <div>
            <div className="text-[20px] font-semibold text-white">You</div>
            <div className="text-[14px] text-white/50">My Card · |1 (555) 010-1010</div>
          </div>
        </button>
        {sections.map(([letter, list]) => (
          <div key={letter}>
            <div data-letter={letter} className="sticky top-0 z-[1] bg-[#1c1c1e] px-4 py-0.5 text-[15px] font-semibold text-white/60">{letter}</div>
            <div className="ml-4">
              {list.map((c) => (
                <button key={c.id} className="block w-full border-b border-white/10 py-[11px] pr-8 text-left text-[17px] text-white active:bg-white/5" onClick={() => nav.push(<ContactDetail contact={c} />)}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div
        className="absolute right-0.5 top-1/2 flex -translate-y-1/2 touch-none select-none flex-col items-center py-1 text-[11px] font-semibold"
        style={{ color: BLUE }}
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          jump(e.clientY, e.currentTarget);
        }}
        onPointerMove={(e) => e.buttons && jump(e.clientY, e.currentTarget)}
      >
        {LETTERS.map((l) => (
          <span key={l} className="px-1 leading-[15px]">{l}</span>
        ))}
      </div>
    </div>
  );
}

function ContactDetail({ contact }: { contact: Contact }) {
  const dial = usePhone((s) => s.dial);
  const favorites = usePhone((s) => s.favorites);
  const toggleFavorite = usePhone((s) => s.toggleFavorite);
  const fav = favorites.includes(contact.id);
  const toast = useOs((s) => s.showToast);
  return (
    <div className="flex h-full flex-col overflow-y-auto bg-black pb-20 text-white" style={{ paddingTop: 'var(--sat)' }}>
      <NavHeader dark backLabel="Contacts" right={<span style={{ color: BLUE }}>Edit</span>} />
      <div className="flex flex-col items-center px-4">
        <Monogram name={contact.name} seed={contact.id} size={104} />
        <div className="mt-3 text-center text-[28px] font-semibold">{contact.name}</div>
        <div className="mt-4 grid w-full grid-cols-4 gap-2">
          {[
            { icon: <MessageCircle size={20} />, label: 'message', on: () => toast('Message sent to the thidroom') },
            { icon: <Phone size={20} />, label: 'call', on: () => dial(contact) },
            { icon: <Video size={20} />, label: 'video', on: () => toast('Video is pord-only today') },
            { icon: <Mail size={20} />, label: 'mail', on: () => toast('Mail delivered at Trian') },
          ].map((b) => (
            <button key={b.label} onClick={b.on} className="flex flex-col items-center gap-1 rounded-xl bg-[#1c1c1e] py-2.5 text-[12px]" style={{ color: BLUE }}>
              {b.icon}
              {b.label}
            </button>
          ))}
        </div>
        <div className="mt-4 w-full overflow-hidden rounded-xl bg-[#1c1c1e] text-[15px]">
          {nameParts(contact.name).map(([k, v], i) => (
            <div key={k} className={`flex justify-between px-4 py-2 ${i ? 'border-t border-white/10' : ''}`}>
              <span className="text-white/50">{k}</span>
              <span className={k === 'Mixel name' ? 'text-pord' : ''}>{v}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 w-full rounded-xl bg-[#1c1c1e] px-4 py-2.5">
          <div className="text-[14px]">{contact.label}</div>
          <button className="text-[17px]" style={{ color: BLUE }} onClick={() => dial(contact)}>{contact.number}</button>
        </div>
        <div className="mt-4 w-full overflow-hidden rounded-xl bg-[#1c1c1e] text-[17px]">
          <button className="block w-full border-b border-white/10 px-4 py-3 text-left" style={{ color: BLUE }} onClick={() => toggleFavorite(contact.id)}>
            {fav ? 'Remove from Favourites' : 'Add to Favourites'}
          </button>
          <button
            className="block w-full px-4 py-3 text-left text-pord"
            onClick={() => {
              haptics.plecc();
              usePhone.getState().addRecent({ name: contact.name, number: contact.number, kind: 'sicnorped', contactId: contact.id, note: 'pre-emptively' });
              toast(rand.pick([`${contact.name} has been pre-emptively sicnorped`, `${contact.name} now only calls during Trian`, `${contact.name} is now pord`]));
            }}
          >
            Sicnorp this Contact
          </button>
        </div>
      </div>
    </div>
  );
}

function Keypad() {
  const [num, setNum] = useState('');
  const dial = usePhone((s) => s.dial);
  const keys: [string, string][] = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['|', 'PLECC']];
  const press = (d: string) => {
    keyTone(d);
    haptics.tap();
    setNum((n) => (n + d).slice(0, 18));
  };
  const longZero = useRef<number | null>(null);
  return (
    <div className="flex h-full flex-col items-center" style={{ paddingTop: 'calc(var(--sat) + 40px)', paddingBottom: 96 }}>
      <div className="tabular flex h-16 items-center px-6 text-center text-[36px] text-white">{num}</div>
      <div className="h-6 text-[15px]" style={{ color: BLUE }}>{num && !num.includes('|') ? 'Add Number' : num ? 'Pleccative number detected' : ''}</div>
      <div className="mt-auto grid grid-cols-3 gap-x-7 gap-y-[14px]">
        {keys.map(([d, l]) => (
          <button
            key={d}
            onPointerDown={() => {
              if (d === '0') longZero.current = window.setTimeout(() => { setNum((n) => n + '+'); longZero.current = null; }, 500);
            }}
            onPointerUp={() => {
              if (d === '0') {
                if (longZero.current) {
                  window.clearTimeout(longZero.current);
                  longZero.current = null;
                  press('0');
                }
              } else press(d);
            }}
            className={`flex h-[78px] w-[78px] flex-col items-center justify-center rounded-full text-white active:bg-white/40 ${d === '|' ? 'bg-plecc/50' : 'bg-[#333]'}`}
          >
            <span className="text-[36px] font-normal leading-none">{d}</span>
            {l && <span className="text-[10px] font-bold tracking-[0.18em]">{l}</span>}
          </button>
        ))}
        <span />
        <motion.button whileTap={{ scale: 0.92 }} aria-label="Call" onClick={() => num && dial(num)} className="flex h-[78px] w-[78px] items-center justify-center rounded-full bg-[#34C759]">
          <Phone size={34} fill="#fff" stroke="none" />
        </motion.button>
        <button aria-label="Delete" className={`flex h-[78px] w-[78px] items-center justify-center text-white/80 ${num ? '' : 'invisible'}`} onClick={() => setNum((n) => n.slice(0, -1))}>
          <Delete size={28} />
        </button>
      </div>
    </div>
  );
}

const MIDDLE = ['Pord', 'Trian', 'Bonk', 'Gop', 'Clorp', 'Vorp', 'Plim'];
const MIXEL = ['Splorch', 'Knútil', 'Gwoop', 'Yurrr', 'Glimth', 'Windershlorb', 'Picfasd', 'Shnoberglob', 'Frald', 'Glorbell'];

/** First, middle, last and mixel name. The mixel name is the third kind of name, between middle and last. */
function nameParts(full: string): [string, string][] {
  const parts = full.replace(/\(.*?\)/g, '').trim().split(/\s+/);
  const h = hashString(full);
  return [
    ['First name', parts[0] ?? full],
    ['Middle name', MIDDLE[h % MIDDLE.length]],
    ['Mixel name', MIXEL[(h >> 3) % MIXEL.length]],
    ['Last name', parts.length > 1 ? parts.slice(1).join(' ') : '—'],
  ];
}

function Voicemail() {
  const [playing, setPlaying] = useState<number | null>(null);
  /** Play, pause, or prunzk: the third one plays it backwards, higher, and for slightly too long. */
  const [prunzk, setPrunzk] = useState(false);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (playing == null) return;
    const vm = VOICEMAILS[playing];
    setProgress(prunzk ? 1 : 0);
    const start = Date.now();
    const t = window.setInterval(() => {
      const p = (Date.now() - start) / 1000 / Math.min(vm.duration, 8);
      if (p >= (prunzk ? 1.15 : 1)) {
        setPlaying(null);
        setPrunzk(false);
        return;
      }
      setProgress(prunzk ? Math.max(0, 1 - p) : p);
      if (Math.random() < 0.5) babble((vm.from === 'The Bonk' ? 0.6 : 1) * (prunzk ? 1.7 : 1), 3);
    }, 450);
    return () => window.clearInterval(t);
  }, [playing, prunzk]);
  return (
    <div className="h-full overflow-y-auto overscroll-contain pb-24">
      <LargeTitle right={<span>Greeting</span>}>Voicemail</LargeTitle>
      <div className="ml-4 border-t border-white/10">
        {VOICEMAILS.map((v, i) => (
          <div key={i} className="border-b border-white/10 py-3 pr-4">
            <div className="flex items-center justify-between">
              <span className="text-[17px] font-semibold text-white">{v.from}</span>
              <span className="text-[14px] text-white/50">{['Today', 'Yesterday', 'Monday', 'Sunday', 'Trian', 'Last week'][i]}</span>
            </div>
            <div className="mt-1 text-[14px] leading-snug text-white/70">
              <span className="mr-1 text-[11px] font-bold uppercase text-white/40">Transcription</span>“{v.text}”
            </div>
            <div className="mt-2 flex items-center gap-3">
              <button aria-label={playing === i && !prunzk ? 'Pause' : 'Play'} onClick={() => { setPrunzk(false); setPlaying(playing === i && !prunzk ? null : i); }} className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: BLUE }}>
                {playing === i && !prunzk ? <Pause size={15} fill="#fff" stroke="none" /> : <Play size={15} fill="#fff" stroke="none" className="ml-0.5" />}
              </button>
              <button aria-label="Prunzk" onClick={() => { setPrunzk(true); setPlaying(playing === i && prunzk ? null : i); }} className="flex h-8 items-center justify-center rounded-full bg-plecc px-2.5 text-[12px] font-bold text-white">
                prunzk
              </button>
              <div className="h-1 flex-1 overflow-hidden rounded bg-white/15">
                <div className="h-full bg-white/70" style={{ width: `${playing === i ? progress * 100 : 0}%` }} />
              </div>
              <span className="tabular text-[13px] text-white/50">0:{String(v.duration).padStart(2, '0')}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const TABS: { key: Tab; label: string; icon: (a: boolean) => ReactNode }[] = [
  { key: 'favorites', label: 'Favorites', icon: (a) => <Star size={24} fill={a ? 'currentColor' : 'none'} /> },
  { key: 'recents', label: 'Recents', icon: () => <Clock size={24} /> },
  { key: 'contacts', label: 'Contacts', icon: (a) => <UserCircle2 size={24} fill={a ? 'currentColor' : 'none'} stroke={a ? '#000' : 'currentColor'} /> },
  { key: 'keypad', label: 'Keypad', icon: () => <Grid3x3 size={24} /> },
  { key: 'voicemail', label: 'Voicemail', icon: () => <VoicemailIcon size={24} /> },
];

function PhoneRoot() {
  const [tab, setTab] = useState<Tab>('recents');
  const missed = usePhone((s) => s.recents.filter((r) => r.kind === 'missed').length);
  useEffect(() => {
    seedRecents();
    const d = useOs.getState().consumeDeepLink('phone');
    if (d?.target === 'recents') setTab('recents');
  }, []);
  return (
    <div className="absolute inset-0 flex flex-col bg-black">
      <div className="relative min-h-0 flex-1">
        {tab === 'favorites' && <Favorites />}
        {tab === 'recents' && <Recents />}
        {tab === 'contacts' && <Contacts />}
        {tab === 'keypad' && <Keypad />}
        {tab === 'voicemail' && <Voicemail />}
      </div>
      <nav className="material-dark absolute inset-x-0 bottom-0 flex justify-around border-t border-white/10 pt-1.5" style={{ paddingBottom: 'var(--sab)' }}>
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className="relative flex w-16 flex-col items-center gap-0.5 text-[10px] font-medium" style={{ color: tab === t.key ? BLUE : '#8e8e93' }}>
            {t.icon(tab === t.key)}
            {t.label}
            {t.key === 'recents' && missed > 0 && <span className="absolute -top-0.5 right-2 rounded-full bg-[#FF3B30] px-1.5 text-[11px] text-white">{missed}</span>}
          </button>
        ))}
      </nav>
    </div>
  );
}

export default function PhoneApp() {
  return <NavStack dark root={<PhoneRoot />} />;
}

