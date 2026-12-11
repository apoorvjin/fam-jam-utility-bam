import { useEffect } from "react";
import { isDesktop } from "./api";
import { calApi } from "./calendar";
import { refreshHolidays } from "./holidays";
import { useStore } from "./store";

const SIX_HOURS = 6 * 3600000;

/** Keeps followed calendars and holiday packs fresh while the app is open (once at start, then every few hours). */
export function useSources() {
  const ready = useStore((s) => s.ready);
  useEffect(() => {
    if (!ready) return;
    let stopped = false;
    const run = async () => {
      const { sources, activeProfile } = { sources: useStore.getState().sources, activeProfile: useStore.getState().prefs.activeProfile };
      try {
        if (await refreshHolidays(sources)) {
          const c = await calApi.state();
          if (!stopped) useStore.getState().setCalendar(c);
        }
        if (isDesktop && sources.some((s) => s.kind === "url")) {
          const r = await calApi.subRefresh(null, activeProfile, true);
          if (!stopped) useStore.getState().setCalendar({ events: r.events, sources: r.sources });
        }
      } catch {
        /* the next round tries again; errors are shown on each followed calendar */
      }
    };
    // Give the calendar a moment to load first.
    const first = window.setTimeout(run, 2500);
    const every = window.setInterval(run, SIX_HOURS);
    return () => {
      stopped = true;
      window.clearTimeout(first);
      window.clearInterval(every);
    };
  }, [ready]);
}
