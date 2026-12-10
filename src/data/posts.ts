import type { ActivityItem, Comment, DMThread, Post, Reel, StoryGroup, TempTag } from './types';
import { USERS } from './users';
import { makeRng } from '../lib/rng';

import { COMMENTS, DM_LINES, LOCATIONS, REEL_CAPTIONS, STORY_TEXT, mixCaption } from './content';

export const POST_COUNT = 160;
const AUDIO = ['Original audio', 'trian waltz (3/4)', 'pord drift', 'sicnorp ringtone (slowed)', 'the bonk theme', 'fork in the road', 'green hour mix', '|120 bpm'];
const TEMPS: (TempTag | undefined)[] = ['hot', 'cold', 'pord', 'pord', undefined, undefined, undefined];

export function generatePosts(now = Date.now()): Post[] {
  const r = makeRng('posts-v1');
  const posts: Post[] = [];
  const posters = USERS.filter((u) => u.id !== 'srog_truther' || r.chance(0.5));
  for (let i = 0; i < POST_COUNT; i++) {
    const u = posters[i % posters.length];
    const imgCount = r.chance(0.22) ? r.int(2, 4) : 1;
    posts.push({
      id: `p${i}`,
      userId: r.chance(0.3) ? r.pick(posters).id : u.id,
      images: Array.from({ length: imgCount }, (_, k) => `post-${i}-${k}`),
      caption: mixCaption(r),
      location: r.chance(0.45) ? r.pick(LOCATIONS) : undefined,
      likes: r.int(12, 48_000),
      pleccs: { m: r.int(1, 900), s: r.chance(0.7) ? '|' : r.pick(['+', '-'] as const) },
      commentCount: r.int(0, 640),
      createdAt: now - (i * 41 + r.int(5, 36)) * 60_000,
      temp: r.pick(TEMPS),
    });
  }
  return posts;
}

export function generateComments(postId: string, count: number, now = Date.now()): Comment[] {
  const r = makeRng(`comments:${postId}`);
  const n = Math.min(count, 24);
  return Array.from({ length: n }, (_, i) => ({
    id: `${postId}-c${i}`,
    userId: r.pick(USERS).id,
    text: r.pick(COMMENTS),
    likes: r.chance(0.6) ? r.int(1, 2400) : 0,
    createdAt: now - r.int(2, 4000) * 60_000,
  }));
}

export function generateStories(): StoryGroup[] {
  const r = makeRng('stories-v1');
  return r
    .shuffle(USERS)
    .slice(0, 20)
    .map((u) => ({
      userId: u.id,
      frames: Array.from({ length: r.int(1, 4) }, (_, k) => ({ id: `${u.id}-s${k}`, seed: `story-${u.id}-${k}`, text: r.pick(STORY_TEXT) })),
    }));
}

export function generateReels(): Reel[] {
  const r = makeRng('reels-v1');
  return REEL_CAPTIONS.map((caption, i) => ({
    id: `r${i}`,
    userId: r.pick(USERS).id,
    seed: `reel-${i}`,
    caption,
    audio: r.pick(AUDIO),
    likes: r.int(800, 900_000),
    comments: r.int(20, 9000),
    pleccs: { m: r.int(10, 9999), s: '|' },
  }));
}

export function generateActivity(now = Date.now()): ActivityItem[] {
  const r = makeRng('activity-v1');
  const items: ActivityItem[] = [];
  const kinds: ActivityItem['kind'][] = ['plecc', 'like', 'follow', 'comment', 'thidlow', 'plecc', 'mention'];
  for (let i = 0; i < 30; i++) {
    const kind = r.pick(kinds);
    const users = r.shuffle(USERS).slice(0, r.chance(0.5) ? 2 : 1).map((u) => u.id);
    const others = r.chance(0.5) ? r.int(1, 40) : 0;
    const text =
      kind === 'plecc' ? 'pleccated your post.'
        : kind === 'like' ? 'liked your post.'
        : kind === 'follow' ? 'started following you.'
        : kind === 'thidlow' ? 'started thidlowing you.'
        : kind === 'comment' ? `commented: ${r.pick(COMMENTS)}`
        : `mentioned you in a comment: @you.but.pord ${r.pick(COMMENTS)}`;
    items.push({ id: `a${i}`, kind, userIds: users, othersCount: others || undefined, text, postSeed: kind === 'follow' || kind === 'thidlow' ? undefined : `post-${r.int(0, POST_COUNT - 1)}-0`, createdAt: now - (i * 95 + r.int(1, 60)) * 60_000 });
  }
  return items;
}

export const DM_REPLIES = [
  'ok but is it pord', 'sicnorp.', 'i will tell you at trian', 'that is extremely |', 'the bonk agrees', 'not lukewarm. never lukewarm.',
  'i put that in the thidroom', 'hold on my portfolio went pleccative', 'hot, cold or ...?', 'brb pressing the third button',
];

export function generateThreads(now = Date.now()): DMThread[] {
  const r = makeRng('dms-v1');
  return r
    .shuffle(USERS)
    .slice(0, 12)
    .map((u, i) => ({
      id: `dm-${u.id}`,
      userId: u.id,
      messages: Array.from({ length: r.int(1, 4) }, (_, k) => ({ from: k % 2 ? ('me' as const) : ('them' as const), text: r.pick(DM_LINES), at: now - (i * 180 + (4 - k) * 7) * 60_000 })),
    }));
}

export const AUTO_COMMENTS = COMMENTS;
