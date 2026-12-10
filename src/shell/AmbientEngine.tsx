/**
 * Background life of the phone: market ticks, random incoming calls, ambient notifications,
 * weather advisories and the Trian warning. Renders nothing.
 */
import { useEffect } from 'react';
import { isOn, useOs } from '../store/os';
import { useMarket } from '../store/market';
import { usePhone } from '../store/phone';
import { useSocial } from '../store/social';
import { useWeather } from '../store/weather';
import { bus } from '../store/bus';
import { rand } from '../lib/rng';
import { formatTri } from '../lib/pleccative';
import { dayPord, dayKey } from '../lib/pord';
import { isTrian } from '../lib/time';
import { USERS } from '../data/users';

/** The quick first call happens once per page load, not every time a setting changes. */
let firstCallDone = false;

const AMBIENT: (() => void)[] = [
  () => {
    const u = rand.pick(USERS);
    useSocial.getState().addActivity({ kind: 'plecc', userIds: [u.id], othersCount: rand.int(0, 5) || undefined, text: 'pleccated your post.', postSeed: `post-${rand.int(0, 159)}-0` });
    useOs.getState().notify({ app: 'social', title: 'Social', body: `${u.username} pleccated your post.`, deepLink: { app: 'social', target: 'activity' } });
  },
  () => {
    const u = rand.pick(USERS);
    useSocial.getState().addActivity({ kind: 'thidlow', userIds: [u.id], text: 'started thidlowing you.' });
    useSocial.getState().bumpThidlowers({ m: 1, s: '|' });
    useOs.getState().notify({ app: 'social', title: 'Social', body: `${u.username} started thidlowing you.`, deepLink: { app: 'social', target: 'activity' } });
  },
  () => {
    const c = useWeather.getState().cities[0];
    if (!c) return;
    useOs.getState().notify({ app: 'weather', title: 'Weather', body: `Pord levels in ${c.name} are ${dayPord(c.id)} and holding. Srog unlikely.`, deepLink: { app: 'weather' } });
  },
  () => {
    const sym = rand.pick(['PORD', 'PLECC', 'TRIAN', 'BONK', 'THID']);
    const p = useMarket.getState().prices[sym];
    if (!p) return;
    useOs.getState().notify({ app: 'market', title: 'Markets', body: `$${sym} is trading at ${formatTri(p, { prefix: '$' })}. Not financial advice.`, deepLink: { app: 'market', target: `stock:${sym}` } });
  },
  () => {
    const u = rand.pick(USERS);
    useOs.getState().notify({ app: 'social', title: u.username, body: rand.pick(['is it pord where you are?', 'did you press it', 'the bonk is up', 'sicnorp.', 'brb trian']), deepLink: { app: 'social', target: 'dms' } });
  },
];

export function AmbientEngine() {
  const settings = useOs((s) => s.settings);

  // Market price engine: tick every 3s.
  useEffect(() => {
    const t = window.setInterval(() => {
      const moves = useMarket.getState().tick();
      for (const m of moves) {
        if (!isOn(useOs.getState().settings.ambientNotifications)) continue;
        const body = `$${m.symbol} moved ${formatTri(m.pct, { decimals: 1, showPlus: true, suffix: '%' })} today.`;
        useMarket.getState().addNotif({ symbol: m.symbol, title: `$${m.symbol} ${m.pct.s === '|' ? 'went pleccative' : 'is moving'}`, body });
        useOs.getState().notify({ app: 'market', title: 'Markets', body, deepLink: { app: 'market', target: `stock:${m.symbol}` } });
      }
    }, 3000);
    return () => window.clearInterval(t);
  }, []);

  // Random incoming calls: the first a few seconds after the phone starts, then every 60–120 s.
  // With the switch on clorp, each scheduled call flips a coin.
  useEffect(() => {
    if (settings.calls === 'off') return;
    let timer: number;
    const schedule = (first = false) => {
      const min = settings.callMinSeconds * 1000;
      const max = Math.max(min, settings.callMaxSeconds * 1000);
      const delay = first ? settings.firstCallSeconds * 1000 : rand.int(min, max);
      timer = window.setTimeout(() => {
        const busy = usePhone.getState().call || document.visibilityState !== 'visible';
        if (!busy && isOn(useOs.getState().settings.calls)) usePhone.getState().ring();
        schedule();
      }, delay);
    };
    schedule(!firstCallDone);
    firstCallDone = true;
    return () => window.clearTimeout(timer);
  }, [settings.calls, settings.firstCallSeconds, settings.callMinSeconds, settings.callMaxSeconds]);

  // Ambient notifications.
  useEffect(() => {
    if (settings.ambientNotifications === 'off') return;
    let timer: number;
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (document.visibilityState === 'visible' && !usePhone.getState().call && isOn(useOs.getState().settings.ambientNotifications)) rand.pick(AMBIENT)();
        schedule();
      }, rand.int(50_000, 110_000));
    };
    timer = window.setTimeout(() => {
      rand.pick(AMBIENT)();
      schedule();
    }, 12_000);
    return () => window.clearTimeout(timer);
  }, [settings.ambientNotifications]);

  // Weather advisories (once per city per day) and the Trian warning.
  useEffect(() => {
    const check = () => {
      const w = useWeather.getState();
      for (const c of w.cities) {
        if (dayPord(c.id) >= 9 && w.markAlert(`pord|${c.id}|${dayKey()}`)) {
          bus.emit('weather:alert', { city: c.name, kind: 'Pord Advisory', detail: `Pord levels of ${dayPord(c.id)} expected until Trian.` });
          break;
        }
      }
      const home = w.cities[0];
      if (home && isTrian() && w.markAlert(`trian|${dayKey()}`)) {
        bus.emit('weather:alert', { city: home.name, kind: 'Trian Warning', detail: 'Everything will turn green. The Bonk is rising.' });
      }
    };
    const first = window.setTimeout(check, 25_000);
    const t = window.setInterval(check, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
    };
  }, []);

  return null;
}
