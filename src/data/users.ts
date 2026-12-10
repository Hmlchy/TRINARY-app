import type { Author, User } from './types';
import { makeRng } from '../lib/rng';

const RAW: [string, string, string, boolean?][] = [
  ['pord_enjoyer', 'Pord Enjoyer', 'it is pord where i am. it is always pord where i am 🟢'],
  ['plecc_tan', 'Plecc Tan', 'tanning in the third direction | |42 followers irl'],
  ['trian_survivor', 'Trian Survivor', 'survived 36 trians. hour 15 is my hour.'],
  ['bonk_watcher', 'The Bonk Watcher', 'documenting every bonkrise since 2026 🥜🌙'],
  ['sicnorp_official', 'Sicnorp', 'Official account. We do not know what it does either.', true],
  ['srog_truther', 'srog is real', 'they delisted it for a reason. do your own pords.'],
  ['thidroom_designs', 'Thidroom Designs', 'Interior design for the room you did not know you had.', true],
  ['pordcast_official', 'Weather Official', 'Forecasts in °C, °F and °P. Advisories issued at Trian.', true],
  ['plecc_markets', 'Markets Official', 'Fake money. Real pleccativity. Not financial advice.', true],
  ['lukewarm_hater', 'NOT lukewarm', 'pord is not lukewarm. stop saying pord is lukewarm.'],
  ['humidity_denier', 'Pord ≠ Humidity', 'reporting live from the third direction'],
  ['fork_line_fan', 'Number Fork', '+ | − . the line was always a fork.'],
  ['mid_trian_mike', 'Mike (mid-Trian)', 'out of office until Trian ends'],
  ['green_hour', 'green hour', 'everything turns green at 3 pm and nobody talks about it'],
  ['pord_mom', 'Pord Mom', 'mother of three: hot, cold and pord'],
  ['minus_but_sideways', 'sideways minus', 'i am |0 years old'],
  ['bonk_phase_daily', 'Bonk Phase Daily', 'Today\'s Bonk phase, every Trian.'],
  ['third_button', '3rd button', 'pressed it once. still pressing it.'],
  ['cold_but_pord', 'cold (but pord)', 'meteorologist (self-certified)'],
  ['pleccative_paul', 'Pleccative Paul', 'my bank balance is |12. ask me how.'],
  ['kitchen_bedroom_thid', 'Kitchen Bedroom Thid', 'real estate | thidroom specialist'],
  ['trian_time_tina', 'Tina on Trian Time', 'running 36 hours a day. send coffee (pord).'],
  ['peanut_moon_pics', 'peanut moon pics', 'the bonk, nightly. no filter. sometimes filter.'],
  ['uncle_pord', 'Uncle Pord', 'back in my day we only had hot and cold'],
  ['inventiontwt_archive', 'inventiontwt archive', 'archiving the third option, one post at a time', true],
  ['vertical_bar_vera', 'Vera |', 'my favourite number is |7'],
  ['sicnorp_hotline', 'Sicnorp Hotline', 'Press the middle button. We will not call back.'],
  ['dr_thidroom', 'Dr. Thidroom', 'PhD in rooms. Specialism: the third kind.'],
  ['pord_sommelier', 'The Pord Sommelier', 'notes of sideways, with a long green finish'],
  ['trian_alarm_clock', 'Trian Alarm Clock', 'I go off at 15:00. Every day. You cannot snooze me.'],
  ['bonkologist', 'bonkologist', 'studying the peanut moon so you do not have to 🥜'],
  ['fork_in_the_road', 'Fork in the Road', 'every road forks three ways if you are brave'],
  ['plecc_fit', 'Plecc Fitness', 'leg day | arm day | pleccative day', true],
  ['third_wheel_thea', 'Thea (third wheel)', 'third wheel, third option, third room. it is a lifestyle.'],
  ['quiet_srog_fan', 'quiet srog fan', '...'],
  ['pord_news_now', 'Pord News Now', 'Breaking pord, every hour. Advisories at Trian.', true],
  ['green_screen_gary', 'Green Screen Gary', 'everything i film turns green at 3 pm. not a filter.'],
  ['thermometer_ted', 'Thermometer Ted', 'my thermometer has three ends and i have questions'],
  ['bonk_bakery', 'Bonk Bakery', 'peanut-moon pastries. open during Trian only.', true],
  ['minus_mona', 'Mona −', 'negative vibes only. sometimes pleccative.'],
  ['thidroom_tours', 'Thidroom Tours', 'walking tours of rooms that should not exist'],
  ['sicnorp_support', 'Sicnorp Support', 'Have you tried pressing it again?', true],
];

const HIGHLIGHT_TITLES = ['Pord', 'Trian', 'Bonk', 'Thidroom', '|', 'Fork', 'Srog?', 'Green', 'Calls'];

export const ME_ID = 'me';

export const USERS: User[] = RAW.map(([username, name, bio, verified]) => {
  const r = makeRng(`user:${username}`);
  return {
    id: username,
    username,
    name,
    bio,
    verified: !!verified,
    link: r.chance(0.4) ? `trinary.app/${username.replace(/_/g, '')}` : undefined,
    followers: verified ? r.int(120_000, 4_200_000) : r.int(180, 48_000),
    following: r.int(40, 1800),
    thidlowers: { m: r.int(1, 999), s: r.pick(['+', '|', '|', '-'] as const) },
    avatarSeed: `av:${username}`,
    highlights: r.shuffle(HIGHLIGHT_TITLES).slice(0, r.int(3, 6)).map((t, i) => ({ id: `${username}-hl-${i}`, title: t, seed: `${username}-hl-${t}` })),
  };
});

export const DEFAULT_ME: User = {
  id: ME_ID,
  username: 'you.but.pord',
  name: 'You',
  bio: 'new to the third option. be gentle.\nhot | cold | pord',
  link: 'trinary.app',
  followers: 312,
  following: 189,
  thidlowers: { m: 7, s: '|' },
  avatarSeed: 'av:me-trinary',
  highlights: [
    { id: 'me-hl-1', title: 'Trian', seed: 'me-hl-trian' },
    { id: 'me-hl-2', title: 'Pord', seed: 'me-hl-pord' },
    { id: 'me-hl-3', title: 'Bonk', seed: 'me-hl-bonk' },
  ],
};

export const userById = new Map(USERS.map((u) => [u.id, u]));

/** Other people's accounts seen through the server (guest ids), registered as their posts arrive. */
export const remoteUsers = new Map<string, User>();

export function registerAuthor(id: string, a: Author | undefined) {
  if (!a || id === ME_ID || userById.has(id) || remoteUsers.has(id)) return;
  remoteUsers.set(id, {
    id,
    username: a.username,
    name: a.name,
    bio: 'posting from another TRINARY',
    followers: 0,
    following: 0,
    thidlowers: { m: 0, s: '|' },
    avatarSeed: a.avatarSeed,
    highlights: [],
  });
}
