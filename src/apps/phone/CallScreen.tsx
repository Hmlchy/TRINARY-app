/** Full-screen call UI: incoming (unlocked or locked), forwarding, in-call and split. Shown over any app. */
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AlarmClock, ChevronDown, Grid3x3, MessageCircle, Mic, MicOff, Phone, PhoneOff, UserPlus, Video, Volume2 } from 'lucide-react';
import { usePhone, type Call } from '../../store/phone';
import { useOs } from '../../store/os';
import { sicnorpCall } from './sicnorpCall';
import { SicnorpGlyph } from '../../components/Glyphs';
import { posterUri } from './common';
import { callTimer } from '../../lib/time';
import { babble, keyTone } from '../../lib/audio';
import { haptics } from '../../lib/haptics';
import { rand } from '../../lib/rng';
import { CALLER_LINES } from '../../data/contacts';
import { useClock } from '../../lib/useClock';
import { BottomSheet } from '../../components/BottomSheet';

const SICNORP_BG = 'linear-gradient(135deg,#2EE06F 0%,#9B5CFF 100%)';

function Poster({ call }: { call: Call }) {
  return (
    <>
      <img src={posterUri(call.posterSeed)} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl" draggable={false} />
      <div className="absolute inset-0 bg-black/45" />
      {call.pord && <div className="absolute inset-0 bg-pord/35 mix-blend-color" />}
      {call.pord && <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(46,224,111,.35),transparent_70%)]" />}
    </>
  );
}

function RoundButton({ children, label, bg, onClick, pulse, size = 76 }: { children: ReactNode; label: string; bg: string; onClick: () => void; pulse?: boolean; size?: number }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <motion.button
        whileTap={{ scale: 0.9 }}
        aria-label={label}
        onClick={() => {
          haptics.tap();
          onClick();
        }}
        className={`relative isolate flex items-center justify-center rounded-full text-white ${pulse ? 'ring-pulse' : ''}`}
        style={{ width: size, height: size, background: bg }}
      >
        {children}
      </motion.button>
      <span className="text-[14px] text-white">{label}</span>
    </div>
  );
}

function SlideTrack({ label, knob, onComplete, height = 74, knobBg }: { label: string; knob: ReactNode; onComplete: () => void; height?: number; knobBg: string }) {
  const x = useMotionValue(0);
  const width = 300;
  const k = height - 10;
  const max = width - k - 10;
  const fade = useTransform(x, [0, max * 0.6], [1, 0]);
  return (
    <div className="material relative mx-auto overflow-hidden rounded-full" style={{ width, height }}>
      <motion.span className="absolute inset-0 flex items-center justify-center pl-12 text-[19px] font-medium text-white/85" style={{ opacity: fade }}>
        {label}
      </motion.span>
      <motion.div
        className="absolute left-[5px] top-[5px] flex cursor-grab items-center justify-center rounded-full text-white shadow-lg active:cursor-grabbing"
        style={{ x, width: k, height: k, background: knobBg }}
        drag="x"
        dragConstraints={{ left: 0, right: max }}
        dragElastic={0.02}
        dragMomentum={false}
        onDragEnd={() => {
          if (x.get() > max * 0.82) {
            haptics.success();
            onComplete();
          } else animate(x, 0, { type: 'spring', stiffness: 500, damping: 30 });
        }}
      >
        {knob}
      </motion.div>
    </div>
  );
}

const QUICK_REPLIES = ["Sorry, I'm in the thidroom.", 'Can I call you after Trian?', "It's too pord to talk.", 'Sicnorp.'];

