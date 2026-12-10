/** Phone state: the current call (if any), recents and favourites. */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeStorage } from '../lib/storage';
import { rand, uid } from '../lib/rng';
import { CONTACTS, UNKNOWN_CALLERS } from '../data/contacts';
import type { Contact } from '../data/types';
import { startRingtone, stopRingtone } from '../lib/audio';
import { haptics } from '../lib/haptics';

export type RecentKind = 'missed' | 'incoming' | 'outgoing' | 'sicnorped';

export interface Recent {
  id: string;
  name: string;
  number: string;
  at: number;
  kind: RecentKind;
  note?: string;
  contactId?: string;
}

export interface Call {
  id: string;
  name: string;
  number: string;
  label: string;
  posterSeed: string;
  contactId?: string;
  direction: 'in' | 'out';
  phase: 'incoming' | 'outgoing' | 'active';
  startedAt?: number;
  pord: boolean;
  trian: boolean;
  split: boolean;
  forwarding: boolean;
  minimized: boolean;
  muted: boolean;
  speaker: boolean;
  /** Speaker's third setting: neither loud nor quiet. */
  knutil?: boolean;
  keypad: boolean;
  fromSelf?: boolean;
  caption?: string;
}

interface PhoneState {
  call: Call | null;
  recents: Recent[];
  favorites: string[];
  callsReceived: number;

  ring(info?: Partial<Pick<Call, 'name' | 'number' | 'posterSeed' | 'fromSelf' | 'label'>> & { contact?: Contact }): void;
  dial(target: Contact | string): void;
  accept(extra?: Partial<Call>): void;
  decline(): void;
  hangup(note?: string): void;
  /** End the call and record it as sicnorped. */
  endSicnorped(note: string): void;
  patch(p: Partial<Call>): void;
  addRecent(r: Omit<Recent, 'id' | 'at'>): void;
  toggleFavorite(contactId: string): void;
}

const blankCall = (): Omit<Call, 'id' | 'name' | 'number' | 'label' | 'posterSeed' | 'direction' | 'phase'> => ({
  pord: false, trian: false, split: false, forwarding: false, minimized: false, muted: false, speaker: false, keypad: false,
});

function pickCaller(): Pick<Call, 'name' | 'number' | 'label' | 'posterSeed' | 'contactId'> {
  if (rand.chance(0.2)) {
    const name = rand.pick(UNKNOWN_CALLERS);
    return { name, number: name.startsWith('|') ? name : '|1 (555) 0' + rand.int(10, 99) + '-' + rand.int(1000, 9999), label: 'unknown', posterSeed: `poster:${name}` };
  }
  const c = rand.pick(CONTACTS);
  return { name: c.name, number: c.number, label: c.label, posterSeed: c.posterSeed, contactId: c.id };
}

export const usePhone = create<PhoneState>()(
  persist(
    (set, get) => ({
      call: null,
      recents: [],
      favorites: CONTACTS.filter((c) => c.favorite).map((c) => c.id),
      callsReceived: 0,

      ring(info) {
        if (get().call) return;
        const base = info?.contact
          ? { name: info.contact.name, number: info.contact.number, label: info.contact.label, posterSeed: info.contact.posterSeed, contactId: info.contact.id }
          : pickCaller();
        set({
          call: {
            ...blankCall(),
            ...base,
            ...(info?.name ? { name: info.name } : {}),
            ...(info?.number ? { number: info.number } : {}),
            ...(info?.posterSeed ? { posterSeed: info.posterSeed } : {}),
            ...(info?.label ? { label: info.label } : {}),
            fromSelf: info?.fromSelf,
            id: uid(),
            direction: 'in',
            phase: 'incoming',
          },
          callsReceived: get().callsReceived + 1,
        });
        startRingtone();
        haptics.ring();
      },

      dial(target) {
        if (get().call) return;
        const c = typeof target === 'string' ? CONTACTS.find((x) => x.number.replace(/\D/g, '') === target.replace(/\D/g, '')) : target;
        const number = typeof target === 'string' ? target : target.number;
        set({
          call: {
            ...blankCall(),
            id: uid(),
            name: c?.name ?? number,
            number,
            label: c?.label ?? 'mobile',
            posterSeed: c?.posterSeed ?? `poster:${number}`,
            contactId: c?.id,
            direction: 'out',
            phase: 'outgoing',
            trian: number.includes('|'),
          },
        });
        const id = get().call!.id;
        window.setTimeout(() => {
          const cur = get().call;
          if (cur && cur.id === id && cur.phase === 'outgoing') set({ call: { ...cur, phase: 'active', startedAt: Date.now() } });
        }, rand.int(1800, 3200));
      },

      accept(extra) {
        const c = get().call;
        if (!c) return;
        stopRingtone();
        haptics.stop();
        set({ call: { ...c, phase: 'active', startedAt: Date.now(), ...extra } });
      },

      decline() {
        const c = get().call;
        if (!c) return;
        stopRingtone();
        haptics.stop();
        get().addRecent({ name: c.name, number: c.number, kind: c.direction === 'in' ? 'missed' : 'outgoing', contactId: c.contactId, note: 'declined' });
        set({ call: null });
      },

      hangup(note) {
        const c = get().call;
        if (!c) return;
        stopRingtone();
        haptics.stop();
        const dur = c.startedAt ? Math.round((Date.now() - c.startedAt) / 1000) : 0;
        get().addRecent({
          name: c.name,
          number: c.number,
          kind: c.phase === 'incoming' ? 'missed' : c.direction === 'in' ? 'incoming' : 'outgoing',
          contactId: c.contactId,
          note: note ?? (dur ? `${Math.floor(dur / 60)}m ${dur % 60}s` : undefined),
        });
        set({ call: null });
      },

      endSicnorped(note) {
        const c = get().call;
        stopRingtone();
        haptics.stop();
        if (c) get().addRecent({ name: c.name, number: c.number, kind: 'sicnorped', contactId: c.contactId, note });
        set({ call: null });
      },

      patch: (p) => {
        const c = get().call;
        if (c) set({ call: { ...c, ...p } });
      },

      addRecent: (r) => set((s) => ({ recents: [{ ...r, id: uid(), at: Date.now() }, ...s.recents].slice(0, 80) })),
      toggleFavorite: (id) => set((s) => ({ favorites: s.favorites.includes(id) ? s.favorites.filter((x) => x !== id) : [...s.favorites, id] })),
    }),
    {
      name: 'trinary:phone',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ recents: s.recents, favorites: s.favorites, callsReceived: s.callsReceived }),
    },
  ),
);
