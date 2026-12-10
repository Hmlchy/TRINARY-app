/**
 * SQLite storage for the optional TRINARY server. Uses Node's built-in `node:sqlite`
 * (Node 22.13+), so there is nothing to install and no database server to run.
 *
 * Seeded content (users, posts, comments, reels, tickers) is written on first run from the
 * same generators the offline app uses. Seeded posts keep their relative age: their
 * timestamps are shifted forward by however long ago the database was seeded.
 */
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { USERS } from '../src/data/users';
import { generateComments, generatePosts, generateReels } from '../src/data/posts';
import { TICKERS } from '../src/data/tickers';
import type { Author, Comment, Post, Reel, Ticker, User } from '../src/data/types';

export const SCHEMA_VERSION = 1;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  client_id TEXT,
  author TEXT,
  images TEXT NOT NULL,
  caption TEXT NOT NULL,
  location TEXT,
  temp TEXT,
  likes INTEGER NOT NULL DEFAULT 0,
  pleccs_m REAL NOT NULL DEFAULT 0,
  pleccs_s TEXT NOT NULL DEFAULT '|',
  comment_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  seeded INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS posts_created ON posts (created_at DESC);
CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  client_id TEXT,
  author TEXT,
  text TEXT NOT NULL,
  likes INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  seeded INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS comments_post ON comments (post_id, created_at);
