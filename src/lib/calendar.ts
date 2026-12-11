// Family calendar: event types, date helpers, repeat rules, and backend calls.
// Dates are plain local text: "2026-12-06" (day) and "2026-12-06T09:30" (time).

import { call, isDesktop } from "./api";

export type CalEvent = {
  uid: string;
  recurrenceId: string | null;
  title: string;
  allDay: boolean;
  start: string;
  end: string | null;
  location: string;
  notes: string;
  member: string | null;
  repeat: string | null;
  skip: string[];
  cancelled: boolean;
  extra: string[];
  created: number;
  modified: number;
  /** Reminders: minutes before the start (negative = after the start; -540 on an all-day event is 9 am that day). */
  alarms: number[];
  /** "birthday" | "anniversary" | "bill" | "holiday" | "" */
  kind: string;
  /** Birthday with no known year. */
  noYear: boolean;
  /** Empty for your own events; otherwise the id of the source that keeps it up to date (read-only). */
  source: string;
};

export type CalSource = {
  id: string;
  kind: "url" | "holidays" | "bills";
  name: string;
  url: string | null;
  member: string | null;
  alarms: number[];
  lastSync: number;
  lastError: string | null;
  count: number;
  config: any;
};

/** One appearance of an event on the calendar (a repeating event has many). */
export type Occurrence = {
  event: CalEvent;
  /** Start of this appearance, same form as event.start. */
  start: string;
  end: string | null;
  /** First and last day it covers. */
  firstDay: string;
  lastDay: string;
  /** For repeats: which instance this is (the key used for "skip this day"). */
  instance: string;
};

export const blankEvent = (day: string): CalEvent => ({
  uid: "",
  recurrenceId: null,
  title: "",
  allDay: true,
  start: day,
  end: null,
  location: "",
  notes: "",
  member: null,
  repeat: null,
  skip: [],
  cancelled: false,
  extra: [],
  created: 0,
  modified: 0,
  alarms: [],
  kind: "",
  noYear: false,
  source: "",
});

export const eventKey = (e: CalEvent) => (e.recurrenceId ? `${e.uid}#${e.recurrenceId}` : e.uid);