function Incoming({ call }: { call: Call }) {
  const locked = useOs((s) => s.locked);
  const phone = usePhone();
  const [msgOpen, setMsgOpen] = useState(false);
  return (
    <div className="relative flex h-full flex-col items-center px-6 text-white" style={{ paddingTop: 'calc(var(--sat) + 36px)', paddingBottom: 'calc(var(--sab) + 30px)' }}>
      <div className="text-[15px] text-white/70">{call.fromSelf ? 'returned sicnorp' : 'incoming call'}</div>
      <motion.div key={call.name} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-1 text-center text-[54px] font-extrabold leading-[1.02] tracking-tight" style={{ textWrap: 'balance' }}>
        {call.name}
      </motion.div>
      <div className="mt-1 text-[17px] text-white/75">{call.label}</div>

      <div className="mt-auto w-full">
        <div className="mb-10 flex justify-between px-6">
          <button
            className="flex flex-col items-center gap-1.5 text-[13px]"
            onClick={() => {
              useOs.getState().showToast("I'll remind you at Trian");
              phone.decline();
            }}
          >
            <span className="material flex h-11 w-11 items-center justify-center rounded-full"><AlarmClock size={20} /></span>
            Remind Me
          </button>
          <button className="flex flex-col items-center gap-1.5 text-[13px]" onClick={() => setMsgOpen(true)}>
            <span className="material flex h-11 w-11 items-center justify-center rounded-full"><MessageCircle size={20} /></span>
            Message
          </button>
        </div>
        {locked ? (
          <div className="flex flex-col gap-4">
            <SlideTrack label="slide to sicnorp" height={56} knobBg={SICNORP_BG} knob={<SicnorpGlyph size={24} />} onComplete={() => sicnorpCall()} />
            <SlideTrack label="slide to answer" knobBg="#34C759" knob={<Phone size={28} fill="#fff" stroke="none" />} onComplete={() => phone.accept()} />
          </div>
        ) : (
          <div className="flex items-start justify-between px-1">
            <RoundButton label="Decline" bg="#FF3B30" onClick={phone.decline}>
              <PhoneOff size={32} fill="#fff" stroke="none" />
            </RoundButton>
            <RoundButton label="Sicnorp" bg={SICNORP_BG} onClick={() => sicnorpCall()}>
              <SicnorpGlyph size={36} strokeWidth={2.2} />
            </RoundButton>
            <RoundButton label="Accept" bg="#34C759" onClick={() => phone.accept()} pulse>
              <Phone size={32} fill="#fff" stroke="none" />
            </RoundButton>
          </div>
        )}
      </div>
      <BottomSheet open={msgOpen} onClose={() => setMsgOpen(false)} dark height="44%" title="Reply with message">
        {QUICK_REPLIES.map((r) => (
          <button
            key={r}
            className="block w-full border-b border-white/10 px-5 py-3.5 text-left text-[17px] active:bg-white/10"
            onClick={() => {
              setMsgOpen(false);
              phone.decline();
              useOs.getState().showToast('Message sent');
            }}
          >
            {r}
          </button>
        ))}
      </BottomSheet>
    </div>
  );
}

function Forwarding({ call }: { call: Call }) {
  return (
    <div className="relative flex h-full flex-col items-center justify-center bg-gradient-to-b from-[#0E5F3A] to-[#2EE06F] px-8 text-center text-white">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 3, ease: 'linear' }}>
        <SicnorpGlyph size={72} />
      </motion.div>
      <div className="mt-6 text-[28px] font-bold">Forwarding to Trian…</div>
      <div className="mt-2 text-[16px] text-white/85">{call.name} will be connected at 3 pm, 36-hour time.</div>
    </div>
  );
}

function Keypad({ onClose }: { onClose: () => void }) {
  const [typed, setTyped] = useState('');
  const keys: [string, string][] = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['|', 'PLECC']];
  return (
    <motion.div className="absolute inset-0 z-10 flex flex-col items-center bg-black/55 px-10 backdrop-blur-xl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ paddingTop: 'calc(var(--sat) + 40px)', paddingBottom: 'calc(var(--sab) + 24px)' }}>
      <div className="tabular h-12 text-[34px] text-white">{typed}</div>
      <div className="mt-4 grid grid-cols-3 gap-x-6 gap-y-4">
        {keys.map(([d, l]) => (
          <button
            key={d}
            onClick={() => {
              keyTone(d);
              haptics.tap();
              setTyped((t) => (t + d).slice(-16));
              if (d === '|') useOs.getState().showToast('You pressed the third key. The line feels greener.');
            }}
            className={`flex h-[78px] w-[78px] flex-col items-center justify-center rounded-full text-white active:bg-white/50 ${d === '|' ? 'bg-plecc/60' : 'bg-white/20'}`}
          >
            <span className="text-[34px] leading-none">{d}</span>
            {l && <span className="text-[10px] font-bold tracking-[0.15em]">{l}</span>}
          </button>
        ))}
      </div>
      <div className="mt-auto flex w-full items-center justify-between">
        <span className="w-16" />
        <button className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-[#FF3B30]" onClick={() => usePhone.getState().hangup()} aria-label="End call">
          <PhoneOff size={32} fill="#fff" stroke="none" />
        </button>
        <button className="w-16 text-[17px] text-white" onClick={onClose}>
          Hide
        </button>
      </div>
    </motion.div>
  );
}

