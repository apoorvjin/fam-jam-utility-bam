// The extra calendar panels: subscribe to a link, holiday packs, birthdays & anniversaries, printable pages.
import clsx from "clsx";
import { Cake, CircleAlert, FileText, Heart, Link2, Plus, RefreshCw, Trash2, Upload } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button, Field, Notice, Section, Segmented, Select, TextInput, Toggle } from "../components/ui";
import { pickFiles } from "../lib/api";
import { blankEvent, calApi, formatDay, type CalEvent, type CalSource, type ImportResult } from "../lib/calendar";
import { printMonth, printWeek, printYear } from "../lib/calprint";
import { fileName } from "../lib/format";
import { HOLIDAY_TYPES, listCountries, listStates, syncHolidays, type HolidayConfig, type HolidayType } from "../lib/holidays";
import { alarmChoices } from "../lib/reminders";
import { safeName, saveMade } from "../lib/saveFile";
import { useStore } from "../lib/store";

export type Ctx = {
  members: string[];
  profileId: string;
  busy: boolean;
  run: <T>(fn: () => Promise<T>) => Promise<T | null>;
  /** Selected day on the calendar ("2026-12-11"). */
  day: string;
};

const memberOptions = (members: string[]) => [{ value: "", label: "The whole family" }, ...members.map((m) => ({ value: m, label: m }))];
const timeMinutes = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);

function ago(ms: number): string {
  if (!ms) return "never";
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return `${Math.round(m / 1440)} days ago`;
}

// ----------------------------------------------------------------- subscribe
const SUGGESTIONS = [
  { name: "India holidays (with Diwali, Holi, Eid)", url: "https://calendar.google.com/calendar/ical/en.indian%23holiday%40group.v.calendar.google.com/public/basic.ics" },
  { name: "US holidays", url: "https://calendar.google.com/calendar/ical/en.usa%23holiday%40group.v.calendar.google.com/public/basic.ics" },
  { name: "UK holidays", url: "https://calendar.google.com/calendar/ical/en.uk%23holiday%40group.v.calendar.google.com/public/basic.ics" },
];

