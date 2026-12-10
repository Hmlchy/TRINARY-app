/** Pordgram state: feed, reactions, stories, comments, DMs and the user's profile. */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeStorage } from '../lib/storage';
import { uid, rand } from '../lib/rng';
import type { ActivityItem, Author, Comment, DMThread, Post, Reel, StoryGroup, TempTag, User } from '../data/types';
import { DEFAULT_ME, ME_ID } from '../data/users';
import { DM_REPLIES } from '../data/posts';
import { dataSource } from '../data/api';
import { add, type Tri } from '../lib/pleccative';

type Flags = Record<string, true>;

const authorOf = (me: User): Author => ({ username: me.username, name: me.name, avatarSeed: me.avatarSeed });

const toggle = (f: Flags, id: string, on?: boolean): Flags => {
  const next = { ...f };
  const want = on ?? !next[id];
  if (want) next[id] = true;
  else delete next[id];
  return next;
};

interface SocialState {
  ready: boolean;
  me: User;
  seedPosts: Post[];
  localPosts: Post[];
  stories: StoryGroup[];
  reels: Reel[];
  activity: ActivityItem[];
  localActivity: ActivityItem[];
  threads: DMThread[];
  liked: Flags;
  plecced: Flags;
  saved: Flags;
  following: Flags;
  seenStories: Flags;
  commentLikes: Flags;
  commentPleccs: Flags;
  extraComments: Record<string, Comment[]>;
  feedShuffle: number;

  init(): Promise<void>;
  toggleLike(id: string, on?: boolean): void;
  togglePlecc(id: string, on?: boolean): void;
  toggleSave(id: string): void;
  toggleFollow(userId: string): void;
  markSeen(userId: string): void;
  toggleCommentLike(id: string): void;
  toggleCommentPlecc(id: string): void;
  addComment(postId: string, text: string): void;
  addPost(p: { userId?: string; images: string[]; caption: string; temp?: TempTag; location?: string }): Post;
  addActivity(a: Omit<ActivityItem, 'id' | 'createdAt'>): void;
  refreshFeed(): Promise<void>;
  sendDM(threadId: string, text: string): void;
  editProfile(p: Partial<Pick<User, 'name' | 'bio' | 'username' | 'link'>>): void;
  bumpThidlowers(by: Tri): void;
}

export const useSocial = create<SocialState>()(
  persist(
    (set, get) => ({
      ready: false,
      me: DEFAULT_ME,
      seedPosts: [],
      localPosts: [],
      stories: [],
      reels: [],
      activity: [],
      localActivity: [],
      threads: [],
      liked: {},
      plecced: {},
      saved: {},
      following: {},
      seenStories: {},
      commentLikes: {},
      commentPleccs: {},
      extraComments: {},
      feedShuffle: 0,

      async init() {
        if (get().ready) return;
        const [seedPosts, stories, reels, activity, threads] = await Promise.all([
          dataSource.getFeed(),
          dataSource.getStories(),
          dataSource.getReels(),
          dataSource.getActivity(),
          get().threads.length ? Promise.resolve(get().threads) : dataSource.getThreads(),
        ]);
        set({ seedPosts, stories, reels, activity, threads, ready: true });
      },
      toggleLike: (id, on) => {
        set((s) => ({ liked: toggle(s.liked, id, on) }));
        void dataSource.recordReaction(id, 'like', !!get().liked[id]);
      },
      togglePlecc: (id, on) => {
        set((s) => ({ plecced: toggle(s.plecced, id, on) }));
        void dataSource.recordReaction(id, 'plecc', !!get().plecced[id]);
      },
      toggleSave: (id) => set((s) => ({ saved: toggle(s.saved, id) })),
      toggleFollow: (userId) => set((s) => ({ following: toggle(s.following, userId) })),
      markSeen: (userId) => set((s) => ({ seenStories: { ...s.seenStories, [userId]: true } })),
      toggleCommentLike: (id) => set((s) => ({ commentLikes: toggle(s.commentLikes, id) })),
      toggleCommentPlecc: (id) => set((s) => ({ commentPleccs: toggle(s.commentPleccs, id) })),
      addComment: (postId, text) => {
        const c: Comment = { id: uid(), userId: ME_ID, text, likes: 0, createdAt: Date.now() };
        set((s) => ({ extraComments: { ...s.extraComments, [postId]: [...(s.extraComments[postId] ?? []), c] } }));
        void dataSource.addComment(postId, c, authorOf(get().me));
      },
      addPost: ({ userId = ME_ID, images, caption, temp, location }) => {
        const post: Post = {
          id: `local-${uid()}`,
          userId,
          images,
          caption,
          temp,
          location,
          likes: userId === ME_ID ? 0 : rand.int(40, 9000),
          pleccs: { m: userId === ME_ID ? 0 : rand.int(3, 300), s: '|' },
          commentCount: userId === ME_ID ? 0 : rand.int(2, 120),
          createdAt: Date.now(),
          local: true,
        };
        set((s) => ({ localPosts: [post, ...s.localPosts].slice(0, 60) }));
        // only the user's own posts go to the server; ambient cross-app posts stay on this phone
        if (userId === ME_ID) void dataSource.createPost(post, authorOf(get().me));
        return post;
      },
      addActivity: (a) => set((s) => ({ localActivity: [{ ...a, id: uid(), createdAt: Date.now() }, ...s.localActivity].slice(0, 50) })),
      refreshFeed: async () => {
        const [seedPosts] = await Promise.all([dataSource.getFeed(), new Promise((r) => setTimeout(r, 700))]);
        set((s) => ({ seedPosts, feedShuffle: s.feedShuffle + 1 }));
      },
      sendDM: (threadId, text) => {
        const at = Date.now();
        set((s) => ({
          threads: s.threads.map((t) => (t.id === threadId ? { ...t, messages: [...t.messages, { from: 'me', text, at }] } : t)),
        }));
        window.setTimeout(() => {
          set((s) => ({
            threads: s.threads.map((t) =>
              t.id === threadId ? { ...t, messages: [...t.messages, { from: 'them', text: rand.pick(DM_REPLIES), at: Date.now() }] } : t,
            ),
          }));
        }, rand.int(1200, 2600));
      },
      editProfile: (p) => set((s) => ({ me: { ...s.me, ...p } })),
      bumpThidlowers: (by) => set((s) => ({ me: { ...s.me, thidlowers: add(s.me.thidlowers, by) } })),
    }),
    {
      name: 'trinary:social',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({
        me: s.me,
        localPosts: s.localPosts,
        localActivity: s.localActivity,
        threads: s.threads,
        liked: s.liked,
        plecced: s.plecced,
        saved: s.saved,
        following: s.following,
        seenStories: s.seenStories,
        commentLikes: s.commentLikes,
        commentPleccs: s.commentPleccs,
        extraComments: s.extraComments,
      }),
    },
  ),
);
