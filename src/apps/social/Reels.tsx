import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Heart, MessageCircle, MoreHorizontal, Music2, Send, Volume2, VolumeX } from 'lucide-react';
import { useSocial } from '../../store/social';
import { useOs } from '../../store/os';
import { Avatar } from '../../components/Avatar';
import { PleccGlyph } from '../../components/Glyphs';
import { Burst } from '../../components/Effects';
import { useNav } from '../../components/NavStack';
import { compactNumber } from '../../lib/time';
import { startLoop, sfx } from '../../lib/audio';
import { haptics } from '../../lib/haptics';
import { useStatusBarStyle } from '../../lib/useClock';
import { avatarUri } from '../../lib/art';
import type { Reel } from '../../data/types';
import { fmtPleccs, getUser, pleccCount, VerifiedBadge } from './shared';
import { ReelCanvas } from './ReelCanvas';
import { Profile } from './Profile';

function ReelView({ reel, active, muted, onToggleMute }: { reel: Reel; active: boolean; muted: boolean; onToggleMute: () => void }) {
  const user = getUser(reel.userId);
  const liked = useSocial((s) => !!s.liked[reel.id]);
  const plecced = useSocial((s) => !!s.plecced[reel.id]);
  const following = useSocial((s) => !!s.following[reel.userId]);
  const { toggleLike, togglePlecc, toggleFollow } = useSocial.getState();
  const nav = useNav();
  const [heart, setHeart] = useState(0);
  const [pord, setPord] = useState(0);
  const [muteFlash, setMuteFlash] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const taps = useRef<{ n: number; t: number | null }>({ n: 0, t: null });

  const onTap = () => {
    const tp = taps.current;
    tp.n += 1;
    if (tp.t) window.clearTimeout(tp.t);
    if (tp.n === 2) {
      if (!liked) toggleLike(reel.id, true);
      setHeart((h) => h + 1);
      sfx('pop');
    }
    if (tp.n === 3) {
      togglePlecc(reel.id, true);
      setPord((p) => p + 1);
      sfx('plecc');
      haptics.plecc();
    }
    tp.t = window.setTimeout(() => {
      if (tp.n === 1) {
        onToggleMute();
        setMuteFlash((m) => m + 1);
      }
      tp.n = 0;
      tp.t = null;
    }, 260);
  };

  return (
    <div className="relative h-full w-full shrink-0 snap-start snap-always overflow-hidden bg-black">
      <ReelCanvas seed={reel.seed} active={active} />
      <div className="absolute inset-0" onClick={onTap} />
      <Burst kind="heart" nonce={heart} />
      <Burst kind="pord" nonce={pord} />
      <AnimatePresence>
        {muteFlash > 0 && (
          <motion.div key={muteFlash} className="pointer-events-none absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: [0, 1, 1, 0], scale: 1 }} transition={{ duration: 0.9 }}>
            {muted ? <VolumeX size={28} /> : <Volume2 size={28} />}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent" />

      <div className="absolute right-2 flex flex-col items-center gap-4 text-white" style={{ bottom: 'calc(var(--sab) + 70px)' }}>
        <button aria-label="Like" className="flex flex-col items-center gap-1" onClick={() => toggleLike(reel.id)}>
          <Heart size={28} fill={liked ? '#FF3040' : 'none'} stroke={liked ? '#FF3040' : '#fff'} />
          <span className="text-[12px] font-semibold">{compactNumber(reel.likes + (liked ? 1 : 0))}</span>
        </button>
        <button aria-label="Comments" className="flex flex-col items-center gap-1" onClick={() => useOs.getState().showToast('Comments on reels are pord-only')}>
          <MessageCircle size={28} className="-scale-x-100" />
          <span className="text-[12px] font-semibold">{compactNumber(reel.comments)}</span>
        </button>
        <button aria-label="Share" className="flex flex-col items-center gap-1" onClick={() => useOs.getState().showToast('Sent to the thidroom')}>
          <Send size={26} />
          <span className="text-[12px] font-semibold">Share</span>
        </button>
        <button
          aria-label="Plecc"
          className={`flex flex-col items-center gap-1 ${plecced ? 'text-pord' : ''}`}
          onClick={() => {
            togglePlecc(reel.id);
            if (!plecced) {
              setPord((p) => p + 1);
              sfx('plecc');
            }
          }}
        >
          <PleccGlyph size={28} filled={plecced} />
          <span className="text-[12px] font-semibold">{fmtPleccs(pleccCount(reel.pleccs, plecced))}</span>
        </button>
        <button aria-label="More" onClick={() => useOs.getState().showToast('Options unavailable during Trian')}>
          <MoreHorizontal size={26} />
        </button>
        <img src={avatarUri(`audio-${reel.audio}`)} alt="" className={`h-8 w-8 rounded-lg border-2 border-white ${active ? 'animate-[spin_4s_linear_infinite]' : ''}`} />
      </div>

      <div className="absolute left-3 right-16 text-white" style={{ bottom: 'calc(var(--sab) + 64px)' }}>
        <div className="flex items-center gap-2">
          <button onClick={() => nav.push(<Profile userId={user.id} />)} className="flex items-center gap-2">
            <Avatar seed={user.avatarSeed} size={32} />
            <span className="text-[14px] font-semibold">{user.username}</span>
            {user.verified && <VerifiedBadge />}
          </button>
          <button className="rounded-lg border border-white/70 px-2.5 py-0.5 text-[13px] font-semibold" onClick={() => toggleFollow(user.id)}>
            {following ? 'Following' : 'Follow'}
          </button>
        </div>
        <button className={`mt-2 block text-left text-[14px] ${expanded ? '' : 'line-clamp-1'}`} onClick={() => setExpanded(!expanded)}>
          {reel.caption}
        </button>
        <div className="mt-2 flex w-[70%] items-center gap-1.5 overflow-hidden text-[13px]">
          <Music2 size={13} className="shrink-0" />
          <div className="overflow-hidden whitespace-nowrap">
            <div className={`inline-block ${active ? 'animate-marquee' : ''}`}>
              {reel.audio} · {user.username} &nbsp;&nbsp;&nbsp;&nbsp; {reel.audio} · {user.username} &nbsp;&nbsp;&nbsp;&nbsp;
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Reels() {
  const reels = useSocial((s) => s.reels);
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  useStatusBarStyle('light');

  useEffect(() => {
    if (muted || !reels[active]) return;
    return startLoop(reels[active].seed);
  }, [active, muted, reels]);

  return (
    <div className="relative h-full bg-black">
      <div
        className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto overscroll-contain"
        onScroll={(e) => {
          const el = e.currentTarget;
          const i = Math.round(el.scrollTop / el.clientHeight);
          if (i !== active) setActive(i);
        }}
      >
        {reels.map((r, i) => (
          <ReelView key={r.id} reel={r} active={i === active} muted={muted} onToggleMute={() => setMuted((m) => !m)} />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-4 text-white" style={{ paddingTop: 'calc(var(--sat) + 6px)' }}>
        <span className="text-[24px] font-bold">Reels</span>
        <Camera size={26} />
      </div>
    </div>
  );
}