function useSubtitles(call: Call) {
  const [line, setLine] = useState<string | null>(null);
  useEffect(() => {
    if (call.phase !== 'active') return;
    let i = rand.int(0, CALLER_LINES.length - 1);
    const say = () => {
      i = (i + 1) % CALLER_LINES.length;
      setLine(CALLER_LINES[i]);
      babble(usePhone.getState().call?.pord ? 1.7 : 1, rand.int(4, 8));
    };
    const first = window.setTimeout(say, 900);
    const t = window.setInterval(say, 3400);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
    };
  }, [call.phase, call.id]);
  return line;
}

function CtlButton({ icon, label, active, onClick, danger, special }: { icon: ReactNode; label: string; active?: boolean; onClick: () => void; danger?: boolean; special?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <motion.button
        whileTap={{ scale: 0.92 }}
        aria-label={label}
        aria-pressed={active}
        onClick={() => {
          haptics.tap();
          onClick();
        }}
        className={`flex h-[76px] w-[76px] items-center justify-center rounded-full ${danger ? 'bg-[#FF3B30] text-white' : active ? 'bg-white text-black' : 'material text-white'}`}
        style={special && !active ? { background: SICNORP_BG } : undefined}
      >
        {icon}
      </motion.button>
      <span className="text-[13px] text-white">{label}</span>
    </div>
  );
}