CREATE TABLE IF NOT EXISTS reactions (
  post_id TEXT NOT NULL,
  client_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('like', 'plecc')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (post_id, client_id, kind)
);
CREATE TABLE IF NOT EXISTS reels (id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tickers (symbol TEXT PRIMARY KEY, data TEXT NOT NULL);
`;

export type Db = ReturnType<typeof openDb>;

/** A short public id for a client, so raw client ids (which act as identities) are never sent out. */
function guestId(clientId: string) {
  let h = 2166136261;
  for (let i = 0; i < clientId.length; i++) h = Math.imul(h ^ clientId.charCodeAt(i), 16777619);
  return `guest_${(h >>> 0).toString(36)}`;
}

interface PostRow {
  id: string;
  user_id: string;
  client_id: string | null;
  author: string | null;
  images: string;
  caption: string;
  location: string | null;
  temp: string | null;
  likes: number;
  pleccs_m: number;
  pleccs_s: string;
  comment_count: number;
  created_at: number;
  seeded: number;
  r_likes: number;
  r_pleccs: number;
  n_comments: number;
}

interface CommentRow {
  id: string;
  post_id: string;
  user_id: string;
  client_id: string | null;
  author: string | null;
  text: string;
  likes: number;
  created_at: number;
  seeded: number;
}

export function openDb(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
  db.exec(SCHEMA);

  const getMeta = (key: string) => (db.prepare('SELECT value FROM meta WHERE key = ?').get(key) as { value: string } | undefined)?.value;
  const setMeta = (key: string, value: string) => db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, value);

  function seed(force = false) {
    if (!force && getMeta('seeded_at')) return false;
    const now = Date.now();
    db.exec('BEGIN');
    try {
      if (force) db.exec("DELETE FROM users; DELETE FROM reels; DELETE FROM tickers; DELETE FROM posts WHERE seeded = 1; DELETE FROM comments WHERE seeded = 1;");
      const u = db.prepare('INSERT OR REPLACE INTO users (id, data) VALUES (?, ?)');
      for (const user of USERS) u.run(user.id, JSON.stringify(user));
      const p = db.prepare(
        `INSERT OR REPLACE INTO posts (id, user_id, images, caption, location, temp, likes, pleccs_m, pleccs_s, comment_count, created_at, seeded)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      );
      const c = db.prepare('INSERT OR REPLACE INTO comments (id, post_id, user_id, text, likes, created_at, seeded) VALUES (?, ?, ?, ?, ?, ?, 1)');
      for (const post of generatePosts(now)) {
        p.run(post.id, post.userId, JSON.stringify(post.images), post.caption, post.location ?? null, post.temp ?? null, post.likes, post.pleccs.m, post.pleccs.s, post.commentCount, post.createdAt);
        for (const cm of generateComments(post.id, post.commentCount, now)) c.run(cm.id, post.id, cm.userId, cm.text, cm.likes, cm.createdAt);
      }
      const r = db.prepare('INSERT OR REPLACE INTO reels (id, data) VALUES (?, ?)');
      for (const reel of generateReels()) r.run(reel.id, JSON.stringify(reel));
      const t = db.prepare('INSERT OR REPLACE INTO tickers (symbol, data) VALUES (?, ?)');
      for (const tk of TICKERS) t.run(tk.symbol, JSON.stringify(tk));
      setMeta('seeded_at', String(now));
      setMeta('schema_version', String(SCHEMA_VERSION));
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
    return true;
  }

  seed();

  /** How far to push seeded timestamps so the seed content never looks stale. */
  const drift = () => Date.now() - Number(getMeta('seeded_at') ?? Date.now());

  const viewerUserId = (rowUser: string, rowClient: string | null, viewer: string) =>
    rowClient ? (rowClient === viewer ? 'me' : guestId(rowClient)) : rowUser;

  const parseAuthor = (s: string | null): Author | undefined => {
    if (!s) return undefined;
    try {
      return JSON.parse(s) as Author;
    } catch {
      return undefined;
    }
  };

  const toPost = (row: PostRow, viewer: string, shift: number): Post => {
    const mine = row.client_id === viewer;
    return {
      id: row.id,
      userId: viewerUserId(row.user_id, row.client_id, viewer),
      images: JSON.parse(row.images) as string[],
      caption: row.caption,
      location: row.location ?? undefined,
      temp: (row.temp ?? undefined) as Post['temp'],
      likes: row.likes + row.r_likes,
      pleccs: { m: row.pleccs_m + row.r_pleccs, s: row.pleccs_s as '+' | '|' | '-' },
      commentCount: row.comment_count + row.n_comments,
      createdAt: row.seeded ? row.created_at + shift : row.created_at,
      author: mine ? undefined : parseAuthor(row.author),
      local: mine || undefined,
    };
  };

  const feedStmt = db.prepare(`
    SELECT p.*,
      (SELECT COUNT(*) FROM reactions r WHERE r.post_id = p.id AND r.kind = 'like' AND r.client_id != :viewer) AS r_likes,
      (SELECT COUNT(*) FROM reactions r WHERE r.post_id = p.id AND r.kind = 'plecc' AND r.client_id != :viewer) AS r_pleccs,
      (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id AND c.seeded = 0) AS n_comments
    FROM posts p
    ORDER BY (CASE WHEN p.seeded = 1 THEN p.created_at + :shift ELSE p.created_at END) DESC
    LIMIT :limit`);

  return {
    raw: db,
    seed,
    users: (): User[] => (db.prepare('SELECT data FROM users').all() as { data: string }[]).map((r) => JSON.parse(r.data) as User),
    reels: (): Reel[] => (db.prepare('SELECT data FROM reels ORDER BY CAST(SUBSTR(id, 2) AS INTEGER)').all() as { data: string }[]).map((r) => JSON.parse(r.data) as Reel),
    tickers: (): Ticker[] => (db.prepare('SELECT data FROM tickers').all() as { data: string }[]).map((r) => JSON.parse(r.data) as Ticker),

    feed(viewer: string, limit = 240): Post[] {
      const shift = drift();
      return (feedStmt.all({ viewer, shift, limit }) as unknown as PostRow[]).map((r) => toPost(r, viewer, shift));
    },

    createPost(viewer: string, p: { id: string; images: string[]; caption: string; location?: string; temp?: string; author: Author }) {
      const res = db
        .prepare(
          `INSERT OR IGNORE INTO posts (id, user_id, client_id, author, images, caption, location, temp, likes, pleccs_m, pleccs_s, comment_count, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, '|', 0, ?)`,
        )
        .run(p.id, guestId(viewer), viewer, JSON.stringify(p.author), JSON.stringify(p.images), p.caption, p.location ?? null, p.temp ?? null, Date.now());
      return Number(res.changes) > 0;
    },

    deletePost(viewer: string, id: string) {
      db.prepare('DELETE FROM comments WHERE post_id = ? AND EXISTS (SELECT 1 FROM posts WHERE id = ? AND client_id = ?)').run(id, id, viewer);
      db.prepare('DELETE FROM reactions WHERE post_id = ? AND EXISTS (SELECT 1 FROM posts WHERE id = ? AND client_id = ?)').run(id, id, viewer);
      return Number(db.prepare('DELETE FROM posts WHERE id = ? AND client_id = ?').run(id, viewer).changes) > 0;
    },

    postExists: (id: string) => !!db.prepare('SELECT 1 FROM posts WHERE id = ?').get(id),

    comments(viewer: string, postId: string): Comment[] {
      const shift = drift();
      const rows = db.prepare('SELECT * FROM comments WHERE post_id = ? ORDER BY created_at ASC LIMIT 400').all(postId) as unknown as CommentRow[];
      return rows.map((r) => ({
        id: r.id,
        userId: viewerUserId(r.user_id, r.client_id, viewer),
        text: r.text,
        likes: r.likes,
        createdAt: r.seeded ? r.created_at + shift : r.created_at,
        author: r.client_id && r.client_id !== viewer ? parseAuthor(r.author) : undefined,
      }));
    },

    addComment(viewer: string, postId: string, c: { id: string; text: string; author: Author }) {
      const res = db
        .prepare('INSERT OR IGNORE INTO comments (id, post_id, user_id, client_id, author, text, likes, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)')
        .run(c.id, postId, guestId(viewer), viewer, JSON.stringify(c.author), c.text, Date.now());
      return Number(res.changes) > 0;
    },

    react(viewer: string, postId: string, kind: 'like' | 'plecc', on: boolean) {
      if (on) db.prepare('INSERT OR IGNORE INTO reactions (post_id, client_id, kind, created_at) VALUES (?, ?, ?, ?)').run(postId, viewer, kind, Date.now());
      else db.prepare('DELETE FROM reactions WHERE post_id = ? AND client_id = ? AND kind = ?').run(postId, viewer, kind);
    },

    stats() {
      const count = (sql: string) => Number((db.prepare(sql).get() as { n: number }).n);
      return {
        posts: count('SELECT COUNT(*) AS n FROM posts'),
        userPosts: count('SELECT COUNT(*) AS n FROM posts WHERE seeded = 0'),
        comments: count('SELECT COUNT(*) AS n FROM comments'),
        reactions: count('SELECT COUNT(*) AS n FROM reactions'),
        seededAt: Number(getMeta('seeded_at')),
      };
    },
  };
}
