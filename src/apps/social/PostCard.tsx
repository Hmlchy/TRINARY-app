/** A Pordgram post. Double-tap likes, triple-tap pleccs, long-press peeks. */
import { motion, AnimatePresence } from 'framer-motion';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bookmark, Heart, MessageCircle, MoreHorizontal, Send } from 'lucide-react';
import type { Post } from '../../data/types';
import { useSocial } from '../../store/social';
import { useOs } from '../../store/os';
import { Avatar } from '../../components/Avatar';
import { Burst } from '../../components/Effects';
import { BonkGlyph, PleccGlyph } from '../../components/Glyphs';
import { artUri } from '../../lib/art';
import { compactNumber, timeAgo } from '../../lib/time';
import { haptics } from '../../lib/haptics';
import { sfx } from '../../lib/audio';
import { pickOutcome } from '../../lib/sicnorp';
import { rand } from '../../lib/rng';
import { overlayRoot } from '../../lib/frame';
import { useNav } from '../../components/NavStack';
import { fmtPleccs, pleccCount, TempChip, useSocialUI, useUser, VerifiedBadge } from './shared';
import { Profile } from './Profile';
import { BottomSheet } from '../../components/BottomSheet';

type Effect = 'tint' | 'spin' | 'wobble' | 'count' | 'toast' | 'bonk' | 'thidlow';
const EFFECTS: Effect[] = ['tint', 'spin', 'wobble', 'count', 'toast', 'bonk', 'thidlow'];
const PLECC_TOASTS = ['This post has been moved to the thidroom', 'Pleccated. The author has been informed. Sort of.', 'Your plecc was counted three times', 'Plecc received. Do not ask what it does.'];

