// Reminders: which alarms come due in a stretch of time. Pure; the app's timer calls this.
import { addDays, dayOf, expand, timeOf, type CalEvent } from "./calendar";

export type Due = {
  /** Stable id, so the same alarm never fires twice. */
  key: string;
  title: string;
  /** Start of the occurrence, in the same text form as events ("2026-12-11" or "2026-12-11T09:30"). */
  start: string;
  allDay: boolean;
  /** Minutes before the start (negative = after). */
  minutes: number;
  /** When it should ring, milliseconds since 1970. */
  at: number;
  location: string;
};

/** A local date/time text → milliseconds (local time, so a "9:00" reminder rings at 9:00 wherever you are). */
export function localMs(s: string): number {
  const y = +s.slice(0, 4);
  const mo = +s.slice(5, 7) - 1;
  const d = +s.slice(8, 10);
  const h = s.length > 10 ? +s.slice(11, 13) : 0;
  const mi = s.length > 10 ? +s.slice(14, 16) : 0;
  return new Date(y, mo, d, h, mi, 0, 0).getTime();
}

export const dayText = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Alarms that should have rung after `from` and up to and including `to` (both in ms). */
export function dueAlarms(events: CalEvent[], from: number, to: number): Due[] {
  const withAlarms = events.filter((e) => e.alarms?.length && !e.cancelled);
  if (!withAlarms.length || to <= from) return [];
  const lead = Math.max(...withAlarms.flatMap((e) => e.alarms.map((m) => Math.max(0, m))));
  const lag = Math.max(0, ...withAlarms.flatMap((e) => e.alarms.map((m) => Math.max(0, -m))));
  const firstDay = addDays(dayOf(dayText(from)), -Math.ceil(lag / 1440) - 1);
  const lastDay = addDays(dayOf(dayText(to)), Math.ceil(lead / 1440) + 1);
  const out: Due[] = [];
  for (const o of expand(withAlarms, firstDay, lastDay)) {
    const startMs = localMs(o.event.allDay ? o.firstDay : o.start);
    for (const m of o.event.alarms) {
      const at = startMs - m * 60000;
      if (at > from && at <= to) {
        out.push({ key: `${o.event.uid}#${o.event.recurrenceId ?? ""}|${o.instance}|${m}`, title: o.event.title || "(no title)", start: o.start, allDay: o.event.allDay, minutes: m, at, location: o.event.location });
      }
    }
  }
  return out.sort((a, b) => a.at - b.at || a.title.localeCompare(b.title));
}

/** "Starts in 15 minutes", "Today", "Tomorrow at 9:00", for the notification text. */
export function whenPhrase(d: Due, now: number): string {
  const startMs = localMs(d.allDay ? d.start : d.start);
  const t = d.allDay ? "" : timeOf(d.start);
  const time = t ? new Date(2000, 0, 1, +t.slice(0, 2), +t.slice(3, 5)).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "";
  const diffMin = Math.round((startMs - now) / 60000);
  if (!d.allDay) {
    if (diffMin > 0 && diffMin < 60) return `Starts in ${diffMin} minute${diffMin === 1 ? "" : "s"}${time ? ` (${time})` : ""}`;
    if (diffMin <= 0 && diffMin > -60) return diffMin === 0 ? `Starting now (${time})` : `Started ${-diffMin} minute${diffMin === -1 ? "" : "s"} ago (${time})`;
  }
  const days = Math.round((localMs(dayOf(d.start)) - localMs(dayText(now))) / 86400000);
  const dayWord = days === 0 ? "Today" : days === 1 ? "Tomorrow" : days === -1 ? "Yesterday" : days > 1 ? `In ${days} days` : `${-days} days ago`;
  return d.allDay ? dayWord : `${dayWord} at ${time}`;
}

/** The choices offered in the editor, with the all-day ones counted from a time of day (minutes after midnight). */
export function alarmChoices(allDay: boolean, timeOfDay: number): { minutes: number; label: string }[] {
  if (allDay) {
    const t = `${Math.floor(timeOfDay / 60) % 12 || 12}:${String(timeOfDay % 60).padStart(2, "0")} ${timeOfDay < 720 ? "am" : "pm"}`;
    return [
      { minutes: -timeOfDay, label: `On the day, ${t}` },
      { minutes: 1440 - timeOfDay, label: `1 day before, ${t}` },
      { minutes: 2 * 1440 - timeOfDay, label: `2 days before, ${t}` },
      { minutes: 7 * 1440 - timeOfDay, label: `1 week before, ${t}` },
    ];
  }
  return [
    { minutes: 0, label: "At the start" },
    { minutes: 10, label: "10 minutes before" },
    { minutes: 30, label: "30 minutes before" },
    { minutes: 60, label: "1 hour before" },
    { minutes: 1440, label: "1 day before" },
    { minutes: 7 * 1440, label: "1 week before" },
  ];
}

export function alarmLabel(minutes: number, allDay: boolean): string {
  const c = alarmChoices(allDay, 540).find((x) => x.minutes === minutes);
  if (c) return c.label;
  const abs = Math.abs(minutes);
  const unit = abs % 1440 === 0 ? `${abs / 1440} day${abs === 1440 ? "" : "s"}` : abs % 60 === 0 ? `${abs / 60} hour${abs === 60 ? "" : "s"}` : `${abs} minutes`;
  return `${unit} ${minutes < 0 ? "after" : "before"}`;
}
