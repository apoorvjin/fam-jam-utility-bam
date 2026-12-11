import { useEffect } from "react";
import { notify } from "./notify";
import { dueAlarms, whenPhrase, type Due } from "./reminders";
import { useStore } from "./store";
import { useToasts } from "./toasts";

const KEY = "fjub-reminders";
type Saved = { last: number; fired: string[]; snoozed: { at: number; title: string; body: string; id: string }[] };

const load = (): Saved => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (s && typeof s.last === "number") return { last: s.last, fired: s.fired ?? [], snoozed: s.snoozed ?? [] };
  } catch {
    /* start fresh */
  }
  return { last: 0, fired: [], snoozed: [] };
};

const CATCH_UP = 24 * 3600000;
let state: Saved | null = null;
const save = () => state && localStorage.setItem(KEY, JSON.stringify({ ...state, fired: state.fired.slice(-600) }));

/** Snooze: show it again in `minutes`. */
export function snooze(id: string, title: string, body: string, minutes = 10) {
  state ??= load();
  state.snoozed.push({ at: Date.now() + minutes * 60000, title, body, id });
  save();
  useToasts.getState().dismiss(id);
}

export function showDue(d: Due, now = Date.now()) {
  const body = [whenPhrase(d, now), d.location].filter(Boolean).join(" · ");
  useToasts.getState().push({ id: d.key, title: d.title, body });
  void notify(d.title, body);
}

/**
 * Checks for reminders that have come due. Runs while the app is open (the window can be in the background):
 * every 15 seconds, and once at start-up for anything from the last 24 hours that was missed while it was closed.
 */
export function useReminders() {
  const ready = useStore((s) => s.ready);
  useEffect(() => {
    if (!ready) return;
    state = load();
    const tick = () => {
      const { events, prefs } = useStore.getState();
      const now = Date.now();
      const st = (state ??= load());
      // Never look back more than a day (a laptop that slept all week shouldn't fire a hundred alerts).
      const from = st.last ? Math.max(st.last, now - CATCH_UP) : now;
      if (prefs.reminders?.enabled !== false) {
        const fired = new Set(st.fired);
        const due = dueAlarms(events, from, now).filter((d) => !fired.has(d.key));
        due.forEach((d) => {
          st.fired.push(d.key);
          showDue(d, now);
        });
        const again = st.snoozed.filter((s) => s.at <= now);
        again.forEach((s) => {
          useToasts.getState().push({ id: s.id, title: s.title, body: s.body });
          void notify(s.title, s.body);
        });
        st.snoozed = st.snoozed.filter((s) => s.at > now);
      }
      st.last = now;
      save();
    };
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, [ready]);
}
