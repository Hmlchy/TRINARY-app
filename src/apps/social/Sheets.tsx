/** Comments and share sheets. */
import { useEffect, useMemo, useState } from 'react';
import { Heart, Link2, Search } from 'lucide-react';
import type { Comment, Post } from '../../data/types';
import { BottomSheet } from '../../components/BottomSheet';
import { Avatar } from '../../components/Avatar';
import { PleccGlyph } from '../../components/Glyphs';
import { useSocial } from '../../store/social';
import { useOs } from '../../store/os';
import { dataSource } from '../../data/api';
import { USERS } from '../../data/users';
import { timeAgoShort } from '../../lib/time';
import { haptics } from '../../lib/haptics';
import { getUser, VerifiedBadge } from './shared';

const EMOJI = ['❤️', '🙌', '🔥', '👏', '😢', '😍', '😮', '😂', '🟢'];

export function CommentsSheet({ post, onClose }: { post: Post | null; onClose: () => void }) {
  const extra = useSocial((s) => (post ? s.extraComments[post.id] : undefined));
  const likes = useSocial((s) => s.commentLikes);
  const pleccs = useSocial((s) => s.commentPleccs);
  const me = useSocial((s) => s.me);
  const { toggleCommentLike, toggleCommentPlecc, addComment } = useSocial.getState();
  const [text, setText] = useState('');
  const [loaded, setLoaded] = useState<{ id: string; list: Comment[] } | null>(null);
  useEffect(() => {
    if (!post) return;
    let live = true;
    dataSource.getComments(post).then((list) => live && setLoaded({ id: post.id, list }));
    return () => {
      live = false;
    };
  }, [post]);
  const all = useMemo(() => {
    const seen = new Set<string>();
    const base = loaded && post && loaded.id === post.id ? loaded.list : [];
    return [...base, ...(extra ?? [])].filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)));
  }, [loaded, post, extra]);
  const author = post ? getUser(post.userId) : null;
  const send = (t = text) => {
    if (!post || !t.trim()) return;
    addComment(post.id, t.trim());
    setText('');
    haptics.tap();
  };
  return (
    <BottomSheet open={!!post} onClose={onClose} title="Comments" height="78%">
      <div className="flex h-full flex-col">
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-2 pt-1">
          {all.length === 0 && (
            <div className="py-16 text-center">
              <div className="text-[22px] font-bold">No comments yet</div>
              <div className="text-[14px] text-ig-sub">Start the conversation. Mention pord.</div>
            </div>
          )}
          {all.map((c) => {
            const u = getUser(c.userId);
            const liked = !!likes[c.id];
            const plecced = !!pleccs[c.id];
            return (
              <div key={c.id} className="flex gap-3 py-2.5">
                <Avatar seed={u.avatarSeed} size={34} />
                <div className="min-w-0 flex-1 text-[14px] leading-[18px]">
                  <div className="flex items-center gap-1">
                    <span className="font-semibold">{u.username}</span>
                    {u.verified && <VerifiedBadge size={11} />}
                    <span className="text-[12px] text-ig-sub">{timeAgoShort(c.createdAt)}</span>
                  </div>
                  <div>{c.text}</div>
                  <div className="mt-1 flex gap-4 text-[12px] font-semibold text-ig-sub">
                    <button onClick={() => setText(`@${u.username} `)}>Reply</button>
                    {plecced && <span className="text-pord-dark">pleccated</span>}
                  </div>
                </div>
                <div className="flex flex-col items-center gap-1.5 pt-1 text-ig-sub">
                  <button aria-label="Like comment" onClick={() => toggleCommentLike(c.id)} className="flex flex-col items-center">
                    <Heart size={14} fill={liked ? '#FF3040' : 'none'} stroke={liked ? '#FF3040' : 'currentColor'} />
                    <span className="text-[11px]">{c.likes + (liked ? 1 : 0) || ''}</span>
                  </button>
                  <button aria-label="Plecc comment" onClick={() => { toggleCommentPlecc(c.id); haptics.plecc(); }} className={plecced ? 'text-pord-dark' : ''}>
                    <PleccGlyph size={15} filled={plecced} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="border-t border-ig-line">
          <div className="flex justify-between px-4 py-2 text-[24px]">
            {EMOJI.map((e) => (
              <button key={e} onClick={() => send(e)} aria-label={`Comment ${e}`}>
                {e}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 px-4 pb-2">
            <Avatar seed={me.avatarSeed} size={34} />
            <div className="flex flex-1 items-center rounded-full border border-ig-line px-3">
              <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder={`Add a comment for ${author?.username ?? ''}…`} className="h-10 flex-1 bg-transparent outline-none" />
              {text.trim() && (
                <button className="font-semibold text-ig-blue" onClick={() => send()}>
                  Post
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}

export function ShareSheet({ post, onClose }: { post: Post | null; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [sent, setSent] = useState<Record<string, true>>({});
  const people = USERS.filter((u) => u.username.includes(q.toLowerCase())).slice(0, 12);
  const toast = useOs((s) => s.showToast);
  return (
    <BottomSheet open={!!post} onClose={() => { setSent({}); onClose(); }} height="62%">
      <div className="px-4">
        <div className="flex items-center gap-2 rounded-[10px] bg-neutral-100 px-3 py-2 text-ig-sub">
          <Search size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="flex-1 bg-transparent text-black outline-none" />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-y-4">
          {people.map((u) => (
            <button
              key={u.id}
              className="flex flex-col items-center gap-1"
              onClick={() => {
                setSent((s) => ({ ...s, [u.id]: true }));
                haptics.tap();
              }}
            >
              <div className="relative">
                <Avatar seed={u.avatarSeed} size={62} />
                {sent[u.id] && <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-ig-blue text-[11px] text-white ring-2 ring-white">✓</span>}
              </div>
              <span className="w-full truncate text-center text-[12px]">{u.name}</span>
            </button>
          ))}
        </div>
        <div className="mt-5 flex justify-around border-t border-ig-line pt-4 text-[12px]">
          <button
            className="flex flex-col items-center gap-1"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(`https://trinary.app/p/${post?.id}`);
              } catch {
                /* ignore */
              }
              toast('Link copied');
            }}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100"><Link2 size={22} /></span>
            Copy link
          </button>
          <button className="flex flex-col items-center gap-1" onClick={() => { toast('Added to your story (pord)'); onClose(); }}>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100"><Heart size={22} /></span>
            Add to story
          </button>
          <button className="flex flex-col items-center gap-1" onClick={() => { toast('Shared to the thidroom. Nobody goes there.'); onClose(); }}>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-pord/20 text-pord-dark"><PleccGlyph size={22} /></span>
            Thidroom
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
