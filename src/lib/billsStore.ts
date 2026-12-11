import { create } from "zustand";
import { applyAutopay, billEvents, emptyDoc, type Bill, type BillsDoc } from "./bills";
import { calApi } from "./calendar";
import { docs } from "./docs";
import { useStore } from "./store";

type S = {
  doc: BillsDoc;
  loaded: boolean;
  error: string | null;
  load: () => Promise<void>;
  /** Change the list (saved to disk, and the calendar is brought up to date). */
  update: (fn: (d: BillsDoc) => BillsDoc) => void;
  upsert: (b: Bill) => void;
  remove: (id: string) => void;
};

let timer: number | undefined;

async function push(doc: BillsDoc) {
  await docs.set("bills", doc);
  const events = billEvents(doc.bills, doc);
  const r = await calApi.syncSource({ id: "bills", kind: "bills", name: "Bills & renewals" }, events);
  useStore.getState().setCalendar({ events: r.events, sources: r.sources });
}

export const useBills = create<S>((set, get) => ({
  doc: emptyDoc(),
  loaded: false,
  error: null,
  load: async () => {
    if (get().loaded) return;
    try {
      const saved = await docs.get<BillsDoc>("bills");
      let doc: BillsDoc = { ...emptyDoc(), ...(saved ?? {}) };
      doc = { ...doc, bills: doc.bills.map((b) => applyAutopay(b)) };
      set({ doc, loaded: true, error: null });
      if (saved && doc.bills.length) await push(doc); // roll the calendar forward
    } catch (e: any) {
      set({ loaded: true, error: String(e?.message ?? e) });
    }
  },
  update: (fn) => {
    const doc = fn(get().doc);
    set({ doc });
    window.clearTimeout(timer);
    timer = window.setTimeout(() => push(doc).catch((e) => set({ error: String(e?.message ?? e) })), 300);
  },
  upsert: (b) => get().update((d) => ({ ...d, bills: d.bills.some((x) => x.id === b.id) ? d.bills.map((x) => (x.id === b.id ? b : x)) : [...d.bills, b] })),
  remove: (id) => get().update((d) => ({ ...d, bills: d.bills.filter((b) => b.id !== id) })),
}));