export function MediaCarousel({ post, onTap, onLongPress, effect }: { post: Post; onTap?: (count: number) => void; onLongPress?: (on: boolean) => void; effect?: Effect | null }) {
  const [index, setIndex] = useState(0);
  const taps = useRef<{ n: number; t: number | null }>({ n: 0, t: null });
  const press = useRef<{ timer: number | null; fired: boolean; x: number; y: number }>({ timer: null, fired: false, x: 0, y: 0 });
  const multi = post.images.length > 1;

  const onClick = () => {
    if (press.current.fired) {
      press.current.fired = false;
      return;
    }
    const tp = taps.current;
    tp.n += 1;
    if (tp.n >= 2) onTap?.(tp.n);
    if (tp.t) window.clearTimeout(tp.t);
    tp.t = window.setTimeout(() => {
      tp.n = 0;
      tp.t = null;
    }, 320);
  };

  return (
    <div className="relative">
      <div
        className="no-scrollbar flex aspect-[4/5] w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain bg-neutral-100"
        style={{
          filter: effect === 'tint' ? 'sepia(1) hue-rotate(70deg) saturate(3)' : undefined,
          transform: effect === 'spin' ? 'rotate(120deg) scale(.6)' : undefined,
          transition: 'filter .4s, transform .6s cubic-bezier(.3,1.4,.5,1)',
        }}
        onClick={onClick}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        onPointerDown={(e) => {
          press.current.x = e.clientX;
          press.current.y = e.clientY;
          press.current.timer = window.setTimeout(() => {
            press.current.fired = true;
            haptics.heavy();
            onLongPress?.(true);
          }, 450);
        }}
        onPointerMove={(e) => {
          if (press.current.timer && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 10) {
            window.clearTimeout(press.current.timer);
            press.current.timer = null;
          }
        }}
        onPointerUp={() => {
          if (press.current.timer) window.clearTimeout(press.current.timer);
          press.current.timer = null;
          if (press.current.fired) onLongPress?.(false);
        }}
        onPointerCancel={() => {
          if (press.current.timer) window.clearTimeout(press.current.timer);
          press.current.timer = null;
          if (press.current.fired) {
            press.current.fired = false;
            onLongPress?.(false);
          }
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {post.images.map((seed, i) => (
          <img key={seed} src={artUri(seed)} alt={`Post image ${i + 1}`} loading={i === 0 ? 'lazy' : 'lazy'} decoding="async" draggable={false} className="h-full w-full shrink-0 snap-center object-cover" />
        ))}
      </div>
      {multi && (
        <div className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-[12px] font-semibold text-white">
          {index + 1}/{post.images.length}
        </div>
      )}
      {multi && (
        <div className="pointer-events-none absolute -bottom-[26px] left-1/2 flex -translate-x-1/2 gap-1">
          {post.images.map((_, i) => (
            <span key={i} className={`h-[6px] w-[6px] rounded-full ${i === index ? 'bg-ig-blue' : 'bg-black/20'}`} />
          ))}
        </div>
      )}
    </div>
  );
}

function Peek({ post, open }: { post: Post; open: boolean }) {
  const user = useUser(post.userId);
  const root = overlayRoot();
  if (!root) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div initial={{ scale: 0.85 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="w-[86%] overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center gap-2 px-3 py-2.5">
              <Avatar seed={user.avatarSeed} size={30} />
              <span className="text-[14px] font-semibold">{user.username}</span>
            </div>
            <img src={artUri(post.images[0])} alt="" className="aspect-[4/5] w-full object-cover" />
            <div className="flex justify-around py-3 text-black">
              <Heart size={24} />
              <MessageCircle size={24} />
              <Send size={24} />
              <PleccGlyph size={24} />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    root,
  );
}

export function PostCard({ post }: { post: Post }) {
  const user = useUser(post.userId);
  const liked = useSocial((s) => !!s.liked[post.id]);
  const plecced = useSocial((s) => !!s.plecced[post.id]);
  const saved = useSocial((s) => !!s.saved[post.id]);
  const extraComments = useSocial((s) => s.extraComments[post.id]?.length ?? 0);
  const hasStory = useSocial((s) => s.stories.some((g) => g.userId === post.userId));
  const seen = useSocial((s) => !!s.seenStories[post.userId]);
  const { toggleLike, togglePlecc, toggleSave } = useSocial.getState();
  const ui = useSocialUI();
  const nav = useNav();
  const [heart, setHeart] = useState(0);
  const [pord, setPord] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [peek, setPeek] = useState(false);
  const [effect, setEffect] = useState<Effect | null>(null);
  const [bonus, setBonus] = useState(0);
  const [menu, setMenu] = useState(false);
  const [floatBonk, setFloatBonk] = useState(0);

  const doPlecc = (force?: boolean) => {
    const turningOn = force ?? !plecced;
    togglePlecc(post.id, turningOn);
    if (!turningOn) return;
    setPord((n) => n + 1);
    sfx('plecc');
    haptics.plecc();
    const e = pickOutcome('post-plecc', EFFECTS);
    setEffect(e);
    window.setTimeout(() => setEffect(null), 1600);
    if (e === 'count') setBonus((b) => b + rand.int(11, 99));
    if (e === 'toast') useOs.getState().showToast(rand.pick(PLECC_TOASTS));
    if (e === 'bonk') setFloatBonk((n) => n + 1);
    if (e === 'thidlow') {
      useSocial.getState().bumpThidlowers({ m: 1, s: '|' });
      useOs.getState().showToast(`${user.username} started thidlowing you`);
    }
  };

  const onMediaTap = (n: number) => {
    if (n === 2) {
      if (!liked) toggleLike(post.id, true);
      setHeart((h) => h + 1);
      sfx('pop');
      haptics.tap();
    } else if (n === 3) doPlecc(true);
  };

  const likes = post.likes + (liked ? 1 : 0);
  const pleccs = pleccCount(post.pleccs, plecced, bonus);
  const comments = post.commentCount + extraComments;
  const long = post.caption.length > 80;
  const openProfile = () => nav.push(<Profile userId={post.userId} />);

  return (
    <article className={`cv-auto pb-3 ${effect === 'wobble' ? 'animate-wobble' : ''}`}>
      <header className="flex items-center gap-2.5 px-3 py-2">
        <button onClick={() => (hasStory ? ui.openStory(useSocial.getState().stories.findIndex((g) => g.userId === post.userId)) : openProfile())}>
          <Avatar seed={user.avatarSeed} size={32} ring={hasStory ? (seen ? 'seen' : 'story') : 'none'} />
        </button>
        <button className="min-w-0 flex-1 text-left leading-tight" onClick={openProfile}>
          <div className="flex items-center gap-1 text-[14px] font-semibold">
            <span className="truncate">{user.username}</span>
            {user.verified && <VerifiedBadge />}
          </div>
          {post.location && <div className="truncate text-[12px] text-black/80">{post.location}</div>}
        </button>
        <button aria-label="More options" className="p-1" onClick={() => setMenu(true)}>
          <MoreHorizontal size={22} />
        </button>
      </header>

      <div className="relative">
        <MediaCarousel post={post} onTap={onMediaTap} onLongPress={setPeek} effect={effect} />
        <Burst kind="heart" nonce={heart} />
        <Burst kind="pord" nonce={pord} />
        {floatBonk > 0 && (
          <div key={floatBonk} className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 animate-float-up text-[#C9A35E]">
            <BonkGlyph size={64} fill="#F3D9A4" />
          </div>
        )}
      </div>

      <div className="flex items-center gap-4 px-3 pb-1 pt-2.5">
        <motion.button
          whileTap={{ scale: 0.8 }}
          aria-label={liked ? 'Unlike' : 'Like'}
          aria-pressed={liked}
          onClick={() => {
            toggleLike(post.id);
            if (!liked) {
              sfx('pop');
              haptics.tap();
            }
          }}
        >
          <motion.span key={String(liked)} initial={{ scale: liked ? 0.6 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 12 }} className="block">
            <Heart size={25} fill={liked ? '#FF3040' : 'none'} stroke={liked ? '#FF3040' : 'currentColor'} />
          </motion.span>
        </motion.button>
        <button aria-label="Comment" onClick={() => ui.openComments(post)}>
          <MessageCircle size={25} className="-scale-x-100" />
        </button>
        <button aria-label="Share" onClick={() => ui.openShare(post)}>
          <Send size={24} />
        </button>
        <motion.button whileTap={{ scale: 0.8 }} aria-label={plecced ? 'Unplecc' : 'Plecc'} aria-pressed={plecced} onClick={() => doPlecc()} className={plecced ? 'text-pord-dark' : ''}>
          <PleccGlyph size={26} filled={plecced} />
        </motion.button>
        <motion.button whileTap={{ scale: 0.8 }} aria-label={saved ? 'Unsave' : 'Save'} className="ml-auto" onClick={() => toggleSave(post.id)}>
          <Bookmark size={25} fill={saved ? 'currentColor' : 'none'} />
        </motion.button>
      </div>

      <div className="px-3 text-[14px] leading-[18px]">
        <div className="font-semibold">
          {likes.toLocaleString('en-US')} likes <span className="font-normal text-black/40">·</span> <span className={pleccs.s === '|' ? 'text-pord-dark' : ''}>{fmtPleccs(pleccs)} pleccs</span>
        </div>
        <div className="mt-1">
          <button className="mr-1 font-semibold" onClick={openProfile}>{user.username}</button>
          {long && !expanded ? (
            <>
              {post.caption.slice(0, 72)}…{' '}
              <button className="text-ig-sub" onClick={() => setExpanded(true)}>more</button>
            </>
          ) : (
            post.caption
          )}
        </div>
        {comments > 0 && (
          <button className="mt-1 block text-ig-sub" onClick={() => ui.openComments(post)}>
            View all {compactNumber(comments)} comments
          </button>
        )}
        <div className="mt-1 flex items-center gap-2 text-[12px] text-ig-sub">
          <span>{timeAgo(post.createdAt)}</span>
          <TempChip temp={post.temp} />
        </div>
      </div>

      <Peek post={post} open={peek} />
      <BottomSheet open={menu} onClose={() => setMenu(false)} height="42%">
        <div className="mx-4 mb-3 flex gap-3">
          {[
            { label: saved ? 'Unsave' : 'Save', on: () => toggleSave(post.id) },
            { label: plecced ? 'Unplecc' : 'Plecc', on: () => doPlecc() },
            { label: 'Thidroom', on: () => useOs.getState().showToast('Post moved to your thidroom') },
          ].map((b) => (
            <button key={b.label} onClick={() => { setMenu(false); b.on(); }} className="flex-1 rounded-xl bg-neutral-100 py-4 text-[13px] font-semibold">
              {b.label}
            </button>
          ))}
        </div>
        <div className="mx-4 overflow-hidden rounded-xl bg-neutral-100 text-[15px]">
          <button className="block w-full border-b border-black/5 px-4 py-3 text-left" onClick={() => { setMenu(false); openProfile(); }}>About this account</button>
          <button className="block w-full border-b border-black/5 px-4 py-3 text-left" onClick={() => { setMenu(false); useOs.getState().showToast('Disliked. Nobody was told.'); }}>Dislike</button>
          <button className="block w-full border-b border-black/5 px-4 py-3 text-left text-pord-dark" onClick={() => { setMenu(false); useOs.getState().showToast(Math.random() < 0.5 ? 'Plagopted. Not a like, not a dislike.' : 'Meplike sent. The author will feel it at Trian.'); }}>Plagopt</button>
          <button className="block w-full border-b border-black/5 px-4 py-3 text-left" onClick={() => { setMenu(false); useOs.getState().showToast('We will show you fewer posts that are this pord'); }}>Not interested</button>
          <button className="block w-full px-4 py-3 text-left text-[#ED4956]" onClick={() => { setMenu(false); useOs.getState().showAlert({ title: 'Report as srog?', message: 'The Pord Commission does not accept srog reports. It does not acknowledge srog.' }); }}>Report as srog</button>
        </div>
      </BottomSheet>
    </article>
  );
}
