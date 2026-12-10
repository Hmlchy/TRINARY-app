import { useRef } from 'react';
import { Heart, Send, Plus } from 'lucide-react';
import { useSocial } from '../../store/social';
import { useNav } from '../../components/NavStack';
import { Avatar } from '../../components/Avatar';
import { PullToRefresh, Spinner } from '../../components/PullToRefresh';
import { PostCard } from './PostCard';
import { getUser, useFeed, useSocialUI } from './shared';
import { Activity } from './Activity';
import { DMList } from './DMs';

export function StoriesRow() {
  const stories = useSocial((s) => s.stories);
  const seen = useSocial((s) => s.seenStories);
  const me = useSocial((s) => s.me);
  const ui = useSocialUI();
  // Unseen first, like the real thing.
  const order = stories.map((g, i) => ({ g, i })).sort((a, b) => Number(!!seen[a.g.userId]) - Number(!!seen[b.g.userId]));
  return (
    <div className="no-scrollbar flex gap-3.5 overflow-x-auto overscroll-x-contain px-3 pb-2.5 pt-1">
      <button className="flex w-[70px] shrink-0 flex-col items-center gap-1" onClick={() => ui.setTab('create')}>
        <div className="relative">
          <Avatar seed={me.avatarSeed} size={66} className="p-[3px]" />
          <span className="absolute bottom-0.5 right-0.5 flex h-[22px] w-[22px] items-center justify-center rounded-full bg-black text-white ring-[3px] ring-white">
            <Plus size={14} strokeWidth={3} />
          </span>
        </div>
        <span className="w-full truncate text-center text-[12px] text-ig-sub">Your story</span>
      </button>
      {order.map(({ g, i }) => {
        const u = getUser(g.userId);
        return (
          <button key={g.userId} className="flex w-[70px] shrink-0 flex-col items-center gap-1" onClick={() => ui.openStory(i)}>
            <Avatar seed={u.avatarSeed} size={62} ring={seen[g.userId] ? 'seen' : 'story'} />
            <span className="w-full truncate text-center text-[12px]">{u.username}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Feed() {
  const posts = useFeed();
  const ready = useSocial((s) => s.ready);
  const unread = useSocial((s) => s.localActivity.length);
  const refresh = useSocial((s) => s.refreshFeed);
  const nav = useNav();
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <div className="flex h-full flex-col bg-white" style={{ paddingTop: 'var(--sat)' }}>
      <header className="flex h-11 shrink-0 items-center justify-between px-3">
        <button className="wordmark pt-1 text-[30px] leading-none" onClick={() => scroller.current?.scrollTo({ top: 0, behavior: 'smooth' })}>
          Pordgram
        </button>
        <div className="flex items-center gap-5">
          <button aria-label="Activity" className="relative" onClick={() => nav.push(<Activity />)}>
            <Heart size={25} />
            {unread > 0 && <span className="absolute right-0 top-0 h-2 w-2 rounded-full bg-[#FF3040]" />}
          </button>
          <button aria-label="Messages" className="relative" onClick={() => nav.push(<DMList />)}>
            <Send size={24} />
            <span className="absolute -right-2 -top-1.5 rounded-full bg-[#FF3040] px-1.5 text-[11px] font-semibold text-white ring-2 ring-white">3</span>
          </button>
        </div>
      </header>
      <div className="min-h-0 flex-1">
        <PullToRefresh ref={scroller} onRefresh={refresh}>
          <StoriesRow />
          <div className="border-t border-ig-line" />
          {!ready && (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          )}
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
          <div className="py-10 text-center text-[13px] text-ig-sub">You're all caught up. It is still pord.</div>
          <div style={{ height: 'calc(var(--sab) + 56px)' }} />
        </PullToRefresh>
      </div>
    </div>
  );
}
