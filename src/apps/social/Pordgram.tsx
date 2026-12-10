/** Pordgram: a parody photo-sharing app with a third reaction. */
import { AnimatePresence } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Clapperboard, Home, PlusSquare, Search } from 'lucide-react';
import { NavStack, useNav } from '../../components/NavStack';
import { Avatar } from '../../components/Avatar';
import { useSocial } from '../../store/social';
import { useOs } from '../../store/os';
import type { Post } from '../../data/types';
import { SocialCtx, type SocialTab, type SocialUI } from './shared';
import { Feed } from './Feed';
import { Explore } from './Explore';
import { Reels } from './Reels';
import { Profile } from './Profile';
import { Create } from './Create';
import { StoryViewer } from './StoryViewer';
import { CommentsSheet, ShareSheet } from './Sheets';
import { Activity } from './Activity';
import { DMList } from './DMs';
import { PostDetail } from './PostDetail';

function TabBar({ tab, setTab, dark }: { tab: SocialTab; setTab: (t: SocialTab) => void; dark: boolean }) {
  const me = useSocial((s) => s.me);
  const items: { key: SocialTab; label: string; icon: (a: boolean) => JSX.Element }[] = [
    { key: 'home', label: 'Home', icon: (a) => <Home size={26} fill={a ? 'currentColor' : 'none'} strokeWidth={a ? 2.2 : 1.8} /> },
    { key: 'explore', label: 'Search', icon: (a) => <Search size={26} strokeWidth={a ? 2.8 : 1.8} /> },
    { key: 'create', label: 'Create', icon: () => <PlusSquare size={26} strokeWidth={1.8} /> },
    { key: 'reels', label: 'Reels', icon: (a) => <Clapperboard size={26} strokeWidth={a ? 2.4 : 1.8} /> },
    {
      key: 'profile',
      label: 'Profile',
      icon: (a) => (
        <span className={`block rounded-full ${a ? (dark ? 'ring-2 ring-white' : 'ring-2 ring-black') : ''}`}>
          <Avatar seed={me.avatarSeed} size={26} />
        </span>
      ),
    },
  ];
  return (
    <nav className={`absolute inset-x-0 bottom-0 z-10 flex justify-around border-t pt-2 ${dark ? 'border-white/15 bg-black text-white' : 'border-ig-line bg-white text-black'}`} style={{ paddingBottom: 'calc(var(--sab) - 6px)' }}>
      {items.map((it) => (
        <button key={it.key} aria-label={it.label} aria-current={tab === it.key} onClick={() => setTab(it.key)} className="flex h-9 w-12 items-center justify-center active:opacity-60">
          {it.icon(tab === it.key)}
        </button>
      ))}
    </nav>
  );
}

function Root({ tab, setTab }: { tab: SocialTab; setTab: (t: SocialTab) => void }) {
  const nav = useNav();
  useEffect(() => {
    const link = useOs.getState().consumeDeepLink('social');
    if (!link?.target) return;
    if (link.target === 'activity') nav.push(<Activity />);
    else if (link.target === 'dms') nav.push(<DMList />);
    else if (link.target.startsWith('post:')) {
      const id = link.target.slice(5);
      const p = useSocial.getState().localPosts.find((x) => x.id === id);
      if (p) nav.push(<PostDetail posts={[p]} startId={p.id} />);
    }
  }, [nav]);
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0">
        {tab === 'home' && <Feed />}
        {tab === 'explore' && <Explore />}
        {tab === 'create' && <Create />}
        {tab === 'reels' && <Reels />}
        {tab === 'profile' && <Profile root />}
      </div>
      <TabBar tab={tab} setTab={setTab} dark={tab === 'reels' || tab === 'create'} />
    </div>
  );
}

export default function Pordgram() {
  const [tab, setTab] = useState<SocialTab>('home');
  const [story, setStory] = useState<number | null>(null);
  const [comments, setComments] = useState<Post | null>(null);
  const [share, setShare] = useState<Post | null>(null);
  const init = useSocial((s) => s.init);
  useEffect(() => {
    void init();
  }, [init]);

  const ui = useMemo<SocialUI>(
    () => ({
      tab,
      setTab,
      openStory: (i) => i >= 0 && setStory(i),
      openComments: setComments,
      openShare: setShare,
    }),
    [tab],
  );

  return (
    <SocialCtx.Provider value={ui}>
      <div className="absolute inset-0 bg-white text-black">
        <NavStack root={<Root tab={tab} setTab={setTab} />} />
        <AnimatePresence>{story != null && <StoryViewer key="story" start={story} onClose={() => setStory(null)} />}</AnimatePresence>
        <CommentsSheet post={comments} onClose={() => setComments(null)} />
        <ShareSheet post={share} onClose={() => setShare(null)} />
      </div>
    </SocialCtx.Provider>
  );
}
