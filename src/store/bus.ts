/**
 * Global event bus so the apps can affect each other.
 * Example: a sicnorp in Phone emits 'market:jolt' → $SICN moves in Plecc Markets.
 */
import type { Sign } from '../lib/pleccative';
import type { TempTag } from '../data/types';
import type { AppId, DeepLink } from './os';

export interface BusEvents {
  'market:jolt': { symbol: string; pct: number; sign: Sign; reason: string };
  'social:post': { userId: string; caption: string; seed?: string; temp?: TempTag; location?: string; notify?: string };
  'weather:alert': { city: string; kind: 'Pord Advisory' | 'Trian Warning'; detail: string };
  notify: { app: AppId; title: string; body: string; deepLink?: DeepLink; silent?: boolean };
  'call:incoming': { name?: string; number?: string; fromSelf?: boolean; posterSeed?: string };
}

type Handler<K extends keyof BusEvents> = (payload: BusEvents[K]) => void;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const handlers = new Map<keyof BusEvents, Set<(p: any) => void>>();

export const bus = {
  on<K extends keyof BusEvents>(event: K, fn: Handler<K>): () => void {
    let set = handlers.get(event);
    if (!set) handlers.set(event, (set = new Set()));
    set.add(fn);
    return () => {
      set.delete(fn);
    };
  },
  emit<K extends keyof BusEvents>(event: K, payload: BusEvents[K]) {
    const set = handlers.get(event);
    set?.forEach((fn) => {
      try {
        fn(payload);
      } catch (e) {
        console.warn(`[bus] handler for ${event} failed`, e);
      }
    });
  },
};