// ----------------------------------------------------------------- dates (UTC maths, no DST surprises)
const DAY = 86400000;
const toUtc = (day: string) => Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10));
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const dayOf = (s: string) => s.slice(0, 10);
export const timeOf = (s: string) => (s.length > 10 ? s.slice(11, 16) : "");
export const addDays = (day: string, n: number) => fromUtc(toUtc(day) + n * DAY);
export const daysBetween = (a: string, b: string) => Math.round((toUtc(b) - toUtc(a)) / DAY);
/** 0 = Monday … 6 = Sunday */
export const weekdayMon = (day: string) => (new Date(toUtc(day)).getUTCDay() + 6) % 7;
export const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); // m: 0-11
const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`; // m: 0-11

export function todayStr(): string {
  const d = new Date();
  return ymd(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Minutes between two "…THH:MM" values. */
const minutes = (a: string, b: string) => daysBetween(dayOf(a), dayOf(b)) * 1440 + toMin(timeOf(b)) - toMin(timeOf(a));
const toMin = (t: string) => (t ? +t.slice(0, 2) * 60 + +t.slice(3, 5) : 0);
function addMinutes(s: string, mins: number): string {
  const total = toMin(timeOf(s)) + mins;
  const d = addDays(dayOf(s), Math.floor(total / 1440));
  const m = ((total % 1440) + 1440) % 1440;
  return `${d}T${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

/** The 42 days (6 weeks, Monday first) shown for a month. */
export function monthGrid(year: number, month: number): string[] {
  const first = ymd(year, month, 1);
  const start = addDays(first, -weekdayMon(first));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

// ----------------------------------------------------------------- repeat rules (RFC 5545 RRULE, common parts)
const WD = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
type Rule = { freq: string; interval: number; count?: number; until?: string; byday: { n: number; wd: number }[]; bymonthday: number[]; bymonth: number[]; other: boolean };

export function parseRule(rule: string): Rule | null {
  const r: Rule = { freq: "", interval: 1, byday: [], bymonthday: [], bymonth: [], other: false };
  for (const part of rule.split(";")) {
    const [k, v = ""] = part.split("=");
    const key = k.trim().toUpperCase();
    const val = v.trim().toUpperCase();
    if (key === "FREQ") r.freq = val;
    else if (key === "INTERVAL") r.interval = Math.max(1, parseInt(val) || 1);
    else if (key === "COUNT") r.count = Math.max(1, parseInt(val) || 1);
    else if (key === "UNTIL") r.until = `${val.slice(0, 4)}-${val.slice(4, 6)}-${val.slice(6, 8)}`;
    else if (key === "BYDAY")
      r.byday = val.split(",").flatMap((d) => {
        const m = /^([+-]?\d{1,2})?(MO|TU|WE|TH|FR|SA|SU)$/.exec(d.trim());
        return m ? [{ n: m[1] ? parseInt(m[1]) : 0, wd: WD.indexOf(m[2]) }] : [];
      });
    else if (key === "BYMONTHDAY") r.bymonthday = val.split(",").map((x) => parseInt(x)).filter((x) => x && Math.abs(x) <= 31);
    else if (key === "BYMONTH") r.bymonth = val.split(",").map((x) => parseInt(x)).filter((x) => x >= 1 && x <= 12);
    else if (key && key !== "WKST") r.other = true;
  }
  return ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].includes(r.freq) ? r : null;
}

/** Days in a month matching BYDAY (with optional "2nd"/"last" numbers) or BYMONTHDAY. */
function daysInMonthFor(y: number, m: number, r: Rule, fallbackDay: number): string[] {
  const n = daysInMonth(y, m);
  const out = new Set<number>();
  for (const d of r.bymonthday) {
    const day = d > 0 ? d : n + d + 1;
    if (day >= 1 && day <= n) out.add(day);
  }
  for (const { n: nth, wd } of r.byday) {
    const matches: number[] = [];
    for (let d = 1; d <= n; d++) if (weekdayMon(ymd(y, m, d)) === wd) matches.push(d);
    if (nth === 0) matches.forEach((d) => out.add(d));
    else {
      const pick = nth > 0 ? matches[nth - 1] : matches[matches.length + nth];
      if (pick) out.add(pick);
    }
  }
  if (!r.bymonthday.length && !r.byday.length && fallbackDay <= n) out.add(fallbackDay);
  return [...out].sort((a, b) => a - b).map((d) => ymd(y, m, d));
}

/**
 * Start days of every repeat of `start` (a day) until `to`, honouring COUNT/UNTIL.
 * With `from` (and no COUNT) it jumps ahead, so old daily events stay fast.
 */
export function repeatDays(startDay: string, rule: string, to: string, from?: string, cap = 3000): string[] {
  const r = parseRule(rule);
  if (!r) return [startDay];
  const out: string[] = [];
  const y0 = +startDay.slice(0, 4);
  const m0 = +startDay.slice(5, 7) - 1;
  const d0 = +startDay.slice(8, 10);
  const last = r.until && r.until < to ? r.until : to;
  const push = (days: string[]) => {
    for (const d of days) {
      if (d < startDay) continue;
      if (d > last || (r.count && out.length >= r.count) || out.length >= cap) return false;
      out.push(d);
    }
    return true;
  };
  let k0 = 0;
  if (from && !r.count && from > startDay) {
    const gap = daysBetween(startDay, from);
    const per = { DAILY: 1, WEEKLY: 7, MONTHLY: 28, YEARLY: 365 }[r.freq]! * r.interval;
    k0 = Math.max(0, Math.floor(gap / per) - 2);
    if (r.freq === "MONTHLY") k0 = Math.max(0, Math.floor(((+from.slice(0, 4) - y0) * 12 + (+from.slice(5, 7) - 1 - m0)) / r.interval) - 1);
    if (r.freq === "YEARLY") k0 = Math.max(0, Math.floor((+from.slice(0, 4) - y0) / r.interval) - 1);
  }
  for (let k = k0; k < k0 + cap; k++) {
    let days: string[] = [];
    if (r.freq === "DAILY") {
      const d = addDays(startDay, k * r.interval);
      if (r.byday.length && !r.byday.some((b) => b.wd === weekdayMon(d))) {
        if (d > last) break;
        continue;
      }
      days = [d];
    } else if (r.freq === "WEEKLY") {
      const weekStart = addDays(startDay, -weekdayMon(startDay) + 7 * k * r.interval);
      const wds = r.byday.length ? r.byday.map((b) => b.wd).sort() : [weekdayMon(startDay)];
      days = wds.map((wd) => addDays(weekStart, wd));
    } else if (r.freq === "MONTHLY") {
      const mi = m0 + k * r.interval;
      days = daysInMonthFor(y0 + Math.floor(mi / 12), mi % 12, r, d0);
    } else {
      const y = y0 + k * r.interval;
      const months = r.bymonth.length ? r.bymonth.map((m) => m - 1) : [m0];
      days = months.flatMap((m) => daysInMonthFor(y, m, r, d0));
    }
    if (!push(days) || (days.length && days[0] > last)) break;
  }
  return out;
}

/** Every appearance of the events between two days (inclusive). */
export function expand(events: CalEvent[], from: string, to: string): Occurrence[] {
  const out: Occurrence[] = [];
  const replaced = new Map<string, Set<string>>();
  for (const e of events) if (e.recurrenceId) (replaced.get(e.uid) ?? replaced.set(e.uid, new Set()).get(e.uid)!).add(e.recurrenceId);

  for (const e of events) {
    if (e.cancelled) continue;
    const startDay = dayOf(e.start);
    const lastDay = e.end ? dayOf(e.end) : startDay;
    const spanDays = Math.max(0, daysBetween(startDay, lastDay));
    const length = !e.allDay && e.end ? Math.max(0, minutes(e.start, e.end)) : 0;
    const starts = e.repeat ? repeatDays(startDay, e.repeat, to, addDays(from, -spanDays)) : [startDay];
    const skip = new Set([...e.skip, ...(replaced.get(e.uid) ?? [])]);
    for (const day of starts) {
      if (addDays(day, spanDays) < from || day > to) continue;
      const start = e.allDay ? day : `${day}T${timeOf(e.start)}`;
      if (e.repeat && (skip.has(start) || skip.has(day))) continue;
      const end = e.allDay ? (e.end ? addDays(day, spanDays) : null) : e.end ? addMinutes(start, length) : null;
      out.push({ event: e, start, end, firstDay: day, lastDay: end ? dayOf(end) : day, instance: start });
    }
  }
  return out.sort((a, b) => (a.firstDay !== b.firstDay ? (a.firstDay < b.firstDay ? -1 : 1) : Number(b.event.allDay) - Number(a.event.allDay) || a.start.localeCompare(b.start)));
}

export const onDay = (occ: Occurrence[], day: string) => occ.filter((o) => o.firstDay <= day && o.lastDay >= day);

// ----------------------------------------------------------------- words
const ORD = ["", "1st", "2nd", "3rd", "4th", "5th"];
const WD_NAME = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function describeRepeat(rule: string | null): string {
  if (!rule) return "Does not repeat";
  const r = parseRule(rule);
  if (!r || r.other) return "Repeats (custom)";
  const unit = { DAILY: "day", WEEKLY: "week", MONTHLY: "month", YEARLY: "year" }[r.freq]!;
  let s = r.interval === 1 ? `Every ${unit}` : `Every ${r.interval} ${unit}s`;
  if (r.byday.length) s += " on " + r.byday.map((b) => (b.n ? `the ${b.n === -1 ? "last" : ORD[b.n] ?? b.n} ` : "") + WD_NAME[b.wd]).join(", ");
  if (r.bymonthday.length) s += ` on day ${r.bymonthday.join(", ")}`;
  if (r.count) s += `, ${r.count} times`;
  if (r.until) s += `, until ${formatDay(r.until, { day: "numeric", month: "short", year: "numeric" })}`;
  return s;
}

/** Simple choices offered in the editor. */
export const REPEAT_CHOICES = [
  { value: "", label: "Does not repeat" },
  { value: "FREQ=DAILY", label: "Every day" },
  { value: "FREQ=WEEKLY", label: "Every week" },
  { value: "FREQ=WEEKLY;INTERVAL=2", label: "Every 2 weeks" },
  { value: "FREQ=MONTHLY", label: "Every month" },
  { value: "FREQ=YEARLY", label: "Every year (birthdays)" },
];

/** The rule without UNTIL/COUNT, and with a new UNTIL (a day) if given. */
export function withUntil(rule: string, until: string | null, allDay: boolean): string {
  const base = rule.split(";").filter((p) => !/^(UNTIL|COUNT)=/i.test(p.trim()));
  if (until) base.push(`UNTIL=${until.replace(/-/g, "")}${allDay ? "" : "T235959Z"}`);
  return base.join(";");
}

export const ruleBase = (rule: string | null) => (rule ?? "").split(";").filter((p) => !/^(UNTIL|COUNT)=/i.test(p.trim())).join(";");

export function formatDay(day: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) {
  return new Date(toUtc(day)).toLocaleDateString([], { ...opts, timeZone: "UTC" });
}

export function formatTime(t: string): string {
  if (!t) return "";
  return new Date(Date.UTC(2000, 0, 1, +t.slice(0, 2), +t.slice(3, 5))).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
}

export function whenText(o: Occurrence): string {
  if (o.event.allDay) {
    return o.lastDay > o.firstDay ? `${formatDay(o.firstDay, { day: "numeric", month: "short" })} – ${formatDay(o.lastDay, { day: "numeric", month: "short" })}` : "All day";
  }
  const t = formatTime(timeOf(o.start));
  return o.end ? `${t} – ${formatTime(timeOf(o.end))}` : t;
}

// ----------------------------------------------------------------- backend
export type ImportReport = { added: number; updated: number; unchanged: number; keptYours: number; stillDeleted: number; inFile: number; calendarName: string | null; scanned: number; ignored: number; problems: string[] };
export type ImportResult = { report: ImportReport; summary: string; events: CalEvent[]; canUndo: boolean };
export type ExportReport = { added: number; updated: number; unchanged: number; removed: number; keptInFile: number; newerInFile: number; total: number };
export type ExportResult = { report: ExportReport; summary: string; path: string };

export type SyncResult = { report: { added: number; updated: number; unchanged: number; removed: number }; summary: string; events: CalEvent[]; sources: CalSource[]; notModified: boolean };
export type RefreshResult = { messages: string[]; errors: string[]; events: CalEvent[]; sources: CalSource[] };
export type CalState = { events: CalEvent[]; sources: CalSource[] };
export type ExportOptions = { includeBills?: boolean; includeSubscribed?: boolean };

export const calApi = {
  load: () => (isDesktop ? call<CalEvent[]>("cal_load") : Promise.resolve(mockEvents())),
  state: () => (isDesktop ? call<CalState>("cal_state") : Promise.resolve({ events: mockEvents(), sources: mockSources })),
  save: (event: CalEvent) => (isDesktop ? call<CalEvent[]>("cal_save", { event }) : Promise.resolve(mockSave(event))),
  remove: (key: string) => (isDesktop ? call<CalEvent[]>("cal_delete", { key }) : Promise.resolve(mockDelete(key))),
  importFile: (path: string, member: string | null, profile: string) => call<ImportResult>("cal_import", { path, member, profile }),
  importPeople: (path: string, member: string | null, alarms: number[], profile: string) => call<ImportResult>("cal_import_people", { path, member, alarms, profile }),
  undoImport: () => call<CalEvent[]>("cal_undo_import"),
  exportFile: (path: string, member: string | null, name: string | null, profile: string, o: ExportOptions = {}) =>
    call<ExportResult>("cal_export", { path, member, name, profile, includeBills: !!o.includeBills, includeSubscribed: !!o.includeSubscribed }),
  syncSource: (source: Partial<CalSource> & { id: string; kind: "holidays" | "bills"; name: string }, events: CalEvent[]) =>
    isDesktop ? call<SyncResult>("cal_sync_source", { source, events }) : Promise.resolve(mockSync(source as CalSource, events)),
  removeSource: (id: string) => (isDesktop ? call<CalState>("cal_remove_source", { id }) : Promise.resolve(mockRemoveSource(id))),
  updateSource: (id: string, name: string | null, member: string | null, alarms: number[] | null) => call<CalState>("cal_source_update", { id, name, member, alarms }),
  subAdd: (url: string, name: string | null, member: string | null, alarms: number[], profile: string) => call<SyncResult>("cal_sub_add", { url, name, member, alarms, profile }),
  subRefresh: (id: string | null, profile: string, quiet = false) => call<RefreshResult>("cal_sub_refresh", { id, profile, quiet }),
};

export const isIcs = (p: string) => /\.(ics|ical|ifb|icalendar)$/i.test(p);

// ----------------------------------------------------------------- browser preview mock
let mock: CalEvent[] | null = null;
function mockEvents(): CalEvent[] {
  if (mock) return mock;
  const t = todayStr();
  const e = (title: string, start: string, more: Partial<CalEvent> = {}): CalEvent => ({ ...blankEvent(start), uid: Math.random().toString(36).slice(2), title, allDay: start.length === 10, ...more });
  mock = [
    e("Dentist – Riya", `${addDays(t, 2)}T16:30`, { end: `${addDays(t, 2)}T17:15`, member: "Riya" }),
    e("Grandma's birthday 🎂", addDays(t, 5), { repeat: "FREQ=YEARLY", member: null }),
    e("Swimming", `${addDays(t, -3)}T07:00`, { end: `${addDays(t, -3)}T08:00`, repeat: "FREQ=WEEKLY", member: "Aarav" }),
    e("Goa trip", addDays(t, 12), { end: addDays(t, 16) }),
  ];
  return mock;
}
let mockSources: CalSource[] = [];
function mockSync(src: CalSource, events: CalEvent[]): SyncResult {
  const prefix = `${src.id}|`;
  const keep = mockEvents().filter((e) => !e.uid.startsWith(prefix));
  const mapped = events.map((e) => ({ ...e, uid: prefix + e.uid, source: src.id }));
  mock = [...keep, ...mapped];
  mockSources = [...mockSources.filter((s) => s.id !== src.id), { ...src, count: mapped.length, lastSync: Date.now(), lastError: null, url: null, member: src.member ?? null, alarms: src.alarms ?? [], config: src.config ?? {} }];
  return { report: { added: mapped.length, updated: 0, unchanged: 0, removed: 0 }, summary: `Updated ${src.name}`, events: mock, sources: mockSources, notModified: false };
}
function mockRemoveSource(id: string): CalState {
  mock = mockEvents().filter((e) => e.source !== id);
  mockSources = mockSources.filter((s) => s.id !== id);
  return { events: mock, sources: mockSources };
}
function mockSave(ev: CalEvent): CalEvent[] {
  const list = mockEvents();
  const saved = { ...ev, uid: ev.uid || Math.random().toString(36).slice(2), modified: Date.now() };
  const i = list.findIndex((x) => eventKey(x) === eventKey(saved));
  mock = i >= 0 ? list.map((x, j) => (j === i ? saved : x)) : [...list, saved];
  return mock;
}
function mockDelete(key: string): CalEvent[] {
  mock = mockEvents().filter((x) => eventKey(x) !== key && !(x.recurrenceId && x.uid === key));
  return mock;
}
