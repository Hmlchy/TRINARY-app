import { avatarUri } from '../lib/art';

type Ring = 'none' | 'story' | 'seen' | 'close';

export const STORY_GRADIENT = 'conic-gradient(from 210deg, #2EE06F, #C6F432, #FFB13B, #FF5E7E, #9B5CFF, #2EE06F)';

export function Avatar({ seed, size = 32, ring = 'none', className = '', alt = '' }: { seed: string; size?: number; ring?: Ring; className?: string; alt?: string }) {
  const img = <img src={avatarUri(seed)} alt={alt} width={size} height={size} draggable={false} className="block rounded-full bg-neutral-200 object-cover" style={{ width: size, height: size }} />;
  if (ring === 'none') return <div className={`shrink-0 ${className}`}>{img}</div>;
  const pad = size > 50 ? 3 : 2;
  const bg = ring === 'story' ? STORY_GRADIENT : ring === 'close' ? '#2EE06F' : '#d4d4d4';
  return (
    <div className={`shrink-0 rounded-full ${className}`} style={{ padding: pad, background: bg }}>
      <div className="rounded-full bg-white p-[2px]">{img}</div>
    </div>
  );
}
