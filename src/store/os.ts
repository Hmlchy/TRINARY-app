/** The fake phone OS: lock state, open app, notifications, toasts, alerts, settings. */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeStorage } from '../lib/storage';
import { uid } from '../lib/rng';
import { setForceTrian } from '../lib/time';
import { setHapticsMode } from '../lib/haptics';
import { setVolumeMode } from '../lib/audio';
import { sfx } from '../lib/audio';

export type AppId = 'social' | 'market' | 'weather' | 'phone' | 'settings' | 'calculator';

export interface DeepLink {
  app: AppId;
  /** e.g. 'stock:SICN', 'activity', 'recents', 'post:local-123' */
  target?: string;
}

export interface Notif {
  id: string;
  app: AppId;
  title: string;
  body: string;
  at: number;
  deepLink?: DeepLink;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** On, off, or clorp: the third switch position. Clorp decides each time, and does not explain itself. */
export type Switch3 = 'on' | 'off' | 'clorp';
export type Volume = 'loud' | 'quiet' | 'knutil';
export type Display = 'bright' | 'dark' | 'nelt';

export const isOn = (v: Switch3) => v === 'on' || (v === 'clorp' && Math.random() < 0.5);

export interface Settings {
  calls: Switch3;
  /** Seconds before the first call after the phone starts. */
  firstCallSeconds: number;
  callMinSeconds: number;
  callMaxSeconds: number;
  ambientNotifications: Switch3;
  haptics: Switch3;
  sound: Volume;
  display: Display;
  forceTrian: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  calls: 'on',
  firstCallSeconds: 5,
  callMinSeconds: 60,
  callMaxSeconds: 120,
  ambientNotifications: 'on',
  haptics: 'on',
  sound: 'loud',
  display: 'bright',
  forceTrian: false,
};

export interface AlertSpec {
  title: string;
  message: string;
  actions?: { label: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void }[];
}

interface OsState {
  locked: boolean;
  openApp: AppId | null;
  origin: Rect | null;
  deepLink: DeepLink | null;
  notifications: Notif[];
  banners: Notif[];
  toast: { id: string; text: string } | null;
  alert: AlertSpec | null;
  rotation: number;
  statusOverrides: { id: string; style: 'light' | 'dark' }[];
  settings: Settings;

  unlock(): void;
  lock(): void;
  launch(app: AppId, origin?: Rect | null, deepLink?: DeepLink): void;
  goHome(): void;
  notify(n: Omit<Notif, 'id' | 'at'>, opts?: { silent?: boolean }): void;
  dismissBanner(id: string): void;
  clearNotifications(): void;
  consumeDeepLink(app: AppId): DeepLink | null;
  showToast(text: string): void;
  showAlert(a: AlertSpec): void;
  dismissAlert(): void;
  rotate(deg: number, ms?: number): void;
  pushStatus(style: 'light' | 'dark'): string;
  popStatus(id: string): void;
  updateSettings(p: Partial<Settings>): void;
}

const iconRects: Partial<Record<AppId, Rect>> = {};
/** Home screen icons register their rects so banners/deep links can zoom from the right place. */
export const registerIconRect = (app: AppId, r: Rect) => {
  iconRects[app] = r;
};
export const getIconRect = (app: AppId) => iconRects[app] ?? null;

function applySettings(s: Settings) {
  setForceTrian(s.forceTrian);
  setHapticsMode(s.haptics);
  setVolumeMode(s.sound);
}

export const useOs = create<OsState>()(
  persist(
    (set, get) => ({
      locked: true,
      openApp: null,
      origin: null,
      deepLink: null,
      notifications: [],
      banners: [],
      toast: null,
      alert: null,
      rotation: 0,
      statusOverrides: [],
      settings: DEFAULT_SETTINGS,

      unlock: () => {
        sfx('unlock');
        set({ locked: false });
      },
      lock: () => {
        sfx('lock');
        set({ locked: true, openApp: null });
      },
      launch: (app, origin, deepLink) =>
        set({ openApp: app, origin: origin ?? getIconRect(app), deepLink: deepLink ?? null, locked: false }),
      goHome: () => set({ openApp: null }),
      notify: (n, opts) => {
        const notif: Notif = { ...n, id: uid(), at: Date.now() };
        set((s) => ({
          notifications: [notif, ...s.notifications].slice(0, 40),
          banners: s.locked ? s.banners : [...s.banners, notif].slice(-3),
        }));
        if (!opts?.silent) sfx('notify');
      },
      dismissBanner: (id) => set((s) => ({ banners: s.banners.filter((b) => b.id !== id) })),
      clearNotifications: () => set({ notifications: [] }),
      consumeDeepLink: (app) => {
        const d = get().deepLink;
        if (d && d.app === app) {
          set({ deepLink: null });
          return d;
        }
        return null;
      },
      showToast: (text) => {
        const id = uid();
        set({ toast: { id, text } });
        window.setTimeout(() => {
          if (get().toast?.id === id) set({ toast: null });
        }, 2400);
      },
      showAlert: (a) => set({ alert: a }),
      dismissAlert: () => set({ alert: null }),
      rotate: (deg, ms = 2600) => {
        set({ rotation: deg });
        window.setTimeout(() => set({ rotation: 0 }), ms);
      },
      pushStatus: (style) => {
        const id = uid();
        set((s) => ({ statusOverrides: [...s.statusOverrides, { id, style }] }));
        return id;
      },
      popStatus: (id) => set((s) => ({ statusOverrides: s.statusOverrides.filter((o) => o.id !== id) })),
      updateSettings: (p) => {
        const settings = { ...get().settings, ...p };
        applySettings(settings);
        set({ settings });
      },
    }),
    {
      name: 'trinary:os',
      version: 2,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ settings: s.settings }),
      migrate: (persisted) => {
        // v1 stored plain booleans and minutes
        const old = ((persisted as { settings?: Record<string, unknown> } | null)?.settings ?? {}) as Record<string, unknown>;
        const sw = (v: unknown): Switch3 => (v === false ? 'off' : 'on');
        return {
          settings: {
            ...DEFAULT_SETTINGS,
            calls: sw(old.callsEnabled),
            ambientNotifications: sw(old.ambientNotifications),
            haptics: sw(old.haptics),
            sound: old.sound === false ? 'quiet' : 'loud',
            forceTrian: old.forceTrian === true,
          },
        };
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<OsState>;
        const settings = { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) };
        applySettings(settings);
        return { ...current, settings };
      },
    },
  ),
);

applySettings(useOs.getState().settings);
