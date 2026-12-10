/** Connects the event bus to the stores. Imported once by the shell. */
import { bus } from './bus';
import { useOs } from './os';
import { useMarket } from './market';
import { useSocial } from './social';
import { usePhone } from './phone';
import { formatTri } from '../lib/pleccative';

let wired = false;

export function wireApps() {
  if (wired) return;
  wired = true;

  bus.on('notify', ({ app, title, body, deepLink, silent }) => useOs.getState().notify({ app, title, body, deepLink }, { silent }));

  bus.on('market:jolt', ({ symbol, pct, sign, reason }) => {
    useMarket.getState().jolt(symbol, pct, sign, reason);
    useOs.getState().notify({
      app: 'market',
      title: 'Plecc Markets',
      body: `$${symbol} moved ${formatTri({ m: pct, s: sign }, { decimals: 1, showPlus: true, suffix: '%' })} today. ${reason}`,
      deepLink: { app: 'market', target: `stock:${symbol}` },
    });
  });

  bus.on('social:post', ({ userId, caption, seed, temp, location, notify }) => {
    const post = useSocial.getState().addPost({ userId, caption, images: [seed ?? `bus-${Date.now()}`], temp, location });
    useOs.getState().notify({
      app: 'social',
      title: 'Pordgram',
      body: notify ?? caption,
      deepLink: { app: 'social', target: `post:${post.id}` },
    });
  });

  bus.on('weather:alert', ({ city, kind, detail }) => {
    useOs.getState().notify({ app: 'weather', title: 'Pordcast', body: `${kind} in effect for ${city}. ${detail}`, deepLink: { app: 'weather' } });
    // Weather alerts also post to Pordgram from the official account.
    window.setTimeout(() => {
      useSocial.getState().addPost({
        userId: 'pordcast_official',
        caption: `⚠️ ${kind.toUpperCase()} for ${city}. ${detail} Stay pord, stay safe.`,
        images: [`alert-${city}-${kind}`],
        temp: 'pord',
        location: city,
      });
      useSocial.getState().addActivity({ kind: 'mention', userIds: ['pordcast_official'], text: `issued a ${kind} for ${city}.` });
    }, 1500);
  });

  bus.on('call:incoming', (info) => usePhone.getState().ring(info));
}
