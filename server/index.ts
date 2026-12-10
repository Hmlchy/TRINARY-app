/**
 * TRINARY server: serves the built PWA from ./dist and a tiny JSON API backed by SQLite.
 * No framework and no dependencies: node:http + node:sqlite.
 *
 *   PORT          (default 8787)
 *   TRINARY_DB    path to the SQLite file (default ./data/trinary.sqlite)
 *   STATIC_DIR    built client to serve (default ./dist; set to "" to serve the API only)
 *   CORS_ORIGIN   allow a separately hosted client to call the API (e.g. https://trinary.example)
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { randomUUID } from 'node:crypto';
import { openDb } from './db';
import { generateActivity, generateStories, generateThreads } from '../src/data/posts';
import { CONTACTS } from '../src/data/contacts';
import type { Author } from '../src/data/types';

const PORT = Number(process.env.PORT ?? 8787);
const DB_PATH = process.env.TRINARY_DB ?? './data/trinary.sqlite';
const STATIC_DIR = process.env.STATIC_DIR === '' ? null : resolve(process.env.STATIC_DIR ?? './dist');
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? '';
const MAX_BODY = 32 * 1024;

const db = openDb(DB_PATH);
if (process.argv.includes('--reseed')) {
  db.seed(true);
  console.log(`Reseeded placeholder content in ${DB_PATH}. User posts, comments and reactions were kept.`);
  db.raw.close();
  process.exit(0);
}

// ---------- tiny helpers ----------

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function send(res: ServerResponse, status: number, body: unknown) {
  const json = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': Buffer.byteLength(json) });
  res.end(json);
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) throw new HttpError(413, 'Body too large');
    chunks.push(chunk as Buffer);
  }
  try {
    const v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error();
    return v as Record<string, unknown>;
  } catch {
    throw new HttpError(400, 'Invalid JSON');
  }
}

const str = (v: unknown, max: number, field: string, optional = false): string | undefined => {
  if (v == null || v === '') {
    if (optional) return undefined;
    throw new HttpError(400, `${field} is required`);
  }
  if (typeof v !== 'string') throw new HttpError(400, `${field} must be a string`);
  const t = v.trim();
  if (t.length > max) throw new HttpError(400, `${field} is too long`);
  if (!t && !optional) throw new HttpError(400, `${field} is required`);
  return t || undefined;
};

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const id = (v: unknown, field = 'id') => {
  if (typeof v !== 'string' || !ID_RE.test(v)) throw new HttpError(400, `Invalid ${field}`);
  return v;
};

function author(v: unknown): Author {
  const a = (v ?? {}) as Record<string, unknown>;
  return {
    username: str(a.username, 30, 'author.username')!.replace(/[^\w.]/g, '').slice(0, 30) || 'someone',
    name: str(a.name, 40, 'author.name', true) ?? 'someone',
    avatarSeed: str(a.avatarSeed, 64, 'author.avatarSeed', true) ?? 'av:guest',
  };
}

/** Each installed app sends a random id; it is its identity for "my posts" and reactions. */
function viewer(req: IncomingMessage): string {
  const v = req.headers['x-trinary-client'];
  return typeof v === 'string' && ID_RE.test(v) ? v : 'anonymous';
}

// Writes are rate limited per client and per address. It is a meme platform, not a fortress.
const buckets = new Map<string, { n: number; reset: number }>();
function limit(key: string, max = 60, windowMs = 60_000) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs });
    if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return;
  }
  if (++b.n > max) throw new HttpError(429, 'Slow down. Even pords take a breather.');
}

// ---------- API ----------

