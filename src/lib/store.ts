import { create } from "zustand";
import { call, on, revealPath, type DoneEvent, type HistoryEntry, type Outcome, type ProgressEvent } from "./api";
import type { ResizeSettings } from "./presets";
import { calApi, type CalEvent, type CalSource } from "./calendar";

export type Profile = { id: string; name: string; emoji: string; color: string };
export type CustomPreset = { id: string; profileId: string; name: string; settings: ResizeSettings };

export type Prefs = {
  version: 1;
  theme: "system" | "dark" | "light";
  largeText: boolean;
  /** Where results go: next to the original, or always into one folder. */
  outputMode: "beside" | "folder";
  outputFolder: string | null;
  openFolderAfter: boolean;
  profiles: Profile[];
  activeProfile: string;
  favorites: Record<string, string[]>;
  customPresets: CustomPreset[];
  onboarded: boolean;
  recentFilter: "me" | "all";
  /** Last calendar file imported / exported, for one-click "update again". */
  calImport: { path: string; member: string | null } | null;
  calExport: { path: string; member: string | null } | null;
  /** Calendar reminders. `allDayTime` is when "on the day" reminders ring ("09:00"). */
  reminders: { enabled: boolean; allDayTime: string };
};

export const PROFILE_COLORS = ["#ff7a59", "#4dabf7", "#3ecf8e", "#b197fc", "#f5b942", "#ff6b9a"];
export const PROFILE_EMOJI = ["🙂", "👩", "👨", "👧", "👦", "👵", "👴", "🧑‍💻", "🐶", "🌻", "⭐", "🎨"];

const defaultPrefs: Prefs = {
  version: 1,
  theme: "dark",
  largeText: false,
  outputMode: "beside",
  outputFolder: null,
  openFolderAfter: false,
  profiles: [{ id: "me", name: "Me", emoji: "🙂", color: PROFILE_COLORS[0] }],
  activeProfile: "me",
  favorites: { me: ["pdf.merge", "pdf.compress", "photo.resize"] },
  customPresets: [],
  onboarded: false,
  recentFilter: "all",
  calImport: null,
  calExport: null,
  reminders: { enabled: true, allDayTime: "09:00" },
};

export type View =
  | { name: "home" }
  | { name: "recent" }
  | { name: "category"; category: "pdf" | "photo" | "create" }
  | { name: "tool"; tool: string; presetId?: string; key: number }
  | { name: "bills" }
  | { name: "invites"; key?: number }
  | { name: "video"; key?: number }
  | { name: "settings" }
  | { name: "calendar"; date?: string; key?: number };

export type JobState =
  | { status: "running"; fraction: number; message: string }
  | { status: "done"; outcome: Outcome }
  | { status: "error"; error: string; needsPassword: boolean }
  | { status: "cancelled" };

type Store = {
  ready: boolean;
  prefs: Prefs;
  history: HistoryEntry[];
  view: View;
  /** Files handed to the next tool that opens (drag & drop on Home, "use result in…"). */
  incoming: string[];
  jobs: Record<number, JobState>;
  paletteOpen: boolean;
  dragging: boolean;
  /** Family calendar events. */
  events: CalEvent[];
  /** Subscriptions, holiday packs and the bills feed. */
  sources: CalSource[];
  setEvents: (events: CalEvent[]) => void;
  setCalendar: (c: { events: CalEvent[]; sources: CalSource[] }) => void;
  openCalendar: (date?: string, files?: string[]) => void;
  setDragging: (v: boolean) => void;
  init: () => Promise<void>;
  setView: (v: View) => void;
  openTool: (tool: string, files?: string[], presetId?: string) => void;
  takeIncoming: () => string[];
  updatePrefs: (p: Partial<Prefs>) => void;
  toggleFavorite: (tool: string) => void;
  refreshHistory: () => Promise<void>;
  setPalette: (open: boolean) => void;
};

let saveTimer: number | undefined;
let initialized = false;
let toolKey = 1;

export const useStore = create<Store>((set, get) => ({
  ready: false,
  prefs: defaultPrefs,
  history: [],
  view: { name: "home" },
  incoming: [],
  jobs: {},
  paletteOpen: false,
  dragging: false,
  events: [],
  sources: [],
  setEvents: (events) => set({ events }),
  setCalendar: (c) => set({ events: c.events, sources: c.sources }),
  openCalendar: (date, files) =>
    set((s) => ({
      // Stay on the same page (keeping its panels) unless files are handed over.
      view: { name: "calendar", date, key: s.view.name === "calendar" && !files?.length ? s.view.key : toolKey++ },
      incoming: files ?? [],
      paletteOpen: false,
    })),
  setDragging: (dragging) => set({ dragging }),

  init: async () => {
    if (initialized) return;
    initialized = true;
    const saved = await call<Partial<Prefs> | null>("load_prefs").catch(() => null);
    const prefs: Prefs = { ...defaultPrefs, ...(saved ?? {}) };
    if (!prefs.profiles.length) prefs.profiles = defaultPrefs.profiles;
    if (!prefs.profiles.some((p) => p.id === prefs.activeProfile)) prefs.activeProfile = prefs.profiles[0].id;
    set({ prefs, ready: true });
    await get().refreshHistory();
    calApi.state().then((c) => set({ events: c.events, sources: c.sources })).catch(() => {});
    on<ProgressEvent>("job://progress", (e) =>
      set((s) => ({ jobs: { ...s.jobs, [e.id]: { status: "running", fraction: e.fraction, message: e.message } } })),
    );
    on<DoneEvent>("job://done", (e) => {
      const state: JobState = e.ok
        ? { status: "done", outcome: e.outcome! }
        : e.cancelled
          ? { status: "cancelled" }
          : { status: "error", error: e.error ?? "Something went wrong", needsPassword: e.needsPassword };
      set((s) => ({ jobs: { ...s.jobs, [e.id]: state } }));
      if (e.ok && get().prefs.openFolderAfter && e.outcome?.outputs[0]) revealPath(e.outcome.outputs[0]).catch(() => {});
    });
    on("history://changed", () => get().refreshHistory());
  },

  setView: (view) => set({ view }),
  openTool: (tool, files, presetId) =>
    set({ view: { name: "tool", tool, presetId, key: toolKey++ }, incoming: files ?? [], paletteOpen: false }),
  takeIncoming: () => {
    const files = get().incoming;
    if (files.length) set({ incoming: [] });
    return files;
  },

  updatePrefs: (p) => {
    set((s) => ({ prefs: { ...s.prefs, ...p } }));
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => call("save_prefs", { prefs: get().prefs }).catch(() => {}), 250);
  },

  toggleFavorite: (tool) => {
    const { prefs } = get();
    const list = prefs.favorites[prefs.activeProfile] ?? [];
    const next = list.includes(tool) ? list.filter((t) => t !== tool) : [...list, tool];
    get().updatePrefs({ favorites: { ...prefs.favorites, [prefs.activeProfile]: next } });
  },

  refreshHistory: async () => {
    const history = await call<HistoryEntry[]>("get_history").catch(() => []);
    set({ history });
  },

  setPalette: (open) => set({ paletteOpen: open }),
}));

export function useActiveProfile(): Profile {
  const prefs = useStore((s) => s.prefs);
  return prefs.profiles.find((p) => p.id === prefs.activeProfile) ?? prefs.profiles[0];
}

/** Output folder setting to pass to tools (null = next to the original). */
export function currentOutDir(): string | null {
  const { prefs } = useStore.getState();
  return prefs.outputMode === "folder" && prefs.outputFolder ? prefs.outputFolder : null;
}

export { newId } from "./ids";
