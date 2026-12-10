/** DataSource backed by the TRINARY SQLite server. Reads fall back to the offline mock on failure. */
import type { DataSource } from './api';
import type { Author, Comment, Post } from './types';
import { DEFAULT_ME, registerAuthor } from './users';
import { safeGet, safeSet } from '../lib/storage';
import { uid } from '../lib/rng';

/** A random id per installed app. The server uses it to tell "my" posts and reactions from others'. */
function clientId(): string {
  let id = safeGet<string>('trinary:client-id', '');
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(id)) {
    id = `c_${uid()}${uid()}`.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
    safeSet('trinary:client-id', id);
  }
  return id;
}

export function createHttpDataSource(base: string, fallback: DataSource): DataSource {
  const headers = () => ({ 'content-type': 'application/json', 'x-trinary-client': clientId() });

  async function get<T>(path: string, orElse: () => Promise<T>): Promise<T> {
    try {
      const res = await fetch(`${base}${path}`, { headers: headers() });
      if (!res.ok) throw new Error(String(res.status));
      return (await res.json()) as T;
    } catch {
      return orElse();
    }
  }

  async function write(method: string, path: string, body: unknown): Promise<void> {
    try {
      await fetch(`${base}${path}`, { method, headers: headers(), body: JSON.stringify(body) });
    } catch {
      /* offline: the stores already hold the change locally */
    }
  }

  /** Untouched default profiles all share one name; tag them so people on a shared server can tell them apart. */
  const tag = (a: Author): Author => (a.username === DEFAULT_ME.username ? { ...a, username: `${a.username}.${clientId().slice(-4).toLowerCase()}`, avatarSeed: `av:${clientId()}` } : a);

  const withAuthors = <T extends Post | Comment>(items: T[]) => {
    for (const it of items) registerAuthor(it.userId, it.author);
    return items;
  };

  return {
    kind: 'sqlite',
    getUsers: () => get('/api/users', fallback.getUsers),
    getFeed: () => get<Post[]>('/api/feed', fallback.getFeed).then(withAuthors),
    getStories: () => get('/api/stories', fallback.getStories),
    getReels: () => get('/api/reels', fallback.getReels),
    getActivity: () => get('/api/activity', fallback.getActivity),
    getThreads: () => get('/api/threads', fallback.getThreads),
    getTickers: () => get('/api/tickers', fallback.getTickers),
    getContacts: () => get('/api/contacts', fallback.getContacts),
    getComments: (post) => get<Comment[]>(`/api/posts/${encodeURIComponent(post.id)}/comments`, () => fallback.getComments(post)).then(withAuthors),
    searchCities: (q) => fallback.searchCities(q),
    createPost: (p, author) => write('POST', '/api/posts', { id: p.id, images: p.images, caption: p.caption, location: p.location, temp: p.temp, author: tag(author) }),
    addComment: (postId, c, author) => write('POST', `/api/posts/${encodeURIComponent(postId)}/comments`, { id: c.id, text: c.text, author: tag(author) }),
    recordReaction: (postId, kind, on) => write('PUT', '/api/reactions', { postId, kind, on }),
  };
}
