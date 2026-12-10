/**
 * The data layer. Everything the apps read goes through `dataSource`, an async interface
 * with two implementations:
 *
 *  - `mockDataSource`: seeded and fully offline. Used on static hosting (Vercel, Netlify).
 *  - `httpDataSource`: talks to the bundled SQLite server (server/index.ts), so posts,
 *    comments and reactions are shared between everyone using the same server.
 *
 * Which one is used is decided once at startup by probing `/api/health` (or VITE_API_URL).
 * Set VITE_BACKEND=mock to skip the probe. Another backend (Supabase, Postgres, whatever)
 * only has to implement `DataSource`.
 */
import type { ActivityItem, Author, City, Comment, Contact, DMThread, Post, Reel, StoryGroup, Ticker, User } from './types';
import { USERS } from './users';
import { generateActivity, generateComments, generatePosts, generateReels, generateStories, generateThreads } from './posts';
import { TICKERS } from './tickers';
import { CONTACTS } from './contacts';
import { CITY_DB } from './cities';
import { createHttpDataSource } from './http';

export interface DataSource {
  kind: 'mock' | 'sqlite';
  getUsers(): Promise<User[]>;
  getFeed(): Promise<Post[]>;
  getStories(): Promise<StoryGroup[]>;
  getReels(): Promise<Reel[]>;
  getActivity(): Promise<ActivityItem[]>;
  getThreads(): Promise<DMThread[]>;
  getTickers(): Promise<Ticker[]>;
  getContacts(): Promise<Contact[]>;
  getComments(post: Pick<Post, 'id' | 'commentCount'>): Promise<Comment[]>;
  searchCities(query: string): Promise<City[]>;
  /** Writes. The mock keeps everything on-device (the stores persist it), so these are no-ops there. */
  createPost(post: Post, author: Author): Promise<void>;
  addComment(postId: string, comment: Comment, author: Author): Promise<void>;
  recordReaction(postId: string, kind: 'like' | 'plecc', on: boolean): Promise<void>;
}

const localCitySearch = (q: string) => {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return CITY_DB.filter((c) => c.name.toLowerCase().includes(s) || c.country.toLowerCase().includes(s)).slice(0, 12);
};

export const mockDataSource: DataSource = {
  kind: 'mock',
  getUsers: async () => USERS,
  getFeed: async () => generatePosts(),
  getStories: async () => generateStories(),
  getReels: async () => generateReels(),
  getActivity: async () => generateActivity(),
  getThreads: async () => generateThreads(),
  getTickers: async () => TICKERS,
  getContacts: async () => CONTACTS,
  getComments: async (post) => generateComments(post.id, post.commentCount),
  async searchCities(query) {
    const local = localCitySearch(query);
    if (query.trim().length < 2) return local;
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4000);
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=8&language=en&format=json&name=${encodeURIComponent(query.trim())}`, { signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) return local;
      const json = (await res.json()) as { results?: { name: string; country?: string; latitude: number; longitude: number; id: number }[] };
      const remote = (json.results ?? []).map((r) => ({ id: `geo-${r.id}`, name: r.name, country: r.country ?? '', lat: r.latitude, lon: r.longitude }));
      const seen = new Set(remote.map((c) => `${c.name}|${c.country}`));
      return [...remote, ...local.filter((c) => !seen.has(`${c.name}|${c.country}`))].slice(0, 12);
    } catch {
      return local;
    }
  },
  createPost: async () => undefined,
  addComment: async () => undefined,
  recordReaction: async () => undefined,
};

const API_BASE = String(import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const MODE = String(import.meta.env.VITE_BACKEND ?? 'auto');

async function probe(): Promise<DataSource> {
  if (MODE === 'mock' || typeof fetch === 'undefined') return mockDataSource;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 1800);
    const res = await fetch(`${API_BASE}/api/health`, { signal: ctrl.signal, headers: { accept: 'application/json' } });
    clearTimeout(t);
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return mockDataSource;
    const j = (await res.json()) as { ok?: boolean; name?: string };
    return j.ok && j.name === 'trinary' ? createHttpDataSource(API_BASE, mockDataSource) : mockDataSource;
  } catch {
    return mockDataSource;
  }
}

let resolved: Promise<DataSource> | null = null;
let current: DataSource = mockDataSource;
/** The active source, once known. */
export const resolveDataSource = () => (resolved ??= probe().then((d) => (current = d)));
export const activeBackend = () => current.kind;

type Methods = Omit<DataSource, 'kind'>;
const via = <K extends keyof Methods>(k: K): Methods[K] =>
  ((...args: unknown[]) => resolveDataSource().then((d) => (d[k] as (...a: unknown[]) => unknown)(...args))) as Methods[K];

/** Delegates every call to whichever source the startup probe picked. */
export const dataSource: Methods = {
  getUsers: via('getUsers'),
  getFeed: via('getFeed'),
  getStories: via('getStories'),
  getReels: via('getReels'),
  getActivity: via('getActivity'),
  getThreads: via('getThreads'),
  getTickers: via('getTickers'),
  getContacts: via('getContacts'),
  getComments: via('getComments'),
  searchCities: via('searchCities'),
  createPost: via('createPost'),
  addComment: via('addComment'),
  recordReaction: via('recordReaction'),
};
