import { useMemo, useState } from 'react';
import { ChevronDown, Clapperboard, Grid3x3, Menu, MoreHorizontal, PlusSquare, SquareUser, UserPlus } from 'lucide-react';
import { useSocial } from '../../store/social';
import { useOs } from '../../store/os';
import { NavHeader, useNav } from '../../components/NavStack';
import { Avatar } from '../../components/Avatar';
import { PleccGlyph } from '../../components/Glyphs';
import { BottomSheet } from '../../components/BottomSheet';
import { artUri } from '../../lib/art';
import { formatTri } from '../../lib/pleccative';
import { compactNumber } from '../../lib/time';
import { makeRng } from '../../lib/rng';
import { USERS, ME_ID } from '../../data/users';
import type { Post } from '../../data/types';
import { useFeed, useUser, useSocialUI, VerifiedBadge } from './shared';
import { PostDetail } from './PostDetail';

type PTab = 'grid' | 'reels' | 'tagged' | 'pleccated';

function Grid({ posts, onOpen, ratio = '4/5' }: { posts: Post[]; onOpen: (p: Post) => void; ratio?: string }) {
  if (!posts.length) return <div className="py-16 text-center text-[14px] text-ig-sub">Nothing here yet. Not even pord.</div>;
  return (
    <div className="grid grid-cols-3 gap-[1.5px]">
      {posts.map((p) => (
        <button key={p.id} className="relative overflow-hidden bg-neutral-100" style={{ aspectRatio: ratio }} onClick={() => onOpen(p)}>
          <img src={artUri(p.images[0])} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
          {p.images.length > 1 && <span className="absolute right-1.5 top-1.5 h-3 w-3 rounded-sm border-2 border-white shadow" />}
        </button>
      ))}
    </div>
  );
}

const THIDLOW_STATUS = ['thidlowing since Trian', 'thidlows you sideways', 'thidlowing at |3 pords', 'thidlowing from the thidroom', 'unclear', 'thidlowing (pending)'];

