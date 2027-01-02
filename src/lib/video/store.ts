import { create } from "zustand";
import { docs } from "../docs";
import { emptyVideos, type Video, type VideosDoc } from "./model";

type S = {
  doc: VideosDoc;
  loaded: boolean;
  error: string | null;
  load: () => Promise<void>;
  update: (fn: (d: VideosDoc) => VideosDoc) => void;
  upsert: (v: Video) => void;
  remove: (id: string) => void;
};

let timer: number | undefined;
let pending: VideosDoc | null = null;
/** Write now anything still waiting (used when the window closes). */
function flush() {
  window.clearTimeout(timer);
  const d = pending;
  pending = null;
  if (d) docs.set("videos", d).then(() => useVideos.setState({ error: null })).catch((e) => useVideos.setState({ error: `Your videos could not be saved: ${e?.message ?? e}` }));
}

export const useVideos = create<S>((set, get) => ({
  doc: emptyVideos(),
  loaded: false,
  error: null,
  load: async () => {
    if (get().loaded) return;
    try {
      const saved = await docs.get<VideosDoc>("videos");
      set({ doc: { ...emptyVideos(), ...(saved ?? {}) }, loaded: true, error: null });
    } catch (e: any) {
      // Leave `loaded` off so a file that can't be read is never overwritten with an empty list.
      set({ error: String(e?.message ?? e) });
    }
  },
  update: (fn) => {
    if (!get().loaded) return;
    const doc = fn(get().doc);
    set({ doc });
    pending = doc;
    window.clearTimeout(timer);
    timer = window.setTimeout(flush, 600);
  },
  upsert: (v) => {
    const next = { ...v, updated: Date.now() };
    get().update((d) => ({ ...d, videos: d.videos.some((x) => x.id === v.id) ? d.videos.map((x) => (x.id === v.id ? next : x)) : [next, ...d.videos] }));
  },
  remove: (id) => get().update((d) => ({ ...d, videos: d.videos.filter((v) => v.id !== id) })),
}));

if (typeof window !== "undefined") window.addEventListener("beforeunload", flush);
