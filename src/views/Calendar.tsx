import clsx from "clsx";
import { Bell, Cake, CalendarDays, ChevronLeft, ChevronRight, CircleCheck, Download, FolderOpen, Flag, Heart, Link2, MapPin, Plus, Printer, Receipt, Repeat, Trash2, Undo2, Upload, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { memberColor } from "../components/MiniCalendar";
import { Button, Field, Notice, Section, Select, TextInput, Toggle } from "../components/ui";
import { useDropTarget } from "../components/useJob";
import { pickFiles, pickSavePath, revealPath } from "../lib/api";
import {
  REPEAT_CHOICES,
  addDays,
  blankEvent,
  calApi,
  dayOf,
  describeRepeat,
  eventKey,
  expand,
  formatDay,
  isIcs,
  monthGrid,
  onDay,
  parseRule,
  ruleBase,
  timeOf,
  todayStr,
  whenText,
  withUntil,
  type CalEvent,
  type ExportResult,
  type ImportResult,
  type Occurrence,
} from "../lib/calendar";
import { fileName } from "../lib/format";
import { alarmChoices, alarmLabel } from "../lib/reminders";
import { HolidaysPanel, PeoplePanel, PrintPanel, SubscribePanel } from "./CalendarMore";
import { useActiveProfile, useStore } from "../lib/store";

type Panel = { kind: "day" } | { kind: "edit"; event: CalEvent; instance: string | null } | { kind: "import" } | { kind: "export" } | { kind: "subscribe" } | { kind: "holidays" } | { kind: "people" } | { kind: "print" };

export default function CalendarView({ date }: { date?: string }) {
  const events = useStore((s) => s.events);
  const setEvents = useStore((s) => s.setEvents);
  const profiles = useStore((s) => s.prefs.profiles);
  const today = todayStr();
  const [selected, setSelected] = useState(date ?? today);
  const [month, setMonth] = useState(() => ({ y: +(date ?? today).slice(0, 4), m: +(date ?? today).slice(5, 7) - 1 }));
  const [panel, setPanel] = useState<Panel>({ kind: "day" });
  const [filter, setFilter] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [dropped, setDropped] = useState<{ id: number; paths: string[] } | undefined>();

  // Follow the sidebar calendar.
  useEffect(() => {
    if (!date) return;
    setSelected(date);
    setMonth({ y: +date.slice(0, 4), m: +date.slice(5, 7) - 1 });
    setPanel((p) => (p.kind === "edit" ? p : { kind: "day" }));
  }, [date]);

  const grid = useMemo(() => monthGrid(month.y, month.m), [month]);
  const visible = useMemo(() => (filter ? events.filter((e) => (e.member ?? "") === filter) : events), [events, filter]);
  const occ = useMemo(() => expand(visible, grid[0], grid[41]), [visible, grid]);
  const members = useMemo(() => {
    const names = new Set(profiles.map((p) => p.name));
    events.forEach((e) => e.member && names.add(e.member));
    return [...names];
  }, [profiles, events]);

  const shift = (d: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m + d) / 12), m: (((m + d) % 12) + 12) % 12 }));
  const goToday = () => {
    setSelected(today);
    setMonth({ y: +today.slice(0, 4), m: +today.slice(5, 7) - 1 });
    setPanel({ kind: "day" });
  };
  const pick = (day: string) => {
    setSelected(day);
    if (panel.kind === "edit") setPanel({ kind: "day" });
  };
  const edit = (o: Occurrence) => setPanel({ kind: "edit", event: o.event, instance: o.event.repeat ? o.instance : null });
  const add = (day = selected) => setPanel({ kind: "edit", event: { ...blankEvent(day), member: filter }, instance: null });

  const run = async <T,>(fn: () => Promise<T>): Promise<T | null> => {
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      setError(String(e));
      return null;
    } finally {
      setBusy(false);
    }
  };

  const save = async (e: CalEvent) => {
    const list = await run(() => calApi.save(e));
    if (list) {
      setEvents(list);
      setImportResult((r) => (r ? { ...r, canUndo: false } : r));
      if (!e.repeat) {
        const d = dayOf(e.start);
        setSelected(d);
        setMonth({ y: +d.slice(0, 4), m: +d.slice(5, 7) - 1 });
      }
      setPanel({ kind: "day" });
    }
  };
  const remove = async (key: string) => {
    const list = await run(() => calApi.remove(key));
    if (list) {
      setEvents(list);
      setImportResult((r) => (r ? { ...r, canUndo: false } : r));
      setPanel({ kind: "day" });
    }
  };

  // ------------------------------------------------------------ import / export
  const profile = useActiveProfile();
  const prefs = useStore((s) => s.prefs);
  const updatePrefs = useStore((s) => s.updatePrefs);
  const [importMember, setImportMember] = useState<string>(prefs.calImport?.member ?? "");
  const [exportMember, setExportMember] = useState<string>(prefs.calExport?.member ?? "");

  const [exportBills, setExportBills] = useState(false);
  const [exportSubscribed, setExportSubscribed] = useState(false);
  const ctx = { members, profileId: profile.id, busy, run, day: selected };

  const importFiles = async (paths: string[]) => {
    setPanel({ kind: "import" });
    for (const path of paths) {
      const r = await run(() => calApi.importFile(path, importMember || null, profile.id));
      if (!r) return;
      setEvents(r.events);
      setImportResult(r);
      updatePrefs({ calImport: { path, member: importMember || null } });
    }
  };
  const exportTo = async (path: string) => {
    setPanel({ kind: "export" });
    const r = await run(() => calApi.exportFile(path, exportMember || null, null, profile.id, { includeBills: exportBills, includeSubscribed: exportSubscribed }));
    if (r) {
      setExportResult(r);
      updatePrefs({ calExport: { path: r.path, member: exportMember || null } });
    }
  };
  const undo = async () => {
    const list = await run(() => calApi.undoImport());
    if (list) {
      setEvents(list);
      setImportResult(null);
    }
  };

  // Calendar files dropped on the window: update that file while Export is open, otherwise import.
  const panelRef = useRef(panel);
  panelRef.current = panel;
  useDropTarget((paths) => {
    const people = paths.filter((p) => /\.(vcf|csv)$/i.test(p));
    if (people.length) {
      setPanel({ kind: "people" });
      setDropped({ id: Date.now(), paths: people });
      if (people.length === paths.length) return;
    }
    const ics = paths.filter(isIcs);
    if (!ics.length) {
      setError("Only calendar files (.ics) can be dropped here.");
      return;
    }
    if (panelRef.current.kind === "export") exportTo(ics[0]);
    else importFiles(ics);
  });
  // Files handed over from Home or the command palette.
  useEffect(() => {
    const incoming = useStore.getState().takeIncoming().filter(isIcs);
    if (incoming.length) importFiles(incoming);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const monthTitle = new Date(Date.UTC(month.y, month.m, 1)).toLocaleDateString([], { month: "long", year: "numeric", timeZone: "UTC" });
  const dayItems = onDay(occ, selected);

  return (
    <div className="flex h-full min-h-0">
      <div className="flex min-w-0 flex-1 flex-col px-8 pb-6 pt-7">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <CalendarDays size={24} />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-[26px] font-bold tracking-tight">Calendar</h1>
            <p className="truncate text-[15px] text-muted">Birthdays, school dates and plans for the whole family.</p>
          </div>
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          {([
              ["import", "Import", <Upload size={14} key="i" />],
              ["export", "Export", <Download size={14} key="e" />],
              ["people", "Birthdays", <Cake size={14} key="b" />],
              ["holidays", "Holidays", <Flag size={14} key="h" />],
              ["subscribe", "Follow", <Link2 size={14} key="s" />],
              ["print", "Print", <Printer size={14} key="p" />],
            ] as const).map(([k, label, icon]) => (
              <Button key={k} size="sm" icon={icon} onClick={() => setPanel({ kind: k } as Panel)} className={clsx(panel.kind === k && "!border-accent")}>
                {label}
              </Button>
            ))}
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="flex items-center">
            <button aria-label="Previous month" onClick={() => shift(-1)} className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-card hover:text-text">
              <ChevronLeft size={18} />
            </button>
            <button aria-label="Next month" onClick={() => shift(1)} className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-card hover:text-text">
              <ChevronRight size={18} />
            </button>
          </div>
          <h2 className="min-w-44 text-[19px] font-semibold">{monthTitle}</h2>
          <Button size="sm" onClick={goToday}>Today</Button>
          <div className="ml-auto flex flex-wrap gap-1.5">
            <Chip active={filter === null} onClick={() => setFilter(null)}>Everyone</Chip>
            {members.map((m) => (
              <Chip key={m} active={filter === m} onClick={() => setFilter(filter === m ? null : m)} color={memberColor(m, profiles)}>
                {m}
              </Chip>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-line pb-1.5 text-[12px] font-medium text-faint">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d} className="px-2">{d}</div>
          ))}
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6 border-l border-line">
          {grid.map((day) => {
            const items = onDay(occ, day);
            const inMonth = +day.slice(5, 7) - 1 === month.m;
            return (
              <div
                key={day}
                role="button"
                tabIndex={0}
                aria-label={formatDay(day)}
                onClick={() => pick(day)}
                onDoubleClick={() => add(day)}
                onKeyDown={(e) => e.key === "Enter" && pick(day)}
                className={clsx(
                  "group relative min-h-0 cursor-pointer overflow-hidden border-b border-r border-line p-1 transition-colors",
                  day === selected ? "bg-accent-soft" : "hover:bg-card",
                  !inMonth && "bg-bg/40",
                )}
              >
                <div className="flex items-center justify-between px-1">
                  <span
                    className={clsx(
                      "flex h-6 min-w-6 items-center justify-center rounded-full text-[12.5px]",
                      day === today ? "bg-accent px-1.5 font-bold text-white" : inMonth ? "text-text" : "text-faint",
                    )}
                  >
                    {+day.slice(8, 10) === 1 ? formatDay(day, { day: "numeric", month: "short" }) : +day.slice(8, 10)}
                  </span>
                  <button
                    aria-label={`Add event on ${formatDay(day)}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelected(day);
                      add(day);
                    }}
                    className="hidden h-5 w-5 items-center justify-center rounded text-faint hover:bg-card-hover hover:text-text group-hover:flex"
                  >
                    <Plus size={13} />
                  </button>
                </div>
                <div className="mt-0.5 space-y-0.5">
                  {items.slice(0, 3).map((o) => (
                    <EventChip key={eventKey(o.event) + o.instance} o={o} day={day} color={memberColor(o.event.member, profiles)} onClick={() => { setSelected(day); edit(o); }} />
                  ))}
                  {items.length > 3 && <div className="px-1.5 text-[11px] font-medium text-faint">+{items.length - 3} more</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <aside className="flex w-[352px] shrink-0 flex-col border-l border-line bg-panel">
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
          {error && (
            <Notice kind="error">
              <div className="flex items-start gap-2">
                <span className="flex-1">{error}</span>
                <button aria-label="Dismiss" onClick={() => setError(null)}><X size={14} /></button>
              </div>
            </Notice>
          )}
          {panel.kind === "day" && <DayPanel day={selected} items={dayItems} onEdit={edit} colorOf={(m) => memberColor(m, profiles)} />}
          {panel.kind === "edit" && (
            <Editor
              key={eventKey(panel.event) + (panel.instance ?? "")}
              event={panel.event}
              instance={panel.instance}
              members={members}
              busy={busy}
              onSave={save}
              onDelete={remove}
              onCancel={() => setPanel({ kind: "day" })}
              onManage={(k) => (k === "bills" ? useStore.getState().setView({ name: "bills" }) : setPanel({ kind: k }))}
            />
          )}
          {panel.kind === "subscribe" && <SubscribePanel ctx={ctx} />}
          {panel.kind === "holidays" && <HolidaysPanel ctx={ctx} />}
          {panel.kind === "people" && <PeoplePanel ctx={ctx} dropped={dropped} />}
          {panel.kind === "print" && <PrintPanel ctx={ctx} />}
          {panel.kind === "import" && (
            <Section title="Import a calendar" actions={<CloseButton onClick={() => setPanel({ kind: "day" })} />}>
              <p className="text-sm leading-relaxed text-muted">
                Bring in events from Google Calendar, Apple Calendar, Outlook or a school or club calendar (an <b>.ics</b> file).
              </p>
              <Notice>
                Importing <b>updates</b> your calendar: events already here are updated, new ones are added, and nothing is duplicated. Import the same file again any time to pick up changes.
              </Notice>
              <Field label="New events belong to">
                <Select value={importMember} onChange={setImportMember} options={[{ value: "", label: "The whole family" }, ...members.map((m) => ({ value: m, label: m }))]} />
              </Field>
              <div className="space-y-2">
                {prefs.calImport && (
                  <Button variant="primary" className="w-full" disabled={busy} onClick={() => importFiles([prefs.calImport!.path])} icon={<Upload size={16} />}>
                    <span className="truncate">Import again: {fileName(prefs.calImport.path)}</span>
                  </Button>
                )}
                <Button variant={prefs.calImport ? "secondary" : "primary"} className="w-full" disabled={busy} onClick={async () => importFiles(await pickFiles("calendar", true))} icon={<Upload size={16} />}>
                  Choose calendar file…
                </Button>
                <div className="text-center text-xs text-faint">or drop .ics files on the window</div>
              </div>
              {importResult && (
                <ResultCard title={importResult.summary} path={prefs.calImport?.path}>
                  <Counts
                    items={[
                      ["Added", importResult.report.added],
                      ["Updated", importResult.report.updated],
                      ["Unchanged", importResult.report.unchanged],
                      ["Kept your newer edits", importResult.report.keptYours],
                      ["Stayed deleted", importResult.report.stillDeleted],
                    ]}
                  />
                  {importResult.canUndo && (
                    <Button size="sm" icon={<Undo2 size={14} />} onClick={undo} disabled={busy}>
                      Undo this import
                    </Button>
                  )}
                </ResultCard>
              )}
            </Section>
          )}
          {panel.kind === "export" && (
            <Section title="Export to a calendar file" actions={<CloseButton onClick={() => setPanel({ kind: "day" })} />}>
              <p className="text-sm leading-relaxed text-muted">Save events as an <b>.ics</b> file that Google, Apple and Outlook calendars can open.</p>
              <Notice>
                Exporting to an existing file <b>updates</b> it: changed events are updated, events you deleted are removed and new ones are added. Events added to the file somewhere else are kept.
              </Notice>
              <Field label="Whose events">
                <Select value={exportMember} onChange={setExportMember} options={[{ value: "", label: "Everyone" }, ...members.map((m) => ({ value: m, label: m }))]} />
              </Field>
              <Toggle checked={exportBills} onChange={setExportBills} label="Include bills & renewals" hint="Off by default: bills usually stay private to this app." />
              <Toggle checked={exportSubscribed} onChange={setExportSubscribed} label="Include followed calendars and holidays" hint="Off by default: you can follow those from the original source." />
              <div className="space-y-2">
                {prefs.calExport && (
                  <Button variant="primary" className="w-full" disabled={busy} onClick={() => exportTo(prefs.calExport!.path)} icon={<Download size={16} />}>
                    <span className="truncate">Update {fileName(prefs.calExport.path)}</span>
                  </Button>
                )}
                <Button
                  className="w-full"
                  disabled={busy}
                  icon={<Download size={16} />}
                  onClick={async () => {
                    const [p] = await pickFiles("calendar", false);
                    if (p) exportTo(p);
                  }}
                >
                  Update a calendar file…
                </Button>
                <Button
                  variant={prefs.calExport ? "secondary" : "primary"}
                  className="w-full"
                  disabled={busy}
                  icon={<Plus size={16} />}
                  onClick={async () => {
                    const p = await pickSavePath(`${exportMember || "Family"} calendar.ics`, { name: "Calendar file", extensions: ["ics"] });
                    if (p) exportTo(p);
                  }}
                >
                  Save as a new file…
                </Button>
                <div className="text-center text-xs text-faint">or drop an .ics file here to update it</div>
              </div>
              {exportResult && (
                <ResultCard title={exportResult.summary} path={exportResult.path}>
                  <Counts
                    items={[
                      ["Added", exportResult.report.added],
                      ["Updated", exportResult.report.updated],
                      ["Removed", exportResult.report.removed],
                      ["Unchanged", exportResult.report.unchanged],
                      ["Kept from the file", exportResult.report.keptInFile],
                      ["Newer in the file", exportResult.report.newerInFile],
                    ]}
                  />
                  {exportResult.report.newerInFile > 0 && <div className="text-xs text-muted">Some events were changed in the file more recently. Import the file to bring those changes in.</div>}
                </ResultCard>
              )}
            </Section>
          )}
        </div>
        {panel.kind === "day" && (
          <div className="border-t border-line p-5">
            <Button variant="primary" size="lg" className="w-full" icon={<Plus size={18} />} onClick={() => add()}>
              Add event
            </Button>
          </div>
        )}
      </aside>
    </div>
  );
}

function Chip({ active, onClick, color, children }: { active: boolean; onClick: () => void; color?: string; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={clsx("flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[12.5px] transition-colors", active ? "border-line-strong bg-card-hover text-text" : "border-line text-muted hover:text-text")}
    >
      {color && <span className="h-2 w-2 rounded-full" style={{ background: color }} />}
      {children}
    </button>
  );
}

function EventChip({ o, day, color, onClick }: { o: Occurrence; day: string; color: string; onClick: () => void }) {
  const continues = o.firstDay < day;
  const time = !o.event.allDay && !continues ? timeOf(o.start) : "";
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      title={`${o.event.title}${o.event.location ? ` · ${o.event.location}` : ""}`}
      className={clsx("flex w-full items-center gap-1 truncate rounded-md px-1.5 py-[1px] text-left text-[11.5px] leading-[17px]", o.event.allDay || continues ? "text-text" : "text-muted hover:text-text")}
      style={o.event.allDay || o.lastDay > o.firstDay ? { background: `color-mix(in srgb, ${color} 24%, transparent)` } : undefined}
    >
      {!(o.event.allDay || o.lastDay > o.firstDay) && <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />}
      <KindIcon e={o.event} />
      {time && <span className="shrink-0 text-faint">{time}</span>}
      <span className="truncate">{o.event.title || "(no title)"}</span>
    </button>
  );
}

function KindIcon({ e, size = 11 }: { e: CalEvent; size?: number }) {
  const p = { size, className: "shrink-0 opacity-80" };
  if (e.kind === "birthday") return <Cake {...p} aria-label="Birthday" />;
  if (e.kind === "anniversary") return <Heart {...p} aria-label="Anniversary" />;
  if (e.kind === "bill") return <Receipt {...p} aria-label="Bill" />;
  if (e.kind === "holiday") return <Flag {...p} aria-label="Holiday" />;
  if (e.source) return <Link2 {...p} aria-label="Followed calendar" />;
  return null;
}

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button aria-label="Close" onClick={onClick} className="text-faint hover:text-text">
      <X size={16} />
    </button>
  );
}

function DayPanel({ day, items, onEdit, colorOf }: { day: string; items: Occurrence[]; onEdit: (o: Occurrence) => void; colorOf: (m: string | null) => string }) {
  const today = todayStr();
  const rel = day === today ? "Today" : day === addDays(today, 1) ? "Tomorrow" : day === addDays(today, -1) ? "Yesterday" : null;
  return (
    <div className="space-y-4">
      <div>
        {rel && <div className="text-xs font-semibold uppercase tracking-wide text-accent">{rel}</div>}
        <h3 className="text-[19px] font-semibold">{formatDay(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h3>
      </div>
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-faint">Nothing planned. Double-click a day or use “Add event”.</div>
      ) : (
        <ul className="space-y-2">
          {items.map((o) => (
            <li key={eventKey(o.event) + o.instance}>
              <button onClick={() => onEdit(o)} className="flex w-full gap-3 rounded-xl border border-line bg-card px-3 py-2.5 text-left hover:bg-card-hover">
                <span className="w-1 shrink-0 rounded-full" style={{ background: colorOf(o.event.member) }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">{o.event.title || "(no title)"}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                    <span>{whenText(o)}</span>
                    {o.event.member && <span>· {o.event.member}</span>}
                    {o.event.repeat && <Repeat size={11} className="text-faint" aria-label="Repeats" />}
                    {o.event.alarms.length > 0 && <Bell size={11} className="text-faint" aria-label="Has a reminder" />}
                    <KindIcon e={o.event} />
                  </span>
                  {o.event.location && (
                    <span className="mt-0.5 flex items-center gap-1 truncate text-xs text-faint">
                      <MapPin size={11} /> {o.event.location}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Editor({
  event,
  instance,
  members,
  busy,
  onSave,
  onDelete,
  onCancel,
  onManage,
}: {
  event: CalEvent;
  instance: string | null;
  members: string[];
  busy: boolean;
  onSave: (e: CalEvent) => void;
  onDelete: (key: string) => void;
  onCancel: () => void;
  onManage: (kind: "bills" | "subscribe" | "holidays") => void;
}) {
  const sources = useStore((s) => s.sources);
  const allDayTime = useStore((s) => s.prefs.reminders.allDayTime);
  const isNew = !event.uid;
  const [title, setTitle] = useState(event.title);
  const [allDay, setAllDay] = useState(event.allDay);
  const [startDay, setStartDay] = useState(dayOf(event.start));
  const [startTime, setStartTime] = useState(timeOf(event.start) || "09:00");
  const [endDay, setEndDay] = useState(event.end ? dayOf(event.end) : dayOf(event.start));
  const [endTime, setEndTime] = useState(event.end ? timeOf(event.end) : event.allDay ? "10:00" : "");
  const [repeat, setRepeat] = useState(ruleBase(event.repeat));
  const [until, setUntil] = useState(() => parseRule(event.repeat ?? "")?.until ?? "");
  const [member, setMember] = useState(event.member ?? "");
  const [location, setLocation] = useState(event.location);
  const [notes, setNotes] = useState(event.notes);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [alarms, setAlarms] = useState<number[]>(event.alarms ?? []);

  const start = allDay ? startDay : `${startDay}T${startTime}`;
  const end = allDay ? (endDay > startDay ? endDay : null) : endTime ? `${endDay < startDay ? startDay : endDay}T${endTime}` : null;
  const invalid = !title.trim() ? "Give the event a name." : !startDay ? "Choose a date." : end && end <= start && !allDay ? "The end must be after the start." : null;
  const choices = REPEAT_CHOICES.some((c) => c.value === repeat) ? REPEAT_CHOICES : [...REPEAT_CHOICES, { value: repeat, label: describeRepeat(repeat) }];

  const src = event.source ? sources.find((s) => s.id === event.source) : null;
  if (event.source) {
    const kindOfSource = src?.kind ?? "url";
    return (
      <div className="space-y-4">
        <Section title={event.kind === "bill" ? "Bill" : event.kind === "holiday" ? "Holiday" : "Followed event"} actions={<CloseButton onClick={onCancel} />}>
          <div>
            <div className="text-[17px] font-semibold leading-snug">{event.title}</div>
            <div className="mt-1 text-sm text-muted">{formatDay(dayOf(event.start), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}{!event.allDay && timeOf(event.start) ? ` · ${timeOf(event.start)}` : ""}</div>
            {event.location && <div className="mt-1 flex items-center gap-1 text-sm text-muted"><MapPin size={13} /> {event.location}</div>}
          </div>
          {event.notes && <p className="whitespace-pre-line rounded-xl bg-card px-3 py-2 text-sm text-muted">{event.notes}</p>}
          {event.alarms.length > 0 && <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted"><Bell size={13} />{event.alarms.map((a) => alarmLabel(a, event.allDay)).join(" · ")}</div>}
          <Notice>
            {kindOfSource === "bills" ? "This comes from your Bills & renewals list, so it is changed there." : kindOfSource === "holidays" ? `This holiday comes from “${src?.name ?? "a holiday list"}”. Remove the list to get rid of it.` : `This comes from the calendar “${src?.name ?? "you follow"}”, which keeps it up to date. You can stop following it.`}
          </Notice>
          <Button className="w-full" onClick={() => onManage(kindOfSource === "bills" ? "bills" : kindOfSource === "holidays" ? "holidays" : "subscribe")}>
            {kindOfSource === "bills" ? "Open Bills & renewals" : "Manage this list"}
          </Button>
        </Section>
      </div>
    );
  }

  const choices2 = alarmChoices(allDay, +allDayTime.slice(0, 2) * 60 + +allDayTime.slice(3, 5));
  const toggleAlarm = (m: number) => setAlarms((a) => (a.includes(m) ? a.filter((x) => x !== m) : [...a, m]));
  const customAlarms = alarms.filter((a) => !choices2.some((c) => c.minutes === a));

  const submit = () => {
    if (invalid) return;
    onSave({
      ...event,
      title: title.trim(),
      allDay,
      start,
      end,
      repeat: repeat ? withUntil(repeat, until || null, allDay) : null,
      member: member || null,
      location: location.trim(),
      notes: notes.trim(),
      alarms,
    });
  };
  const skipThisDay = () => instance && onSave({ ...event, skip: [...event.skip, instance] });

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Section title={isNew ? "New event" : "Edit event"} actions={<CloseButton onClick={onCancel} />}>
        <TextInput autoFocus={isNew} placeholder="What's happening? e.g. Riya's birthday" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" />
        <Toggle checked={allDay} onChange={setAllDay} label="All day" />
        <div className="grid grid-cols-2 gap-2">
          <Field label={allDay ? "From" : "Starts"}>
            <TextInput type="date" value={startDay} onChange={(e) => { setStartDay(e.target.value); if (endDay < e.target.value) setEndDay(e.target.value); }} aria-label="Start date" />
          </Field>
          {allDay ? (
            <Field label="To">
              <TextInput type="date" value={endDay} min={startDay} onChange={(e) => setEndDay(e.target.value)} aria-label="End date" />
            </Field>
          ) : (
            <Field label="At">
              <TextInput type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} aria-label="Start time" />
            </Field>
          )}
        </div>
        {!allDay && (
          <div className="grid grid-cols-2 gap-2">
            <Field label="Ends">
              <TextInput type="date" value={endDay} min={startDay} onChange={(e) => setEndDay(e.target.value)} aria-label="End date" />
            </Field>
            <Field label="At">
              <TextInput type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} aria-label="End time" />
            </Field>
          </div>
        )}
        <Field label="Repeat">
          <Select value={repeat} onChange={setRepeat} options={choices} />
        </Field>
        {repeat && (
          <Field label="Repeat until" hint="Leave empty to repeat forever.">
            <TextInput type="date" value={until} min={startDay} onChange={(e) => setUntil(e.target.value)} aria-label="Repeat until" />
          </Field>
        )}
        {instance && <Notice>This event repeats. Changes here apply to every repeat (the first one is on {formatDay(dayOf(event.start), { day: "numeric", month: "short", year: "numeric" })}).</Notice>}
        <Field label="Remind me">
          <div className="flex flex-wrap gap-1.5">
            {choices2.map((c) => (
              <button type="button" key={c.minutes} onClick={() => toggleAlarm(c.minutes)} aria-pressed={alarms.includes(c.minutes)} className={clsx("h-8 rounded-lg border px-2.5 text-[12.5px] transition-colors", alarms.includes(c.minutes) ? "border-accent bg-accent/15 text-text" : "border-line text-muted hover:text-text")}>
                {c.label}
              </button>
            ))}
            {customAlarms.map((a) => (
              <button type="button" key={a} onClick={() => toggleAlarm(a)} aria-pressed className="h-8 rounded-lg border border-accent bg-accent/15 px-2.5 text-[12.5px] text-text" title="Click to remove">
                {alarmLabel(a, allDay)} ×
              </button>
            ))}
          </div>
        </Field>
        <Field label="Who">
          <Select value={member} onChange={setMember} options={[{ value: "", label: "The whole family" }, ...members.map((m) => ({ value: m, label: m }))]} />
        </Field>
        <Field label="Where">
          <TextInput placeholder="Optional" value={location} onChange={(e) => setLocation(e.target.value)} aria-label="Location" />
        </Field>
        <Field label="Notes">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Optional"
            className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-text outline-none placeholder:text-faint focus:border-accent"
          />
        </Field>
        {event.extra.length > 0 && <div className="text-xs text-faint">Other details from the original calendar (like attendees) are kept.</div>}
      </Section>

      {invalid && title && <div className="text-xs text-danger">{invalid}</div>}
      <Button type="submit" variant="primary" size="lg" className="w-full" disabled={!!invalid || busy}>
        {isNew ? "Add to calendar" : "Save changes"}
      </Button>
      {!isNew &&
        (confirmDelete ? (
          <div className="space-y-2 rounded-xl border border-line p-3">
            <div className="text-sm">{instance ? "Delete just this day, or every repeat?" : "Delete this event?"}</div>
            <div className="flex flex-wrap gap-2">
              {instance && (
                <Button size="sm" variant="danger" onClick={skipThisDay} disabled={busy}>
                  Only {formatDay(dayOf(instance), { day: "numeric", month: "short" })}
                </Button>
              )}
              <Button size="sm" variant="danger" onClick={() => onDelete(eventKey(event))} disabled={busy}>
                {instance ? "Every repeat" : "Delete"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                Keep it
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="ghost" className="w-full !text-danger" icon={<Trash2 size={15} />} onClick={() => setConfirmDelete(true)}>
            Delete event
          </Button>
        ))}
    </form>
  );
}

function ResultCard({ title, path, children }: { title: string; path?: string; children: ReactNode }) {
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-card p-4">
      <div className="flex items-start gap-2">
        <CircleCheck size={18} className="mt-0.5 shrink-0 text-ok" />
        <div className="text-[13.5px] font-medium leading-snug">{title}</div>
      </div>
      {children}
      {path && (
        <Button size="sm" variant="ghost" icon={<FolderOpen size={14} />} onClick={() => revealPath(path)}>
          Show in folder
        </Button>
      )}
    </div>
  );
}

function Counts({ items }: { items: [string, number][] }) {
  const shown = items.filter(([, n], i) => n > 0 || i < 3);
  return (
    <div className="grid grid-cols-3 gap-2">
      {shown.map(([label, n]) => (
        <div key={label} className="rounded-xl bg-bg px-2 py-2 text-center">
          <div className={clsx("text-[18px] font-bold", n > 0 ? "text-text" : "text-faint")}>{n}</div>
          <div className="text-[11px] leading-tight text-faint">{label}</div>
        </div>
      ))}
    </div>
  );
}
