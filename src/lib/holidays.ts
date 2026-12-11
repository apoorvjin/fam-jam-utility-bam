// National and regional holiday packs, worked out on this computer (no internet needed).
import { addDays, blankEvent, calApi, todayStr, type CalEvent, type CalSource } from "./calendar";

export type HolidayType = "public" | "bank" | "optional" | "school" | "observance";
export const HOLIDAY_TYPES: { id: HolidayType; label: string; hint: string }[] = [
  { id: "public", label: "Public holidays", hint: "Days off work and school" },
  { id: "bank", label: "Bank holidays", hint: "Banks and offices closed" },
  { id: "optional", label: "Optional holidays", hint: "Take them if your employer allows" },
  { id: "school", label: "School holidays", hint: "Where the country lists them" },
  { id: "observance", label: "Observances", hint: "Well-known days, such as Easter Sunday or Mother's Day" },
];

export type HolidayConfig = { country: string; state: string; types: HolidayType[] };

type HD = {
  getHolidays(year: number): { date: string; start: Date; end: Date; name: string; type: string }[];
  getStates(c: string): Record<string, string> | undefined;
  getCountries(lang?: string): Record<string, string>;
};

async function lib(): Promise<new (c?: string, s?: string) => HD> {
  const m: any = await import("date-holidays");
  return m.default ?? m;
}

export async function listCountries(): Promise<{ code: string; name: string }[]> {
  const H = await lib();
  return Object.entries(new H().getCountries("en"))
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function listStates(country: string): Promise<{ code: string; name: string }[]> {
  const H = await lib();
  const s = new H().getStates(country);
  return s ? Object.entries(s).map(([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name)) : [];
}

const slug = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
const TYPE_NOTE: Record<string, string> = { public: "Public holiday", bank: "Bank holiday", optional: "Optional holiday", school: "School holiday", observance: "Observance" };

/** All holidays of the pack for the given years, as calendar events. */
export async function holidayEvents(cfg: HolidayConfig, years: number[]): Promise<CalEvent[]> {
  const H = await lib();
  const hd = cfg.state ? new H(cfg.country, cfg.state) : new H(cfg.country);
  const out = new Map<string, CalEvent>();
  for (const y of years) {
    for (const h of hd.getHolidays(y)) {
      if (!cfg.types.includes(h.type as HolidayType)) continue;
      const day = h.date.slice(0, 10);
      const span = Math.max(1, Math.round((h.end.getTime() - h.start.getTime()) / 86400000));
      const uid = `${day}-${slug(h.name)}`;
      if (out.has(uid)) continue;
      out.set(uid, {
        ...blankEvent(day),
        uid,
        title: h.name,
        allDay: true,
        start: day,
        end: span > 1 ? addDays(day, span - 1) : null,
        notes: TYPE_NOTE[h.type] ?? "",
        kind: "holiday",
      });
    }
  }
  return [...out.values()].sort((a, b) => a.start.localeCompare(b.start));
}

export const holidayYears = (today = todayStr()) => {
  const y = +today.slice(0, 4);
  return [y - 1, y, y + 1, y + 2];
};

export const holidaySourceId = (c: HolidayConfig) => `holidays-${c.country}${c.state ? "-" + c.state : ""}`;

/** Follow (or update) a holiday pack: the calendar then holds exactly these events. */
export async function syncHolidays(cfg: HolidayConfig, name: string, alarms: number[], member: string | null) {
  const events = await holidayEvents(cfg, holidayYears());
  return calApi.syncSource({ id: holidaySourceId(cfg), kind: "holidays", name, alarms, member, config: cfg }, events);
}

/** Roll every followed pack forward to the current years (called when the app starts). */
export async function refreshHolidays(sources: CalSource[]): Promise<boolean> {
  let changed = false;
  for (const s of sources.filter((x) => x.kind === "holidays" && x.config?.country)) {
    try {
      const r = await syncHolidays(s.config as HolidayConfig, s.name, s.alarms, s.member);
      if (r.report.added + r.report.updated + r.report.removed > 0) changed = true;
    } catch {
      /* keep what is already there */
    }
  }
  return changed;
}