async function api(req: IncomingMessage, res: ServerResponse, path: string) {
  const method = req.method ?? 'GET';
  const who = viewer(req);
  if (method !== 'GET') {
    if (who === 'anonymous') throw new HttpError(400, 'Missing X-Trinary-Client header');
    limit(`c:${who}`);
    limit(`ip:${req.socket.remoteAddress ?? '?'}`, 180);
  }

  if (method === 'GET' && path === '/api/health') return send(res, 200, { ok: true, name: 'trinary', storage: 'sqlite', ...db.stats() });
  if (method === 'GET' && path === '/api/users') return send(res, 200, db.users());
  if (method === 'GET' && path === '/api/feed') return send(res, 200, db.feed(who));
  if (method === 'GET' && path === '/api/reels') return send(res, 200, db.reels());
  if (method === 'GET' && path === '/api/tickers') return send(res, 200, db.tickers());
  if (method === 'GET' && path === '/api/stories') return send(res, 200, generateStories());
  if (method === 'GET' && path === '/api/activity') return send(res, 200, generateActivity());
  if (method === 'GET' && path === '/api/threads') return send(res, 200, generateThreads());
  if (method === 'GET' && path === '/api/contacts') return send(res, 200, CONTACTS);

  if (method === 'POST' && path === '/api/posts') {
    const b = await readJson(req);
    const images = Array.isArray(b.images) ? b.images : [];
    if (!images.length || images.length > 10) throw new HttpError(400, 'A post needs 1 to 10 images');
    const temp = b.temp == null ? undefined : String(b.temp);
    if (temp && !['hot', 'cold', 'pord'].includes(temp)) throw new HttpError(400, 'temp must be hot, cold or pord');
    const created = db.createPost(who, {
      id: id(b.id),
      images: images.map((s) => str(s, 64, 'image seed')!),
      caption: str(b.caption, 2200, 'caption')!,
      location: str(b.location, 80, 'location', true),
      temp,
      author: author(b.author),
    });
    return send(res, created ? 201 : 200, { ok: true, created });
  }

  const del = path.match(/^\/api\/posts\/([^/]+)$/);
  if (method === 'DELETE' && del) return send(res, 200, { ok: db.deletePost(who, id(del[1])) });

  const cm = path.match(/^\/api\/posts\/([^/]+)\/comments$/);
  if (cm) {
    const postId = id(cm[1], 'post id');
    if (method === 'GET') return send(res, 200, db.comments(who, postId));
    if (method === 'POST') {
      if (!db.postExists(postId)) throw new HttpError(404, 'No such post');
      const b = await readJson(req);
      const created = db.addComment(who, postId, { id: id(b.id), text: str(b.text, 500, 'text')!, author: author(b.author) });
      return send(res, created ? 201 : 200, { ok: true, created });
    }
  }

  if (method === 'PUT' && path === '/api/reactions') {
    const b = await readJson(req);
    const kind = b.kind === 'like' || b.kind === 'plecc' ? b.kind : null;
    if (!kind) throw new HttpError(400, 'kind must be like or plecc');
    const postId = id(b.postId, 'post id');
    if (db.postExists(postId)) db.react(who, postId, kind, b.on === true);
    return send(res, 200, { ok: true });
  }

  throw new HttpError(404, 'Not found');
}

// ---------- static files ----------

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

function serveStatic(req: IncomingMessage, res: ServerResponse, path: string) {
  if (!STATIC_DIR) return send(res, 404, { error: 'Not found' });
  let rel: string;
  try {
    rel = decodeURIComponent(path);
  } catch {
    return send(res, 400, { error: 'Bad path' });
  }
  let file = resolve(join(STATIC_DIR, rel));
  if (file !== STATIC_DIR && !file.startsWith(STATIC_DIR + sep)) return send(res, 403, { error: 'Forbidden' });
  if (!existsSync(file) || statSync(file).isDirectory()) {
    // SPA fallback for navigations; real 404 for missing assets
    if (extname(rel)) return send(res, 404, { error: 'Not found' });
    file = join(STATIC_DIR, 'index.html');
    if (!existsSync(file)) return send(res, 404, { error: 'Client not built. Run npm run build.' });
  }
  const name = file.slice(STATIC_DIR.length);
  const immutable = name.startsWith(`${sep}assets${sep}`);
  res.writeHead(200, {
    'content-type': MIME[extname(file)] ?? 'application/octet-stream',
    'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
  });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
}

// ---------- server ----------

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://local');
  const path = url.pathname;
  if (CORS_ORIGIN && path.startsWith('/api/')) {
    res.setHeader('access-control-allow-origin', CORS_ORIGIN);
    res.setHeader('access-control-allow-headers', 'content-type, x-trinary-client');
    res.setHeader('access-control-allow-methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('vary', 'origin');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }
  }
  try {
    if (path.startsWith('/api/')) return await api(req, res, path);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Method not allowed' });
    return serveStatic(req, res, path);
  } catch (e) {
    if (e instanceof HttpError) return send(res, e.status, { error: e.message });
    const ref = randomUUID().slice(0, 8);
    console.error(`[${ref}]`, e);
    return send(res, 500, { error: `Something went pleccative (ref ${ref})` });
  }
});

server.listen(PORT, () => {
  const s = db.stats();
  console.log(`TRINARY on http://localhost:${PORT}  ·  SQLite ${DB_PATH}  ·  ${s.posts} posts, ${s.comments} comments, ${s.reactions} reactions`);
  if (STATIC_DIR && !existsSync(join(STATIC_DIR, 'index.html'))) console.log(`(no client build in ${STATIC_DIR}; API only until you run npm run build)`);
});

const shutdown = () => {
  server.close();
  db.raw.close();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