export function Profile({ userId = ME_ID, root }: { userId?: string; root?: boolean }) {
  const user = useUser(userId);
  const isMe = userId === ME_ID;
  const feed = useFeed();
  const plecced = useSocial((s) => s.plecced);
  const following = useSocial((s) => s.following);
  const stories = useSocial((s) => s.stories);
  const seen = useSocial((s) => s.seenStories);
  const toggleFollow = useSocial((s) => s.toggleFollow);
  const editProfile = useSocial((s) => s.editProfile);
  const nav = useNav();
  const ui = useSocialUI();
  const [tab, setTab] = useState<PTab>('grid');
  const [thidOpen, setThidOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [draft, setDraft] = useState({ name: user.name, username: user.username, bio: user.bio, link: user.link ?? '' });

  const posts = useMemo(() => feed.filter((p) => p.userId === userId), [feed, userId]);
  const tagged = useMemo(() => feed.filter((p) => p.userId !== userId && makeRng(`${p.id}${userId}tag`).chance(0.08)), [feed, userId]);
  const pleccated = useMemo(() => (isMe ? feed.filter((p) => plecced[p.id]) : feed.filter((p) => makeRng(`${p.id}${userId}pl`).chance(0.12))), [feed, plecced, isMe, userId]);
  const reels = useMemo(() => feed.filter((p) => makeRng(`${p.id}${userId}reel`).chance(0.06)), [feed, userId]);
  const storyIndex = stories.findIndex((g) => g.userId === userId);
  const thidlowers = useMemo(() => makeRng(`thid-${userId}`).shuffle(USERS).slice(0, 9), [userId]);

  const open = (p: Post, list: Post[]) => nav.push(<PostDetail posts={list} startId={p.id} title={user.username} />);
  const followers = user.followers + (!isMe && following[userId] ? 1 : 0);

  const share = async () => {
    const url = `https://trinary.app/@${user.username}`;
    try {
      if (navigator.share) await navigator.share({ title: `${user.username} on Pordgram`, url });
      else {
        await navigator.clipboard.writeText(url);
        useOs.getState().showToast('Profile link copied');
      }
    } catch {
      /* cancelled */
    }
  };

  return (
    <div className="flex h-full flex-col bg-white" style={{ paddingTop: 'var(--sat)' }}>
      {root ? (
        <header className="flex h-11 shrink-0 items-center justify-between px-4">
          <button className="flex items-center gap-1 text-[22px] font-bold">
            {user.username} <ChevronDown size={18} />
          </button>
          <div className="flex items-center gap-5">
            <button aria-label="Create" onClick={() => ui.setTab('create')}><PlusSquare size={25} /></button>
            <button aria-label="Menu" onClick={() => useOs.getState().launch('settings')}><Menu size={25} /></button>
          </div>
        </header>
      ) : (
        <NavHeader title={<span className="inline-flex items-center gap-1">{user.username}{user.verified && <VerifiedBadge size={13} />}</span>} right={<MoreHorizontal size={22} />} />
      )}

      <div className="flex-1 overflow-y-auto overscroll-contain" style={{ paddingBottom: 'calc(var(--sab) + 60px)' }}>
        <div className="flex items-center gap-3 px-4 pt-2">
          <button onClick={() => storyIndex >= 0 && ui.openStory(storyIndex)}>
            <Avatar seed={user.avatarSeed} size={80} ring={storyIndex >= 0 ? (seen[userId] ? 'seen' : 'story') : 'none'} />
          </button>
          <div className="grid flex-1 grid-cols-4 text-center">
            {[
              [compactNumber(posts.length + (isMe ? 0 : 40)), 'posts', undefined],
              [compactNumber(followers), 'followers', undefined],
              [compactNumber(user.following), 'following', undefined],
              [formatTri(user.thidlowers, { decimals: 0 }), 'thidlowers', () => setThidOpen(true)],
            ].map(([n, l, on]) => (
              <button key={l as string} onClick={on as (() => void) | undefined} className="flex flex-col">
                <span className={`text-[17px] font-bold ${l === 'thidlowers' && user.thidlowers.s === '|' ? 'text-pord-dark' : ''}`}>{n as string}</span>
                <span className="text-[13px]">{l as string}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="px-4 pt-3 text-[14px] leading-[18px]">
          <div className="font-semibold">{user.name}</div>
          <div className="whitespace-pre-line">{user.bio}</div>
          {user.link && <div className="font-semibold text-ig-link">{user.link}</div>}
        </div>
        <div className="flex gap-1.5 px-4 pt-3">
          {isMe ? (
            <>
              <button className="flex-1 rounded-lg bg-neutral-100 py-[7px] text-[14px] font-semibold" onClick={() => { setDraft({ name: user.name, username: user.username, bio: user.bio, link: user.link ?? '' }); setEditOpen(true); }}>Edit profile</button>
              <button className="flex-1 rounded-lg bg-neutral-100 py-[7px] text-[14px] font-semibold" onClick={share}>Share profile</button>
              <button aria-label="Discover people" className="rounded-lg bg-neutral-100 px-2.5"><UserPlus size={16} /></button>
            </>
          ) : (
            <>
              <button className={`flex-1 rounded-lg py-[7px] text-[14px] font-semibold ${following[userId] ? 'bg-neutral-100' : 'bg-ig-blue text-white'}`} onClick={() => toggleFollow(userId)}>
                {following[userId] ? 'Following' : 'Follow'}
              </button>
              <button className="flex-1 rounded-lg bg-neutral-100 py-[7px] text-[14px] font-semibold" onClick={() => useOs.getState().showToast(`Thidlow request sent to ${user.username}`)}>Thidlow</button>
              <button className="flex-1 rounded-lg bg-neutral-100 py-[7px] text-[14px] font-semibold" onClick={share}>Share</button>
            </>
          )}
        </div>
        <div className="no-scrollbar flex gap-4 overflow-x-auto px-4 py-4">
          {user.highlights.map((h) => (
            <button key={h.id} className="flex w-16 shrink-0 flex-col items-center gap-1" onClick={() => useOs.getState().showToast(`${h.title}: highlight is pord`)}>
              <div className="rounded-full p-[2px] ring-1 ring-ig-line">
                <img src={artUri(h.seed, 120, 120)} alt="" className="h-[58px] w-[58px] rounded-full object-cover" />
              </div>
              <span className="w-full truncate text-center text-[12px]">{h.title}</span>
            </button>
          ))}
          {isMe && (
            <button className="flex w-16 shrink-0 flex-col items-center gap-1" onClick={() => ui.setTab('create')}>
              <div className="flex h-[62px] w-[62px] items-center justify-center rounded-full ring-1 ring-ig-line text-[28px] font-light">+</div>
              <span className="text-[12px]">New</span>
            </button>
          )}
        </div>
        <div className="sticky top-0 z-[1] flex border-b border-ig-line bg-white">
          {([
            ['grid', <Grid3x3 key="g" size={24} />, 'Posts'],
            ['reels', <Clapperboard key="r" size={24} />, 'Reels'],
            ['tagged', <SquareUser key="t" size={24} />, 'Tagged'],
            ['pleccated', <PleccGlyph key="p" size={24} />, 'Pleccated'],
          ] as [PTab, JSX.Element, string][]).map(([k, icon, label]) => (
            <button key={k} aria-label={label} onClick={() => setTab(k)} className={`flex flex-1 justify-center py-2.5 ${tab === k ? (k === 'pleccated' ? 'border-b-[1.5px] border-pord-dark text-pord-dark' : 'border-b-[1.5px] border-black') : 'text-black/40'}`}>
              {icon}
            </button>
          ))}
        </div>
        {tab === 'grid' && <Grid posts={posts.length ? posts : isMe ? [] : feed.slice(0, 9)} onOpen={(p) => open(p, posts.length ? posts : feed.slice(0, 9))} />}
        {tab === 'reels' && <Grid posts={reels} onOpen={(p) => open(p, reels)} ratio="9/16" />}
        {tab === 'tagged' && <Grid posts={tagged} onOpen={(p) => open(p, tagged)} />}
        {tab === 'pleccated' && <Grid posts={pleccated} onOpen={(p) => open(p, pleccated)} />}
      </div>

      <BottomSheet open={thidOpen} onClose={() => setThidOpen(false)} title="Thidlowers" height="60%">
        <p className="px-5 pb-2 text-center text-[13px] text-ig-sub">Thidlowers follow you in the third direction. You cannot see what they see.</p>
        {thidlowers.map((u, i) => (
          <button key={u.id} className="flex w-full items-center gap-3 px-5 py-2 text-left" onClick={() => { setThidOpen(false); nav.push(<Profile userId={u.id} />); }}>
            <Avatar seed={u.avatarSeed} size={44} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-semibold">{u.username}</div>
              <div className="truncate text-[13px] text-pord-dark">{THIDLOW_STATUS[i % THIDLOW_STATUS.length]}</div>
            </div>
          </button>
        ))}
      </BottomSheet>

      <BottomSheet open={editOpen} onClose={() => setEditOpen(false)} title="Edit profile" height="80%">
        <div className="space-y-3 px-5 pt-2">
          {(['name', 'username', 'bio', 'link'] as const).map((f) => (
            <label key={f} className="block">
              <span className="text-[12px] capitalize text-ig-sub">{f}</span>
              {f === 'bio' ? (
                <textarea value={draft[f]} onChange={(e) => setDraft({ ...draft, [f]: e.target.value })} rows={3} className="w-full resize-none border-b border-ig-line py-1 outline-none" />
              ) : (
                <input value={draft[f]} onChange={(e) => setDraft({ ...draft, [f]: e.target.value })} className="w-full border-b border-ig-line py-1 outline-none" />
              )}
            </label>
          ))}
          <button
            className="mt-2 w-full rounded-lg bg-ig-blue py-2.5 font-semibold text-white"
            onClick={() => {
              editProfile({ ...draft, username: draft.username.trim().toLowerCase().replace(/\s+/g, '_') || user.username });
              setEditOpen(false);
              useOs.getState().showToast('Profile updated');
            }}
          >
            Done
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