function InCall({ call }: { call: Call }) {
  const phone = usePhone();
  const now = useClock(1000);
  const line = useSubtitles(call);
  const secs = call.startedAt ? Math.max(0, Math.floor((now.getTime() - call.startedAt) / 1000)) : 0;
  const status = call.phase === 'outgoing' ? 'calling…' : callTimer(secs, call.trian);
  return (
    <div className="relative flex h-full flex-col items-center px-8 text-white" style={{ paddingTop: 'calc(var(--sat) + 14px)', paddingBottom: 'calc(var(--sab) + 26px)' }}>
      <button className="absolute left-4 rounded-full p-2 active:opacity-50" style={{ top: 'calc(var(--sat) + 4px)' }} aria-label="Minimise call" onClick={() => phone.patch({ minimized: true })}>
        <ChevronDown size={26} />
      </button>
      <div className={`mt-6 text-center text-[34px] font-bold leading-tight ${call.pord ? 'text-pord' : ''}`}>{call.name}</div>
      <div className={`tabular mt-1 text-[17px] ${call.trian ? 'text-pord' : 'text-white/75'}`}>{status}</div>
      {call.pord && <div className="mt-2 rounded-full bg-pord/25 px-3 py-0.5 text-[13px] font-semibold text-pord">pord call · voice shifted</div>}

      <div className="mt-6 flex min-h-[84px] w-full items-center justify-center">
        <AnimatePresence mode="wait">
          {line && call.phase === 'active' && (
            <motion.div key={line} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="material max-w-[300px] rounded-2xl px-4 py-2.5 text-center text-[16px] leading-snug">
              <span className="mr-1 text-[11px] font-bold uppercase tracking-wide text-white/55">{call.name.split(' ')[0]}:</span> {line}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-auto grid grid-cols-3 gap-x-6 gap-y-5">
        <CtlButton
          icon={<Volume2 size={30} />}
          label={call.knutil ? 'knútil' : call.speaker ? 'loud' : 'speaker'}
          active={call.speaker || !!call.knutil}
          onClick={() => {
            // quiet → loud → knútil → quiet
            if (call.knutil) phone.patch({ knutil: false, speaker: false });
            else if (call.speaker) phone.patch({ speaker: false, knutil: true });
            else phone.patch({ speaker: true });
          }}
        />
        <CtlButton icon={<Video size={30} />} label="FaceTime" onClick={() => useOs.getState().showToast('FaceTime is not available on a pord line')} />
        <CtlButton icon={call.muted ? <MicOff size={30} /> : <Mic size={30} />} label="mute" active={call.muted} onClick={() => phone.patch({ muted: !call.muted })} />
        <CtlButton icon={<UserPlus size={30} />} label="add" onClick={() => useOs.getState().showToast('Adding a third caller… it is The Bonk. Declined.')} />
        <CtlButton icon={<PhoneOff size={32} fill="#fff" stroke="none" />} label="end" danger onClick={() => phone.hangup()} />
        <CtlButton icon={<Grid3x3 size={30} />} label="keypad" onClick={() => phone.patch({ keypad: true })} />
      </div>
      <div className="mt-5">
        <CtlButton
          icon={<SicnorpGlyph size={32} />}
          label={call.trian ? 'trian time' : 'sicnorp'}
          active={call.trian}
          special
          onClick={() => {
            phone.patch({ trian: !call.trian });
            useOs.getState().showToast(call.trian ? 'Back to 24-hour time' : 'Timer now counts in Trian time');
          }}
        />
      </div>
      <AnimatePresence>{call.keypad && <Keypad onClose={() => phone.patch({ keypad: false })} />}</AnimatePresence>
    </div>
  );
}

function Split({ call }: { call: Call }) {
  const [alive, setAlive] = useState([true, true, true]);
  const now = useClock(1000);
  const names = useMemo(() => [call.name, `${call.name} (again)`, `${call.name} (third)`], [call.name]);
  useEffect(() => {
    if (alive.every((a) => !a)) usePhone.getState().endSicnorped('split into three, all ended');
  }, [alive]);
  const secs = call.startedAt ? Math.floor((now.getTime() - call.startedAt) / 1000) : 0;
  return (
    <div className="relative flex h-full flex-col gap-3 px-4" style={{ paddingTop: 'calc(var(--sat) + 16px)', paddingBottom: 'calc(var(--sab) + 16px)' }}>
      <div className="text-center text-[14px] font-semibold uppercase tracking-widest text-white/70">call split into three</div>
      {names.map((n, i) => (
        <AnimatePresence key={i}>
          {alive[i] && (
            <motion.div
              initial={{ opacity: 0, x: (i - 1) * 60, rotate: (i - 1) * 6 }}
              animate={{ opacity: 1, x: 0, rotate: (i - 1) * 1.5 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="material flex flex-1 flex-col justify-between rounded-3xl p-4 text-white"
              style={{ background: i === 1 ? 'rgba(155,92,255,.35)' : i === 2 ? 'rgba(46,224,111,.3)' : undefined }}
            >
              <div>
                <div className="text-[22px] font-bold">{n}</div>
                <div className="tabular text-[14px] text-white/70">{callTimer(secs * (i + 1), i === 2)}</div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[14px] italic text-white/80">“{CALLER_LINES[(secs + i * 3) % CALLER_LINES.length]}”</span>
                <button className="ml-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FF3B30]" aria-label={`End window ${i + 1}`} onClick={() => setAlive((a) => a.map((v, j) => (j === i ? false : v)))}>
                  <PhoneOff size={22} fill="#fff" stroke="none" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      ))}
    </div>
  );
}

export function CallLayer() {
  const call = usePhone((s) => s.call);
  const visible = call && !call.minimized;
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="call"
          className="absolute inset-0 z-[70] overflow-hidden bg-black"
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.28 }}
        >
          <Poster call={call} />
          {call.forwarding ? <Forwarding call={call} /> : call.phase === 'incoming' ? <Incoming call={call} /> : call.split ? <Split call={call} /> : <InCall call={call} />}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
