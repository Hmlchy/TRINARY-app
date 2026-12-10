/**
 * Full-screen stories. Tap right: next. Tap left: previous. Hold: pause. Swipe down: close.
 * Hidden middle zone: sicnorp, which does something different every time.
 */
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Heart, MoreHorizontal, Send, X } from 'lucide-react';
import { useSocial } from '../../store/social';
import { useOs } from '../../store/os';
import { Avatar } from '../../components/Avatar';
import { artUri } from '../../lib/art';
import { pickOutcome } from '../../lib/sicnorp';
import { sfx } from '../../lib/audio';
import { haptics } from '../../lib/haptics';
import { rand } from '../../lib/rng';
import { useStatusBarStyle } from '../../lib/useClock';
import { prefersReducedMotion } from '../../lib/frame';
import { BonkGlyph } from '../../components/Glyphs';
import { getUser } from './shared';

const FRAME_MS = 5000;
type Sic = 'green' | 'rotate' | 'reverse' | 'bonk' | 'jump' | 'bar' | 'dm' | 'motes';
const SICS: Sic[] = ['green', 'rotate', 'reverse', 'bonk', 'jump', 'bar', 'dm', 'motes'];

export function StoryViewer({ start, onClose }: { start: number; onClose: () => void }) {
  const groups = useSocial((s) => s.stories);
  const markSeen = useSocial((s) => s.markSeen);
  const [gi, setGi] = useState(start);
  const [fi, setFi] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [sic, setSic] = useState<Sic | null>(null);
  const [reply, setReply] = useState('');
  const [liked, setLiked] = useState(false);
  const pressAt = useRef(0);
  const moved = useRef(false);
  const startPt = useRef({ x: 0, y: 0 });
  useStatusBarStyle('light');

  const group = groups[gi];
  const frame = group?.frames[fi];
  const user = group ? getUser(group.userId) : null;

  useEffect(() => {
    if (group) markSeen(group.userId);
  }, [group, markSeen]);

  const next = () => {
    setSic((s) => (s === 'jump' ? null : s));
    if (!group) return onClose();
    if (fi < group.frames.length - 1) setFi(fi + 1);
    else if (gi < groups.length - 1) {
      setGi(gi + 1);
      setFi(0);
    } else onClose();
    setProgress(0);
  };
  const prev = () => {
    if (fi > 0) setFi(fi - 1);
    else if (gi > 0) {
      setGi(gi - 1);
      setFi(0);
    }
    setProgress(0);
  };

  // Progress timer
  const nextRef = useRef(next);
  nextRef.current = next;
  useEffect(() => {
    if (paused || reply) return;
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = t - last;
      last = t;
      setProgress((p) => {
        const dir = sic === 'reverse' ? -1 : 1;
        const np = p + (dir * dt) / FRAME_MS;
        if (np >= 1) {
          window.setTimeout(() => nextRef.current(), 0);
          return 1;
        }
        if (np <= 0 && dir < 0) {
          window.setTimeout(() => nextRef.current(), 0);
          return 0;
        }
        return np;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, reply, gi, fi, sic]);

  // Reset sicnorp effects when the frame changes
  useEffect(() => {
    setSic(null);
    setLiked(false);
  }, [gi, fi]);

  const doSicnorp = () => {
    const s = pickOutcome('story', SICS);
    sfx('sicnorp');
    haptics.plecc();
    setSic(s);
    if (s === 'reverse') setProgress((p) => Math.max(p, 0.6));
    if (s === 'jump') {
      setGi(rand.int(0, groups.length - 1));
      setFi(0);
      setProgress(0);
      useOs.getState().showToast('Sicnorped to a random story');
    }
    if (s === 'dm' && user) useOs.getState().showToast(`Sent "sicnorp" to ${user.username}`);
  };

  const onDown = (e: React.PointerEvent) => {
    pressAt.current = performance.now();
    moved.current = false;
    startPt.current = { x: e.clientX, y: e.clientY };
    window.setTimeout(() => {
      if (pressAt.current && performance.now() - pressAt.current >= 190) setPaused(true);
    }, 200);
  };
  const onUp = (e: React.PointerEvent) => {
    const held = performance.now() - pressAt.current;
    pressAt.current = 0;
    setPaused(false);
    if (moved.current || held > 220) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    if (x < 0.32) prev();
    else if (x > 0.4 && x < 0.6) doSicnorp();
    else next();
  };
  const onMove = (e: React.PointerEvent) => {
    if (Math.hypot(e.clientX - startPt.current.x, e.clientY - startPt.current.y) > 12) moved.current = true;
  };

  if (!group || !frame || !user) return null;
  const imgSeed = sic === 'bonk' ? `bonk-story-${frame.id}` : frame.seed;

  return (
    <motion.div
      className="absolute inset-0 z-[60] bg-black"
      initial={{ y: '100%', opacity: 0.6 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0.4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 34 }}
      drag="y"
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.7 }}
      onDragEnd={(_, i) => {
        if (i.offset.y > 120 || i.velocity.y > 600) onClose();
      }}
    >
      <div className="absolute inset-x-0 bottom-0 overflow-hidden rounded-b-xl" style={{ top: 'var(--sat)', bottom: 'calc(var(--sab) + 56px)' }}>
        <motion.div
          className="absolute inset-0"
          animate={{ rotate: sic === 'rotate' ? 120 : 0, scale: sic === 'rotate' ? 0.7 : 1 }}
          transition={{ type: 'spring', stiffness: 140, damping: 14 }}
          style={{ filter: sic === 'green' ? 'sepia(1) hue-rotate(60deg) saturate(4)' : undefined }}
        >
          <img src={artUri(imgSeed, 390, 693, sic === 'bonk' ? 9 : undefined)} alt="" draggable={false} className="h-full w-full object-cover" />
          {frame.text && (
            <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center">
              <span className="rounded-lg bg-white px-3 py-1.5 text-[22px] font-bold text-black shadow-lg">{frame.text}</span>
            </div>
          )}
        </motion.div>
        {sic === 'bar' && (
          <motion.div initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-[80%] w-8 rounded-full bg-plecc shadow-[0_0_40px_#9B5CFF]" />
          </motion.div>
        )}
        {sic === 'bonk' && (
          <motion.div initial={{ y: 200, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="pointer-events-none absolute inset-0 flex items-center justify-center text-[#FFF6C8]">
            <BonkGlyph size={140} fill="#FFF6C8" />
          </motion.div>
        )}
        {sic === 'motes' && !prefersReducedMotion() && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {Array.from({ length: 24 }, (_, i) => (
              <motion.span
                key={i}
                className="absolute h-3 w-3 rounded-full bg-pord shadow-[0_0_12px_#2EE06F]"
                style={{ top: `${(i * 37) % 100}%` }}
                initial={{ x: -40 }}
                animate={{ x: 460 }}
                transition={{ duration: 2 + (i % 5) * 0.4, delay: (i % 7) * 0.12, repeat: Infinity }}
              />
            ))}
          </div>
        )}

        <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/45 to-transparent px-2 pb-6 pt-2">
          <div className="flex gap-1">
            {group.frames.map((f, i) => (
              <div key={f.id} className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/35">
                <div className={`h-full ${sic === 'reverse' && i === fi ? 'bg-pord' : 'bg-white'}`} style={{ width: `${i < fi ? 100 : i === fi ? progress * 100 : 0}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2 text-white">
            <Avatar seed={user.avatarSeed} size={32} />
            <span className="text-[14px] font-semibold">{user.username}</span>
            <span className="text-[14px] text-white/70">{(fi + 1) * 3}h</span>
            <button aria-label="More" className="ml-auto p-1" onClick={() => useOs.getState().showToast('Story options are pord today')}>
              <MoreHorizontal size={22} />
            </button>
            <button aria-label="Close" className="p-1" onClick={onClose}>
              <X size={26} />
            </button>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 top-[70px]" onPointerDown={onDown} onPointerUp={onUp} onPointerMove={onMove} onPointerCancel={() => { pressAt.current = 0; setPaused(false); }} />

        <AnimatePresence>
          {sic && (
            <motion.div key={sic} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-[12px] font-semibold text-pord">
              sicnorped
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="absolute inset-x-0 flex items-center gap-3 px-3" style={{ bottom: 'calc(var(--sab) + 6px)' }}>
        <input
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && reply.trim()) {
              useOs.getState().showToast(`Reply sent to ${user.username}`);
              setReply('');
            }
          }}
          placeholder="Send message"
          className="h-11 flex-1 rounded-full border border-white/50 bg-transparent px-4 text-white outline-none placeholder:text-white/80"
        />
        <button aria-label="Like story" onClick={() => { setLiked(!liked); haptics.tap(); }}>
          <Heart size={27} className="text-white" fill={liked ? '#FF3040' : 'none'} stroke={liked ? '#FF3040' : '#fff'} />
        </button>
        <button
          aria-label="Send"
          onClick={() => {
            useOs.getState().showToast(reply.trim() ? `Reply sent to ${user.username}` : 'Shared to the thidroom');
            setReply('');
          }}
        >
          <Send size={25} className="text-white" />
        </button>
      </div>
    </motion.div>
  );
}
