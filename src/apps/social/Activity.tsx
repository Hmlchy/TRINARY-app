import { useMemo } from 'react';
import { useSocial } from '../../store/social';
import { NavHeader, useNav } from '../../components/NavStack';
import { Avatar } from '../../components/Avatar';
import { artUri } from '../../lib/art';
import { timeAgoShort } from '../../lib/time';
import { getUser } from './shared';
import { Profile } from './Profile';
import type { ActivityItem } from '../../data/types';

function Row({ a }: { a: ActivityItem }) {
  const nav = useNav();
  const following = useSocial((s) => s.following);
  const toggleFollow = useSocial((s) => s.toggleFollow);
  const users = a.userIds.map(getUser);
  const first = users[0];
  return (
    <div className="flex items-center gap-3 px-4 py-2">
      <button className="relative h-11 w-11 shrink-0" onClick={() => nav.push(<Profile userId={first.id} />)}>
        {users.length > 1 ? (
          <>
            <Avatar seed={users[1].avatarSeed} size={32} className="absolute right-0 top-0" />
            <div className="absolute bottom-0 left-0 rounded-full ring-2 ring-white">
              <Avatar seed={first.avatarSeed} size={32} />
            </div>
          </>
        ) : (
          <Avatar seed={first.avatarSeed} size={44} />
        )}
      </button>
      <div className="min-w-0 flex-1 text-[14px] leading-[18px]">
        <b>{first.username}</b>
        {users[1] && <>, <b>{users[1].username}</b></>}
        {a.othersCount ? ` and ${a.othersCount} others` : ''} {a.text} <span className="text-ig-sub">{timeAgoShort(a.createdAt)}</span>
      </div>
      {a.postSeed ? (
        <img src={artUri(a.postSeed)} alt="" className="h-11 w-11 shrink-0 rounded-md object-cover" />
      ) : (a.kind === 'follow' || a.kind === 'thidlow') ? (
        <button onClick={() => toggleFollow(first.id)} className={`rounded-lg px-4 py-1.5 text-[14px] font-semibold ${following[first.id] ? 'bg-neutral-100 text-black' : 'bg-ig-blue text-white'}`}>
          {following[first.id] ? 'Following' : a.kind === 'thidlow' ? 'Thidlow back' : 'Follow'}
        </button>
      ) : null}
    </div>
  );
}

export function Activity() {
  const seeded = useSocial((s) => s.activity);
  const local = useSocial((s) => s.localActivity);
  const groups = useMemo(() => {
    const all = [...local, ...seeded].sort((a, b) => b.createdAt - a.createdAt);
    const now = Date.now();
    const out: [string, ActivityItem[]][] = [
      ['New', all.filter((a) => now - a.createdAt < 3600_000)],
      ['Today', all.filter((a) => now - a.createdAt >= 3600_000 && now - a.createdAt < 86400_000)],
      ['This week', all.filter((a) => now - a.createdAt >= 86400_000 && now - a.createdAt < 7 * 86400_000)],
      ['Earlier', all.filter((a) => now - a.createdAt >= 7 * 86400_000)],
    ];
    return out.filter(([, l]) => l.length);
  }, [seeded, local]);
  return (
    <div className="flex h-full flex-col bg-white" style={{ paddingTop: 'var(--sat)' }}>
      <NavHeader title="Notifications" />
      <div className="flex-1 overflow-y-auto overscroll-contain pb-20">
        {groups.map(([title, items]) => (
          <section key={title} className="border-b border-ig-line pb-2">
            <h3 className="px-4 pb-1 pt-3 text-[16px] font-bold">{title}</h3>
            {items.map((a) => <Row key={a.id} a={a} />)}
          </section>
        ))}
      </div>
    </div>
  );
}
