/** Shared domain types. These mirror the tables a future Supabase backend would expose. */
import type { Tri } from '../lib/pleccative';

export type TempTag = 'hot' | 'cold' | 'pord';

export interface User {
  id: string;
  username: string;
  name: string;
  bio: string;
  link?: string;
  verified?: boolean;
  followers: number;
  following: number;
  thidlowers: Tri;
  avatarSeed: string;
  highlights: { id: string; title: string; seed: string }[];
}

/** Display info for content written by other TRINARY users via the optional SQLite server. */
export interface Author {
  username: string;
  name: string;
  avatarSeed: string;
}
export interface Post {
  id: string;
  userId: string;
  images: string[]; // art seeds
  caption: string;
  location?: string;
  likes: number;
  pleccs: Tri;
  commentCount: number;
  createdAt: number;
  temp?: TempTag;
  /** Posts created by the user or by cross-app events. */
  local?: boolean;
  /** Present on posts written by other people through the server. */
  author?: Author;
}

export interface Comment {
  id: string;
  userId: string;
  text: string;
  likes: number;
  createdAt: number;
  author?: Author;
}

export interface StoryFrame {
  id: string;
  seed: string;
  text?: string;
}

export interface StoryGroup {
  userId: string;
  frames: StoryFrame[];
}

export interface Reel {
  id: string;
  userId: string;
  seed: string;
  caption: string;
  audio: string;
  likes: number;
  comments: number;
  pleccs: Tri;
}

export interface ActivityItem {
  id: string;
  kind: 'like' | 'plecc' | 'follow' | 'comment' | 'thidlow' | 'mention' | 'system';
  userIds: string[];
  othersCount?: number;
  text: string;
  postSeed?: string;
  createdAt: number;
}

export interface DMThread {
  id: string;
  userId: string;
  messages: { from: 'me' | 'them'; text: string; at: number }[];
}

export interface Ticker {
  symbol: string;
  name: string;
  about: string;
  basePrice: number;
  volatility: number;
  marketCap: string;
  pe: string;
  pordRatio: string;
  dividend: string;
  news: { source: string; headline: string; ago: string }[];
  analysts: { buy: number; hold: number; sicnorp: number };
  halted?: string;
}

export interface Contact {
  id: string;
  name: string;
  number: string;
  label: string;
  favorite?: boolean;
  posterSeed: string;
}

export interface City {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
}
