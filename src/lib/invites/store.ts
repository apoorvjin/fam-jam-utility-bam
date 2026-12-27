import { create } from "zustand";
import { docs } from "../docs";
import { emptyInvites, type Invite, type InvitesDoc } from "./model";

type S = {
  doc: InvitesDoc;
  loaded: boolean;
  error: string | null;
  load: () => Promise<void>;
  update: (fn: (d: InvitesDoc) => InvitesDoc) => void;
  upsert: (i: Invite) => void;
  remove: (id: string) => void;
};

let timer: number | undefined;
let pending: InvitesDoc | null = null;
/** Write now anything still waiting (used when the window closes). */
export function flushInvites() {
  window.clearTimeout(timer);
  const d = pending;
  pending = null;
  if (d) docs.set("invites", d).then(() => useInvites.setState({ error: null })).catch((e) => useInvites.setState({ error: `Your invites could not be saved: ${e?.message ?? e}` }));
}

export const useInvites = create<S>((set, get) => ({
  doc: emptyInvites(),
  loaded: false,
  error: null,
  load: async () => {
    if (get().loaded) return;
    try {
      const saved = await docs.get<InvitesDoc>("invites");
      set({ doc: { ...emptyInvites(), ...(saved ?? {}) }, loaded: true, error: null });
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
    timer = window.setTimeout(flushInvites, 400);
  },
  upsert: (i) => {
    const next = { ...i, updated: Date.now() };
    get().update((d) => ({ ...d, invites: d.invites.some((x) => x.id === i.id) ? d.invites.map((x) => (x.id === i.id ? next : x)) : [next, ...d.invites] }));
  },
  remove: (id) => get().update((d) => ({ ...d, invites: d.invites.filter((x) => x.id !== id) })),
}));

if (typeof window !== "undefined") window.addEventListener("beforeunload", flushInvites);
