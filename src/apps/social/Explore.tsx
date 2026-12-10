import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { useNav } from '../../components/NavStack';
import { Avatar } from '../../components/Avatar';
import { artUri } from '../../lib/art';
import { makeRng } from '../../lib/rng';
import { haptics } from '../../lib/haptics';
import { overlayRoot } from '../../lib/frame';
import { USERS } from '../../data/users';
import type { Post } from '../../data/types';
import { useFeed, VerifiedBadge } from './shared';
import { PostDetail } from './PostDetail';
import { Profile } from './Profile';
import { compactNumber } from '../../lib/time';

function Tile({ post, tall, onOpen, onPeek }: { post: Post; tall: boolean; onOpen: () => void; onPeek: (p: Post | null) => void }) {
  const t = useRef<number | null>(null);
  const fired = useRef(false);
  return (
    <button
      className={`relative overflow-hidden bg-neutral-100 ${tall ? 'row-span-2' : ''}`}
      onClick={() => {
        if (fired.current) {
          fired.current = false;
          return;
        }
        onOpen();
      }}
      onPointerDown={() => {
        t.current = window.setTimeout(() => {
          fired.current = true;
          haptics.heavy();
          onPeek(post);
        }, 450);
      }}
      onPointerUp={() => {
        if (t.current) window.clearTimeout(t.current);
        if (fired.current) onPeek(null);
      }}
      onPointerLeave={() => t.current && window.clearTimeout(t.current)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <img src={artUri(post.images[0])} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover" />
    </button>
  );
}

export function Explore() {
  const feed = useFeed();
  const nav = useNav();
  const [q, setQ] = useState('');
  const [focused, setFocused] = useState(false);
  const [peek, setPeek] = useState<Post | null>(null);
  const tiles = useMemo(() => makeRng('explore').shuffle(feed).concat(makeRng('explore2').shuffle(feed)).slice(0, 60), [feed]);
  const results = USERS.filter((u) => q && (u.username.includes(q.toLowerCase()) || u.name.toLowerCase().includes(q.toLowerCase())));
  const srog = q.toLowerCase().includes('srog');
  const root = overlayRoot();
  return (
    <div className="flex h-full flex-col bg-white" style={{ paddingTop: 'var(--sat)' }}>
      <div className="flex items-center gap-2 px-3 py-1.5">
        <div className="flex flex-1 items-center gap-2 rounded-[10px] bg-neutral-100 px-3 py-[7px] text-ig-sub">
          <Search size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocused(true)} placeholder="Search" className="flex-1 bg-transparent text-black outline-none" />
          {q && <button aria-label="Clear" onClick={() => setQ('')}><X size={16} /></button>}
        </div>
        {focused && <button className="text-[15px]" onClick={() => { setFocused(false); setQ(''); }}>Cancel</button>}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [container-type:inline-size]" style={{ paddingBottom: 'calc(var(--sab) + 60px)' }}>
        {focused ? (
          <div className="py-1">
            {srog && <div className="mx-4 my-3 rounded-xl bg-neutral-100 p-4 text-center text-[14px] text-ig-sub">Results for “srog” are hidden by the Pord Commission.</div>}
            {!srog && results.map((u) => (
              <button key={u.id} className="flex w-full items-center gap-3 px-4 py-2 text-left" onClick={() => nav.push(<Profile userId={u.id} />)}>
                <Avatar seed={u.avatarSeed} size={44} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-[14px] font-semibold">{u.username}{u.verified && <VerifiedBadge />}</div>
                  <div className="truncate text-[14px] text-ig-sub">{u.name} · {compactNumber(u.followers)} followers</div>
                </div>
              </button>
            ))}
            {!srog && !q && <div className="px-4 py-6 text-center text-[14px] text-ig-sub">Try “pord”, “bonk” or “trian”.</div>}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-[1.5px] [grid-auto-flow:dense]" style={{ gridAutoRows: 'calc((100cqw - 3px) / 3)' }}>
            {tiles.map((p, i) => (
              <Tile key={`${p.id}-${i}`} post={p} tall={i % 10 === 2 || i % 10 === 5} onOpen={() => nav.push(<PostDetail posts={[p, ...tiles.filter((x) => x.id !== p.id).slice(i, i + 12)]} startId={p.id} title="Explore" />)} onPeek={setPeek} />
            ))}
          </div>
        )}
      </div>
      {root &&
        createPortal(
          <AnimatePresence>
            {peek && (
              <motion.div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <motion.img initial={{ scale: 0.8 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} src={artUri(peek.images[0])} alt="" className="w-[86%] rounded-2xl shadow-2xl" />
              </motion.div>
            )}
          </AnimatePresence>,
          root,
        )}
    </div>
  );
}
