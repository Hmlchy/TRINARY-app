import { useEffect, useRef, useState } from 'react';
import { Camera, Search, SquarePen } from 'lucide-react';
import { useSocial } from '../../store/social';
import { NavHeader, useNav } from '../../components/NavStack';
import { Avatar } from '../../components/Avatar';
import { timeAgoShort } from '../../lib/time';
import { getUser } from './shared';
import { PleccGlyph } from '../../components/Glyphs';

function Chat({ threadId }: { threadId: string }) {
  const thread = useSocial((s) => s.threads.find((t) => t.id === threadId));
  const send = useSocial((s) => s.sendDM);
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView({ behavior: 'smooth' }), [thread?.messages.length]);
  if (!thread) return null;
  const u = getUser(thread.userId);
  return (
    <div className="flex h-full flex-col bg-white" style={{ paddingTop: 'var(--sat)' }}>
      <NavHeader title={<span className="flex items-center justify-center gap-2"><Avatar seed={u.avatarSeed} size={24} />{u.username}</span>} />
      <div className="flex-1 space-y-1.5 overflow-y-auto overscroll-contain px-3 py-3">
        <div className="flex flex-col items-center py-4">
          <Avatar seed={u.avatarSeed} size={84} />
          <div className="mt-2 text-[18px] font-semibold">{u.name}</div>
          <div className="text-[13px] text-ig-sub">{u.username} · Pordgram</div>
        </div>
        {thread.messages.map((m, i) => (
          <div key={i} className={`flex ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[72%] rounded-[20px] px-3.5 py-2 text-[15px] ${m.from === 'me' ? 'bg-gradient-to-br from-[#14B455] to-[#9B5CFF] text-white' : 'bg-neutral-100'}`}>{m.text}</div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="px-3" style={{ paddingBottom: 'calc(var(--sab) + 6px)' }}>
        <div className="flex items-center gap-2 rounded-full bg-neutral-100 px-2 py-1.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ig-blue text-white"><Camera size={17} /></span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && text.trim()) {
                send(thread.id, text.trim());
                setText('');
              }
            }}
            placeholder="Message…"
            className="flex-1 bg-transparent outline-none"
          />
          {text.trim() ? (
            <button className="pr-2 font-semibold text-ig-blue" onClick={() => { send(thread.id, text.trim()); setText(''); }}>Send</button>
          ) : (
            <button aria-label="Send a plecc" className="pr-2 text-pord-dark" onClick={() => send(thread.id, '|')}><PleccGlyph size={22} /></button>
          )}
        </div>
      </div>
    </div>
  );
}

export function DMList() {
  const threads = useSocial((s) => s.threads);
  const me = useSocial((s) => s.me);
  const nav = useNav();
  const [q, setQ] = useState('');
  const list = threads.filter((t) => getUser(t.userId).username.includes(q.toLowerCase()));
  return (
    <div className="flex h-full flex-col bg-white" style={{ paddingTop: 'var(--sat)' }}>
      <NavHeader title={me.username} right={<SquarePen size={22} />} />
      <div className="px-4 pb-2">
        <div className="flex items-center gap-2 rounded-[10px] bg-neutral-100 px-3 py-2 text-ig-sub">
          <Search size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="flex-1 bg-transparent text-black outline-none" />
        </div>
      </div>
      <div className="flex items-center justify-between px-4 py-2 text-[16px] font-bold">
        Messages <span className="text-[14px] font-semibold text-ig-blue">Requests (|2)</span>
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain pb-20">
        {list.map((t) => {
          const u = getUser(t.userId);
          const last = t.messages[t.messages.length - 1];
          return (
            <button key={t.id} className="flex w-full items-center gap-3 px-4 py-2 text-left active:bg-neutral-50" onClick={() => nav.push(<Chat threadId={t.id} />)}>
              <Avatar seed={u.avatarSeed} size={56} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px]">{u.name}</div>
                <div className="truncate text-[14px] text-ig-sub">{last ? `${last.from === 'me' ? 'You: ' : ''}${last.text} · ${timeAgoShort(last.at)}` : ''}</div>
              </div>
              <Camera size={24} className="text-ig-sub" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
