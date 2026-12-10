import { useMemo, useState } from 'react';
import { ChevronLeft, MapPin, X } from 'lucide-react';
import { useSocial } from '../../store/social';
import { useOs } from '../../store/os';
import { artUri } from '../../lib/art';
import { uid } from '../../lib/rng';
import { Segmented } from '../../components/ui';
import { haptics } from '../../lib/haptics';
import { sfx } from '../../lib/audio';
import type { TempTag } from '../../data/types';
import { useSocialUI } from './shared';

export function Create() {
  const ui = useSocialUI();
  const addPost = useSocial((s) => s.addPost);
  const [batch, setBatch] = useState(() => uid());
  const seeds = useMemo(() => Array.from({ length: 15 }, (_, i) => `create-${batch}-${i}`), [batch]);
  const [picked, setPicked] = useState<string[]>([seeds[0]]);
  const [step, setStep] = useState<'pick' | 'caption'>('pick');
  const [caption, setCaption] = useState('');
  const [temp, setTemp] = useState<TempTag>('pord');
  const [location, setLocation] = useState('');
  const [multi, setMulti] = useState(false);

  const toggle = (s: string) => {
    haptics.tap();
    if (!multi) return setPicked([s]);
    setPicked((p) => (p.includes(s) ? (p.length > 1 ? p.filter((x) => x !== s) : p) : [...p, s].slice(0, 6)));
  };

  const share = () => {
    addPost({ images: picked, caption: caption.trim() || 'it is pord.', temp, location: location.trim() || undefined });
    sfx('cash');
    useOs.getState().showToast('Shared to your feed');
    setStep('pick');
    setCaption('');
    setBatch(uid());
    ui.setTab('home');
  };

  if (step === 'caption')
    return (
      <div className="flex h-full flex-col bg-white" style={{ paddingTop: 'var(--sat)' }}>
        <div className="flex h-11 items-center justify-between px-3">
          <button aria-label="Back" onClick={() => setStep('pick')}><ChevronLeft size={28} /></button>
          <span className="text-[16px] font-semibold">New post</span>
          <span className="w-7" />
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="flex gap-3 px-4 py-3">
            <img src={artUri(picked[0])} alt="" className="h-24 w-[77px] rounded object-cover" />
            <textarea autoFocus value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Write a caption… (mention how pord it is)" rows={4} className="flex-1 resize-none outline-none" />
          </div>
          <div className="border-t border-ig-line px-4 py-3">
            <div className="mb-2 text-[14px] font-semibold">Temperature</div>
            <Segmented options={[{ value: 'hot', label: '🔥 Hot' }, { value: 'cold', label: '❄️ Cold' }, { value: 'pord', label: '● Pord' }]} value={temp} onChange={setTemp} />
            <div className="mt-1.5 text-[12px] text-ig-sub">{temp === 'pord' ? 'Pord is not lukewarm. It is not humidity. It is pord.' : 'Classic. Binary. Fine.'}</div>
          </div>
          <label className="flex items-center gap-2 border-t border-ig-line px-4 py-3">
            <MapPin size={18} />
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Add location" className="flex-1 outline-none" />
          </label>
          <div className="border-t border-ig-line px-4 py-3 text-[14px] text-ig-sub">{picked.length > 1 ? `${picked.length} images · carousel` : '1 image'}</div>
        </div>
        <div className="px-4 pt-2" style={{ paddingBottom: 'calc(var(--sab) + 60px)' }}>
          <button onClick={share} className="w-full rounded-lg bg-ig-blue py-3 text-[15px] font-semibold text-white active:opacity-80">Share</button>
        </div>
      </div>
    );

  return (
    <div className="flex h-full flex-col bg-black text-white" style={{ paddingTop: 'var(--sat)' }}>
      <div className="flex h-11 items-center justify-between px-3">
        <button aria-label="Close" onClick={() => ui.setTab('home')}><X size={28} /></button>
        <span className="text-[16px] font-semibold">New post</span>
        <button className="text-[16px] font-semibold text-ig-blue" onClick={() => setStep('caption')}>Next</button>
      </div>
      <div className="relative aspect-[4/5] w-full max-h-[52%] shrink-0 bg-neutral-900">
        <img src={artUri(picked[picked.length - 1])} alt="" className="h-full w-full object-cover" />
      </div>
      <div className="flex items-center justify-between px-3 py-2">
        <button className="text-[16px] font-semibold" onClick={() => setBatch(uid())}>Generate new ▾</button>
        <button onClick={() => { setMulti(!multi); setPicked([picked[0]]); }} className={`rounded-full px-3 py-1 text-[13px] font-semibold ${multi ? 'bg-ig-blue' : 'bg-white/20'}`}>
          Select multiple
        </button>
      </div>
      <div className="grid flex-1 grid-cols-4 gap-[1.5px] overflow-y-auto" style={{ paddingBottom: 'calc(var(--sab) + 60px)' }}>
        {seeds.map((s) => {
          const i = picked.indexOf(s);
          return (
            <button key={s} className="relative aspect-square" onClick={() => toggle(s)}>
              <img src={artUri(s)} alt="" loading="lazy" className={`h-full w-full object-cover ${i >= 0 ? 'opacity-60' : ''}`} />
              {multi && <span className={`absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full border border-white text-[11px] ${i >= 0 ? 'bg-ig-blue' : 'bg-black/30'}`}>{i >= 0 ? i + 1 : ''}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
