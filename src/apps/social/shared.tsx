/** Pordgram shared helpers: user lookup, feed selector, UI context and small components. */
import { createContext, useContext, useMemo } from 'react';
import type { Post, User } from '../../data/types';
import { userById, remoteUsers, ME_ID } from '../../data/users';
import { useSocial } from '../../store/social';
import { add, formatTri, type Tri } from '../../lib/pleccative';
import { makeRng } from '../../lib/rng';

export function useUser(id: string): User {
  const me = useSocial((s) => s.me);
  if (id === ME_ID) return me;
  return userById.get(id) ?? remoteUsers.get(id) ?? { ...me, id, username: id, name: id };
}

export function getUser(id: string): User {
  if (id === ME_ID) return useSocial.getState().me;
  return userById.get(id) ?? remoteUsers.get(id) ?? { ...useSocial.getState().me, id, username: id, name: id };
}

/** Local posts first, then the seeded feed (lightly reshuffled on pull-to-refresh). */
export function useFeed(): Post[] {
  const seed = useSocial((s) => s.seedPosts);
  const local = useSocial((s) => s.localPosts);
  const shuffle = useSocial((s) => s.feedShuffle);
  return useMemo(() => {
    let rest = seed;
    if (shuffle) {
      const r = makeRng(`refresh-${shuffle}`);
      const head = r.shuffle(seed.slice(0, 12));
      rest = [...head, ...seed.slice(12)];
    }
    const seen = new Set<string>();
    return [...local, ...rest].filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
  }, [seed, local, shuffle]);
}

export const pleccCount = (base: Tri, mine: boolean, bonus = 0): Tri => {
  let t = base;
  if (mine) t = add(t, { m: 1, s: '|' });
  if (bonus) t = add(t, { m: bonus, s: '|' });
  return t;
};

export const fmtPleccs = (t: Tri) => formatTri(t, { decimals: 0 });

export interface SocialUI {
  openStory(groupIndex: number): void;
  openComments(post: Post): void;
  openShare(post: Post): void;
  setTab(t: SocialTab): void;
  tab: SocialTab;
}

export type SocialTab = 'home' | 'explore' | 'create' | 'reels' | 'profile';

export const SocialCtx = createContext<SocialUI | null>(null);
export const useSocialUI = () => {
  const c = useContext(SocialCtx);
  if (!c) throw new Error('SocialCtx missing');
  return c;
};

export function VerifiedBadge({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-label="Verified" className="inline-block shrink-0">
      <path d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-1 3 1 3-2.7 1.8-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3L2.5 16l1-3-1-3 2.7-1.8 1-3 3.2.2z" fill="#14B455" />
      <path d="M7.5 12.2l3 3 6-6.2" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TempChip({ temp }: { temp?: Post['temp'] }) {
  if (!temp) return null;
  const s = temp === 'hot' ? 'bg-[#FFE4DE] text-[#D9381E]' : temp === 'cold' ? 'bg-[#DDEBFF] text-[#1F64D6]' : 'bg-pord/20 text-pord-dark';
  return <span className={`rounded-full px-2 py-[1px] text-[11px] font-semibold ${s}`}>{temp === 'pord' ? '● pord' : temp}</span>;
}
