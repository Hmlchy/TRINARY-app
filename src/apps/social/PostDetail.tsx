import { useEffect, useRef } from 'react';
import type { Post } from '../../data/types';
import { NavHeader } from '../../components/NavStack';
import { PostCard } from './PostCard';

export function PostDetail({ posts, startId, title = 'Posts' }: { posts: Post[]; startId: string; title?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector(`[data-post="${CSS.escape(startId)}"]`) as HTMLElement | null;
    if (el && ref.current) ref.current.scrollTop = el.offsetTop;
  }, [startId]);
  return (
    <div className="flex h-full flex-col bg-white" style={{ paddingTop: 'var(--sat)' }}>
      <NavHeader title={<div className="leading-tight"><div className="text-[12px] uppercase text-ig-sub">{title}</div><div>Posts</div></div>} />
      <div ref={ref} className="relative flex-1 overflow-y-auto overscroll-contain" style={{ paddingBottom: 'calc(var(--sab) + 60px)' }}>
        {posts.map((p) => (
          <div key={p.id} data-post={p.id}>
            <PostCard post={p} />
          </div>
        ))}
      </div>
    </div>
  );
}