export function SubscribePanel({ ctx }: { ctx: Ctx }) {
  const sources = useStore((s) => s.sources).filter((x) => x.kind === "url");
  const setCalendar = useStore((s) => s.setCalendar);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [member, setMember] = useState("");
  const [remind, setRemind] = useState("0");
  const [msg, setMsg] = useState<string | null>(null);

  const add = async (u = url, n = name) => {
    setMsg(null);
    const r = await ctx.run(() => calApi.subAdd(u.trim(), n.trim() || null, member || null, remind === "0" ? [] : [Number(remind)], ctx.profileId));
    if (r) {
      setCalendar({ events: r.events, sources: r.sources });
      setMsg(r.summary);
      setUrl("");
      setName("");
    }
  };
  const refresh = async (id: string | null) => {
    setMsg(null);
    const r = await ctx.run(() => calApi.subRefresh(id, ctx.profileId));
    if (r) {
      setCalendar({ events: r.events, sources: r.sources });
      setMsg([...r.messages, ...r.errors].join("\n") || "Nothing to refresh.");
    }
  };
  const remove = async (s: CalSource) => {
    if (!confirm(`Stop following “${s.name}”? Its ${s.count} events are removed from your calendar.`)) return;
    const r = await ctx.run(() => calApi.removeSource(s.id));
    if (r) setCalendar(r);
  };

  return (
    <Section title="Follow a calendar link">
      <p className="text-sm leading-relaxed text-muted">Paste the link to a school, club, sports team or holiday calendar (it ends in <b>.ics</b>, or starts with <b>webcal://</b>). The events appear here and stay up to date.</p>
      <Notice>These events are read-only here, because the owner of the calendar keeps them up to date. You can still turn them off any time.</Notice>
      <Field label="Calendar link"><TextInput value={url} onChange={(e) => setUrl(e.target.value)} placeholder="webcal://example.org/term-dates.ics" /></Field>
      <Field label="Name (optional)"><TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Taken from the calendar" /></Field>
      <Field label="Events belong to"><Select value={member} onChange={setMember} options={memberOptions(ctx.members)} /></Field>
      <Field label="Remind me" hint="Only for events that have a time of day.">
        <Select value={remind} onChange={setRemind} options={[{ value: "0", label: "No reminders" }, { value: "15", label: "15 minutes before" }, { value: "60", label: "1 hour before" }, { value: "1440", label: "1 day before" }]} />
      </Field>
      <Button variant="primary" className="w-full" disabled={ctx.busy || !url.trim()} icon={<Link2 size={16} />} onClick={() => add()}>Follow this calendar</Button>
      {msg && <Notice kind="ok"><span className="whitespace-pre-line">{msg}</span></Notice>}

      {sources.length > 0 && (
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <div className="text-[13px] font-semibold text-muted">You follow</div>
            <Button size="sm" variant="ghost" icon={<RefreshCw size={13} />} disabled={ctx.busy} onClick={() => refresh(null)}>Update all</Button>
          </div>
          {sources.map((s) => (
            <div key={s.id} className="rounded-xl border border-line bg-card p-3 text-sm">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{s.name}</div>
                  <div className="mt-0.5 text-xs text-faint">{s.count} events · updated {ago(s.lastSync)}</div>
                  {s.lastError && <div className="mt-1 flex gap-1 text-xs text-danger"><CircleAlert size={12} className="mt-0.5 shrink-0" />{s.lastError}</div>}
                </div>
                <button aria-label={`Update ${s.name}`} className="text-faint hover:text-text" onClick={() => refresh(s.id)}><RefreshCw size={14} /></button>
                <button aria-label={`Stop following ${s.name}`} className="text-faint hover:text-danger" onClick={() => remove(s)}><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2 pt-2">
        <div className="text-[13px] font-semibold text-muted">Suggestions</div>
        {SUGGESTIONS.map((s) => (
          <button key={s.url} disabled={ctx.busy || sources.some((x) => x.url === s.url)} onClick={() => add(s.url, s.name)} className="flex w-full items-center gap-2 rounded-xl border border-line px-3 py-2 text-left text-sm text-muted hover:border-line-strong hover:text-text disabled:opacity-50">
            <Plus size={14} /> {s.name}
          </button>
        ))}
        <p className="text-xs text-faint">Needs an internet connection. Everything else in Fam Jam works offline.</p>
      </div>
    </Section>
  );
}

// ----------------------------------------------------------------- holidays
export function HolidaysPanel({ ctx }: { ctx: Ctx }) {
  const sources = useStore((s) => s.sources).filter((x) => x.kind === "holidays");
  const setCalendar = useStore((s) => s.setCalendar);
  const allDayTime = useStore((s) => s.prefs.reminders.allDayTime);
  const [countries, setCountries] = useState<{ code: string; name: string }[]>([]);
  const [states, setStates] = useState<{ code: string; name: string }[]>([]);
  const [country, setCountry] = useState("");
  const [state, setState] = useState("");
  const [types, setTypes] = useState<HolidayType[]>(["public", "bank"]);
  const [remind, setRemind] = useState("none");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    listCountries().then(setCountries).catch(() => {});
  }, []);
  useEffect(() => {
    setState("");
    if (country) listStates(country).then(setStates).catch(() => setStates([]));
    else setStates([]);
  }, [country]);

  const choices = alarmChoices(true, timeMinutes(allDayTime));
  const alarms = remind === "none" ? [] : [choices[remind === "day" ? 0 : 1].minutes];
  const toggle = (t: HolidayType) => setTypes((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]));
  const countryName = countries.find((c) => c.code === country)?.name ?? country;
  const stateName = states.find((s) => s.code === state)?.name;

  const follow = async () => {
    setMsg(null);
    const cfg: HolidayConfig = { country, state, types };
    const name = `Holidays: ${countryName}${stateName ? ` (${stateName})` : ""}`;
    const r = await ctx.run(() => syncHolidays(cfg, name, alarms, null));
    if (r) {
      setCalendar({ events: r.events, sources: r.sources });
      setMsg(`${name}: ${r.sources.find((s) => s.name === name)?.count ?? 0} holidays added for the next few years.`);
    }
  };
  const remove = async (s: CalSource) => {
    const r = await ctx.run(() => calApi.removeSource(s.id));
    if (r) setCalendar(r);
  };

  return (
    <Section title="Holidays">
      <p className="text-sm leading-relaxed text-muted">Add a country's holidays to your calendar. They are worked out on this computer, need no internet, and roll forward every year.</p>
      <Field label="Country">
        <Select value={country} onChange={setCountry} options={[{ value: "", label: countries.length ? "Choose a country…" : "Loading…" }, ...countries.map((c) => ({ value: c.code, label: c.name }))]} />
      </Field>
      {states.length > 0 && (
        <Field label="State or region (optional)" hint="Adds the holidays only that region has.">
          <Select value={state} onChange={setState} options={[{ value: "", label: "Whole country" }, ...states.map((s) => ({ value: s.code, label: s.name }))]} />
        </Field>
      )}
      <div className="space-y-2">
        <div className="text-[13px] font-medium text-muted">Include</div>
        {HOLIDAY_TYPES.map((t) => (
          <Toggle key={t.id} checked={types.includes(t.id)} onChange={() => toggle(t.id)} label={t.label} hint={t.hint} />
        ))}
      </div>
      <Field label="Remind me">
        <Select value={remind} onChange={setRemind} options={[{ value: "none", label: "No reminders" }, { value: "day", label: choices[0].label }, { value: "before", label: choices[1].label }]} />
      </Field>
      <Button variant="primary" className="w-full" disabled={ctx.busy || !country || !types.length} icon={<Plus size={16} />} onClick={follow}>Add these holidays</Button>
      {msg && <Notice kind="ok">{msg}</Notice>}
      {country === "IN" && (
        <Notice kind="warn">For India, the dates that follow the moon (Diwali, Holi, Eid and others) are not in the built-in list. Add them with “India holidays” under <b>Subscribe</b>.</Notice>
      )}
      {sources.length > 0 && (
        <div className="space-y-2 pt-2">
          <div className="text-[13px] font-semibold text-muted">Your holidays</div>
          {sources.map((s) => (
            <div key={s.id} className="flex items-center gap-2 rounded-xl border border-line bg-card px-3 py-2.5 text-sm">
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{s.name}</div>
                <div className="text-xs text-faint">{s.count} days · {(s.config?.types ?? []).join(", ")}</div>
              </div>
              <button aria-label={`Remove ${s.name}`} className="text-faint hover:text-danger" onClick={() => remove(s)}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

// ----------------------------------------------------------------- birthdays & anniversaries
export function PeoplePanel({ ctx, dropped }: { ctx: Ctx; /** Contact files dropped on the window while this panel was closed or open. */ dropped?: { id: number; paths: string[] } }) {
  const events = useStore((s) => s.events);
  const setEvents = useStore((s) => s.setEvents);
  const allDayTime = useStore((s) => s.prefs.reminders.allDayTime);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"birthday" | "anniversary">("birthday");
  const [date, setDate] = useState("");
  const [noYear, setNoYear] = useState(false);
  const [remind, setRemind] = useState<number[]>([0]);
  const [member, setMember] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const choices = alarmChoices(true, timeMinutes(allDayTime)).slice(0, 4);
  const alarms = remind.map((i) => choices[i].minutes);
  const counts = useMemo(() => ({ b: events.filter((e) => e.kind === "birthday").length, a: events.filter((e) => e.kind === "anniversary").length }), [events]);

  const addPerson = async () => {
    setAdded(null);
    const day = noYear ? `1904-${date.slice(5)}` : date;
    const ev: CalEvent = { ...blankEvent(day), title: `${name.trim()}'s ${kind}`, allDay: true, repeat: "FREQ=YEARLY", kind, noYear, alarms, member: member || null };
    const list = await ctx.run(() => calApi.save(ev));
    if (list) {
      setEvents(list);
      setAdded(`${ev.title} added.`);
      setName("");
      setDate("");
    }
  };
  const importPath = async (p: string) => {
    const r = await ctx.run(() => calApi.importPeople(p, member || null, alarms, ctx.profileId));
    if (r) {
      setEvents(r.events);
      setResult(r);
    }
  };
  const importFile = async () => {
    const [p] = await pickFiles("contacts", false);
    if (p) await importPath(p);
  };
  useEffect(() => {
    if (dropped?.paths.length) void (async () => { for (const p of dropped.paths) await importPath(p); })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dropped?.id]);
  const toggleRemind = (i: number) => setRemind((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]));

  return (
    <Section title="Birthdays & anniversaries">
      <p className="text-sm text-muted">Bring them in from your phone's contacts, or add people one at a time. They repeat every year.</p>
      <div className="flex gap-2 text-xs text-faint"><Cake size={14} /> {counts.b} birthday{counts.b === 1 ? "" : "s"} · <Heart size={14} /> {counts.a} anniversar{counts.a === 1 ? "y" : "ies"}</div>
      <Field label="Remind me">
        <div className="flex flex-wrap gap-1.5">
          {choices.map((c, i) => (
            <button key={c.minutes} onClick={() => toggleRemind(i)} className={clsx("h-8 rounded-lg border px-2.5 text-[12.5px]", remind.includes(i) ? "border-accent bg-accent/15 text-text" : "border-line text-muted hover:text-text")}>{c.label}</button>
          ))}
        </div>
      </Field>
      <Field label="They belong to"><Select value={member} onChange={setMember} options={memberOptions(ctx.members)} /></Field>

      <div className="space-y-2 rounded-2xl border border-line bg-card p-4">
        <div className="text-[13px] font-semibold">From contacts</div>
        <p className="text-xs leading-relaxed text-muted">Export your contacts as <b>.vcf</b> (iPhone: Contacts → Export vCard; Google Contacts → Export → vCard) or use a <b>.csv</b> with Name and Birthday columns. You can also drop the file on the window. Importing again only updates names and dates; your reminders and changes stay.</p>
        <Button className="w-full" disabled={ctx.busy} icon={<Upload size={16} />} onClick={importFile}>Choose a contacts file…</Button>
        {result && (
          <div className="space-y-1.5 text-[13px]">
            <div className="font-medium">{result.summary}</div>
            <div className="text-xs text-muted">{result.report.scanned} contacts looked at, {result.report.ignored} had no date.</div>
            {result.report.problems.length > 0 && (
              <Notice kind="warn">
                <div className="space-y-1">
                  <div className="font-medium">Not added (dates are unclear, so nothing was guessed):</div>
                  <ul className="list-disc pl-4 text-xs">{result.report.problems.map((p, i) => <li key={i}>{p}</li>)}</ul>
                </div>
              </Notice>
            )}
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-2xl border border-line bg-card p-4">
        <div className="text-[13px] font-semibold">Add one person</div>
        <Segmented value={kind} onChange={setKind} options={[{ value: "birthday", label: "Birthday" }, { value: "anniversary", label: "Anniversary" }]} />
        <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Name, e.g. Grandma" aria-label="Name" />
        <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
        <Toggle checked={noYear} onChange={setNoYear} label="I don't know the year" />
        <Button variant="primary" className="w-full" disabled={ctx.busy || !name.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(date)} icon={<Plus size={16} />} onClick={addPerson}>Add to calendar</Button>
        {added && <div className="text-xs text-ok">{added}</div>}
      </div>
    </Section>
  );
}

// ----------------------------------------------------------------- print
export function PrintPanel({ ctx }: { ctx: Ctx }) {
  const events = useStore((s) => s.events);
  const [kind, setKind] = useState<"month" | "week" | "year">("month");
  const [paper, setPaper] = useState<"a4" | "letter">("a4");
  const [member, setMember] = useState("");
  const [heading, setHeading] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const y = +ctx.day.slice(0, 4);
  const m = +ctx.day.slice(5, 7) - 1;
  const what = kind === "month" ? new Date(Date.UTC(y, m, 1)).toLocaleDateString("en", { month: "long", year: "numeric", timeZone: "UTC" }) : kind === "year" ? String(y) : `the week of ${formatDay(ctx.day, { day: "numeric", month: "short" })}`;

  const save = async () => {
    setSaved(null);
    const o = { paper, accent: "#d9482a", member: member || null, heading: heading.trim() };
    const p = await ctx.run(() =>
      saveMade({
        toolId: "calendar.print",
        defaultName: `${safeName(`${kind}-${kind === "week" ? ctx.day : kind === "month" ? ctx.day.slice(0, 7) : y}`, "calendar")}.pdf`,
        filter: { name: "PDF", extensions: ["pdf"] },
        title: `Printed ${kind} calendar for ${what}`,
        bytes: () => (kind === "month" ? printMonth(events, y, m, o) : kind === "week" ? printWeek(events, ctx.day, o) : printYear(events, y, o)),
      }),
    );
    if (p) setSaved(p);
  };

  return (
    <Section title="Print a calendar">
      <p className="text-sm text-muted">Make a PDF to print for the fridge, school bag or office. It shows what is on your calendar now, with holidays and bills.</p>
      <Segmented value={kind} onChange={setKind} options={[{ value: "month", label: "Month" }, { value: "week", label: "Week" }, { value: "year", label: "Year" }]} />
      <p className="text-xs text-faint">Prints {what}. Pick another day on the calendar to print a different one.</p>
      <Field label="Whose events"><Select value={member} onChange={setMember} options={[{ value: "", label: "Everyone" }, ...ctx.members.map((x) => ({ value: x, label: x }))]} /></Field>
      <Field label="Title line (optional)"><TextInput value={heading} onChange={(e) => setHeading(e.target.value)} placeholder="The Rao family" /></Field>
      <Segmented value={paper} onChange={setPaper} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }]} />
      <Button variant="primary" className="w-full" disabled={ctx.busy} icon={<FileText size={16} />} onClick={save}>Save PDF</Button>
      {saved && <Notice kind="ok">Saved {fileName(saved)}</Notice>}
    </Section>
  );
}

