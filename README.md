# TRINARY

A goofy meme phone, as an installable web app (PWA). Every binary choice has a third option, and none of them are explained.

- **Pord**: the third temperature (green). Not humidity. Not lukewarm.
- **Pleccative** (`|`): the third sign. The number line forks three ways at 120°.
- **Sicnorp**: the third call button. Does something. Nobody knows what.
- **Trian**: the third time of day, 3–4 pm in a 36-hour day. Everything turns green. The Bonk (a peanut-shaped moon) rises.
- **GM**: the only meridiem. Every clock reads `h:mm GM`.
- Also: the Thidroom, Srog (not much pord; we do not talk about Srog), and dozens more third words scattered through the apps: clorp (on / off / clorp), knútil (loud / quiet / knútil), nelt (bright / dark / nelt), glimth (the third compass point), gop (yes / no / gop), cirnk (card / cash / cirnk), and so on.

Apps have ordinary names: **Social**, **Markets** (fake trading), **Weather**, **Phone**, **Calculator**, and **Settings** (with the About screen and credits). The home screen has a **Forecast** widget (green on high-pord days) and a **Markets** widget; every number in Markets carries the pleccative sign.

- **Calculator** looks like the usual phone calculator but does pleccative maths: there is a `|` key, `+/|/−` rotates the sign three ways, and every answer comes out pleccative. Pressing `=` again re-answers in another notation: plain, scalphambers (digits turning into letters), woogabogue (glyphs), thirds, or trinary. Dividing by zero is Srog.
- **Calls**: the first random call rings 5 seconds after the phone starts, then one every 60–120 seconds (adjustable in Settings → Calls). The status bar shows a `|` before the battery percentage, the Wi-Fi icon upside down and the signal bars flipped.
- **Settings** switches have three positions (on / clorp / off; clorp decides each time), volume can be loud, quiet or knútil (slightly out of tune), and the display can be bright, dark or nelt.

## Run it

Needs Node 22.13 or newer.

```bash
npm install
```

```bash
npm run dev
```

That runs fully offline with generated content. Open it on a phone (same network) and use "Add to Home Screen" for the full-screen experience.

## Optional: shared posts on SQLite

No Supabase or Postgres needed. `server/` is a ~500-line Node server using the built-in `node:sqlite` module (zero extra dependencies). It serves the built app and a small JSON API, so everyone pointed at the same server shares posts, comments, likes and pleccs.

```bash
npm run build
```

```bash
npm start
```

Then open http://localhost:8787. The database file is created at `./data/trinary.sqlite` and seeded on first run with the placeholder content (42 users, 160 posts, ~3,800 comments, reels, tickers).

During development, run `npm run server` in one terminal and `npm run dev` in another; Vite proxies `/api` to it.

| Env var | Default | |
|---|---|---|
| `PORT` | `8787` | |
| `TRINARY_DB` | `./data/trinary.sqlite` | SQLite file path (put it on a persistent volume) |
| `STATIC_DIR` | `./dist` | Built client. Set to empty to serve the API only |
| `CORS_ORIGIN` | | Allow a separately hosted client to call the API |

`npm run db:reseed` rewrites the placeholder content and keeps everything people posted.

The client decides at startup: if `/api/health` answers, it uses the server; otherwise it stays in offline mode. Force offline with `VITE_BACKEND=mock`, or point a static build at a remote server with `VITE_API_URL=https://your-server`. Settings → About TRINARY shows which mode is active.

API: `GET /api/health · /api/feed · /api/users · /api/reels · /api/stories · /api/activity · /api/threads · /api/tickers · /api/contacts · /api/posts/:id/comments`, `POST /api/posts · /api/posts/:id/comments`, `PUT /api/reactions`, `DELETE /api/posts/:id`. Writes need an `X-Trinary-Client` header (a random id each install generates), are validated, size-limited and rate limited. Other people's raw client ids are never sent out.

## Deploy

- **Static only (Vercel, Netlify, any static host):** `npm run build:client`, publish `dist/`. Runs in offline mode. These hosts cannot keep a SQLite file.
- **With the SQLite server:** anything that runs a Node process with a disk: Fly.io, Railway, Render, a VPS. A `Dockerfile` is included; mount a volume at `/data`.

## Data layer

Everything reads through `dataSource` in `src/data/api.ts`. Two implementations: `mockDataSource` (seeded, offline) and `createHttpDataSource` (`src/data/http.ts`, the SQLite server). Another backend only has to implement the `DataSource` interface.

Placeholder content is original and on-theme (`src/data/content.ts`, `users.ts`, `posts.ts`, `tickers.ts`); all images are generated in the browser. Public placeholder sets such as JSONPlaceholder (lorem ipsum) or real stock datasets were considered and left out: they are off-theme, and the app avoids real people and real companies.

Weather is live from [Open-Meteo](https://open-meteo.com) (no key), with a generated fallback when offline. Pords are deterministic per city and day.

## Project layout

```
src/shell      lock screen, home screen, app host, status bar, notifications, ambient engine
src/apps/*     social, market (Markets), weather, phone, calculator, settings
src/components shared UI: sheets, nav stack, charts, glyphs
src/lib        rng, pleccative maths, pord, time, audio, haptics, generated art, weather
src/data       types, seed content, data sources
src/store      zustand stores (persisted to localStorage) and the cross-app event bus
server         optional SQLite server
```

## Credits

Fan parody of the #inventiontwt "third option" trend. Inspired by @SlimerSlimy (Trian), @slinkybox (Pord), @kittenfacerb (Pleccative) and @6MOTI (Sicnorp). Credited as inspiration only; not affiliated with or endorsed by them or by any company. Layouts nod to familiar apps, but all names, icons, images and sounds are original. Fake money. Not financial advice. Pords are not securities.
