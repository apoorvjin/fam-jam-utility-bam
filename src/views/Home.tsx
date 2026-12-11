import { CalendarDays, FileText, Receipt, Image as ImageIcon, Upload, X } from "lucide-react";
import { useMemo, useState } from "react";
import { money, statusOf } from "../lib/bills";
import { useBills } from "../lib/billsStore";
import { HistoryList } from "../components/HistoryList";
import { memberColor, upcoming } from "../components/MiniCalendar";
import { formatDay, isIcs, todayStr, whenText } from "../lib/calendar";
import { ToolCard } from "../components/ToolCard";
import { Button, Tag } from "../components/ui";
import { useDropTarget } from "../components/useJob";
import { pickFiles } from "../lib/api";
import { kindOf } from "../lib/files";
import { bytes, fileName, greeting } from "../lib/format";
import { useActiveProfile, useStore } from "../lib/store";
import { TOOLS, suggestTools, toolById } from "../tools/registry";

function BillsCard() {
  const doc = useBills((s) => s.doc);
  const setView = useStore((s) => s.setView);
  const today = todayStr();
  const list = doc.bills
    .filter((b) => !b.archived)
    .map((b) => ({ b, st: statusOf(b, today) }))
    .filter((r) => r.st.due && r.st.days !== null && r.st.days <= 14)
    .sort((a, c) => a.st.due!.localeCompare(c.st.due!))
    .slice(0, 4);
  if (!list.length) return null;
  return (
    <div className="mt-4 rounded-2xl border border-line bg-panel px-5 py-4" data-testid="home-bills">
      <div className="flex items-center gap-2">
        <Receipt size={16} className="text-warn" />
        <h2 className="flex-1 text-[14px] font-semibold">Bills due soon</h2>
        <button className="text-xs text-muted hover:text-text" onClick={() => setView({ name: "bills" })}>Open bills</button>
      </div>
      <ul className="mt-2 grid gap-x-6 gap-y-1 md:grid-cols-2">
        {list.map(({ b, st }) => (
          <li key={b.id} className="flex items-center gap-2.5 py-1 text-sm">
            <span className={st.status === "overdue" ? "w-24 shrink-0 text-xs font-semibold text-danger" : "w-24 shrink-0 text-xs font-semibold text-accent"}>
              {st.status === "overdue" ? "Overdue" : st.days === 0 ? "Today" : formatDay(st.due!, { weekday: "short", day: "numeric", month: "short" })}
            </span>
            <span className="min-w-0 flex-1 truncate">{b.name}</span>
            <span className="shrink-0 text-xs text-faint">{money(b.amount, doc.currency)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Home() {
  const profile = useActiveProfile();
  const history = useStore((s) => s.history);
  const prefs = useStore((s) => s.prefs);
  const dragging = useStore((s) => s.dragging);
  const [dropped, setDropped] = useState<string[]>([]);
  const events = useStore((s) => s.events);
  const openCalendar = useStore((s) => s.openCalendar);
  const today_ = todayStr();
  const soon = useMemo(() => upcoming(events, today_, 21, 4), [events, today_]);
  // Calendar files go straight into the calendar (as an update); everything else gets suggestions.
  const receive = (paths: string[]) => {
    const ics = paths.filter(isIcs);
    if (ics.length) openCalendar(undefined, ics);
    else setDropped(paths);
  };
  useDropTarget(receive);

  const mine = history.filter((h) => h.profile === profile.id);
  const today = new Date();
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const todayCount = mine.filter((h) => h.at >= startOfDay).length;
  const weekAgo = startOfDay - 6 * 86400000;
  const savedWeek = mine.filter((h) => h.at >= weekAgo).reduce((n, h) => n + Math.max(0, h.before - h.after), 0);

  // Week strip like a calendar: activity per day.
  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(startOfDay - (6 - i) * 86400000);
        const next = d.getTime() + 86400000;
        return { d, count: mine.filter((h) => h.at >= d.getTime() && h.at < next).length };
      }),
    [mine, startOfDay],
  );

  const favIds = prefs.favorites[profile.id] ?? [];
  const quick = [...favIds.map(toolById).filter(Boolean), ...["pdf.merge", "pdf.compress", "photo.resize", "pdf.fromImages", "photo.printSheet", "pdf.split", "photo.convert", "pdf.toImages"].map(toolById)]
    .filter((t, i, a) => t && a.findIndex((x) => x!.id === t.id) === i)
    .slice(0, 8) as typeof TOOLS;

  const suggestions = dropped.length ? suggestTools(dropped.map(kindOf)) : [];
  const kinds = new Set(dropped.map(kindOf));

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-10 pb-16 pt-9">
        <h1 className="text-[34px] font-bold tracking-tight">Home</h1>
        <div className="mt-1 text-sm text-muted">{today.toLocaleDateString([], { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</div>

        <div className="mt-6 flex gap-2">
          {days.map(({ d, count }, i) => {
            const isToday = i === 6;
            return (
              <div key={i} className={`flex w-14 flex-col items-center rounded-2xl py-2.5 ${isToday ? "border border-line-strong bg-card" : ""}`}>
                <div className={`text-[19px] font-semibold ${isToday ? "text-accent" : ""}`}>{d.getDate()}</div>
                <div className={`text-[11px] ${isToday ? "text-accent" : "text-faint"}`}>{d.toLocaleDateString([], { weekday: "short" })}</div>
                <div className="mt-1.5 flex h-1.5 gap-0.5">
                  {Array.from({ length: Math.min(count, 4) }).map((_, k) => (
                    <span key={k} className="h-1.5 w-1.5 rounded-full bg-accent/80" />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-panel px-5 py-4 text-[15px]">
          <span>
            {greeting()}, {profile.name === "Me" ? "there" : profile.name}! {profile.emoji} You have
          </span>
          <Chip color="var(--accent)">{todayCount} {todayCount === 1 ? "job" : "jobs"} today</Chip>
          <span>and saved</span>
          <Chip color="var(--ok)">{bytes(savedWeek)} this week</Chip>
        </div>

        {/* Coming up (family calendar) */}
        <div className="mt-4 rounded-2xl border border-line bg-panel px-5 py-4">
          <div className="flex items-center gap-2">
            <CalendarDays size={16} className="text-accent" />
            <h2 className="flex-1 text-[14px] font-semibold">Coming up</h2>
            <button className="text-xs text-muted hover:text-text" onClick={() => openCalendar()}>
              Open calendar
            </button>
          </div>
          {soon.length === 0 ? (
            <div className="mt-2 text-sm text-muted">
              Nothing in the next three weeks. Add birthdays and school dates in the <button className="text-accent hover:underline" onClick={() => openCalendar()}>calendar</button>, or drop an .ics file here to import one.
            </div>
          ) : (
            <ul className="mt-2 grid gap-x-6 gap-y-1 md:grid-cols-2">
              {soon.map((o) => (
                <li key={o.event.uid + o.instance}>
                  <button onClick={() => openCalendar(o.firstDay < today_ ? today_ : o.firstDay)} className="flex w-full items-center gap-2.5 rounded-lg py-1 text-left text-sm hover:text-accent">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: memberColor(o.event.member, prefs.profiles) }} />
                    <span className="w-24 shrink-0 text-xs font-semibold text-accent">{o.firstDay <= today_ ? "Today" : formatDay(o.firstDay, { weekday: "short", day: "numeric", month: "short" })}</span>
                    <span className="min-w-0 flex-1 truncate">{o.event.title || "(no title)"}</span>
                    <span className="shrink-0 text-xs text-faint">{whenText(o)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <BillsCard />

        {/* Drop area */}
        <div className="mt-6">
          {dropped.length === 0 ? (
            <button
              onClick={async () => {
                const p = await pickFiles("any", true);
                if (p.length) receive(p);
              }}
              className={`flex w-full items-center gap-5 rounded-2xl border-2 border-dashed px-6 py-7 text-left transition-colors ${dragging ? "border-accent bg-accent-soft" : "border-line-strong hover:border-accent"}`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <Upload size={26} />
              </div>
              <div>
                <div className="text-[16px] font-semibold">Drop any PDFs, photos or calendar files here</div>
                <div className="mt-0.5 text-sm text-muted">We’ll suggest what you can do with them — or pick a tool below.</div>
              </div>
            </button>
          ) : (
            <div className="fade-in rounded-2xl border border-line bg-panel p-5">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex -space-x-1.5">
                  {kinds.has("pdf") && <Bubble color="var(--tag-pdf)"><FileText size={15} /></Bubble>}
                  {kinds.has("image") && <Bubble color="var(--tag-photo)"><ImageIcon size={15} /></Bubble>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">What would you like to do with {dropped.length === 1 ? fileName(dropped[0]) : `these ${dropped.length} files`}?</div>
                  {kinds.size > 1 && <div className="text-xs text-warn">You dropped PDFs and photos together — tools take one kind at a time.</div>}
                  {kinds.has("other") && <div className="text-xs text-warn">Some files aren’t PDFs or photos and will be skipped.</div>}
                </div>
                <Button size="sm" variant="ghost" icon={<X size={14} />} onClick={() => setDropped([])}>Clear</Button>
              </div>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {(suggestions.length ? suggestions : TOOLS.slice(0, 4)).slice(0, 8).map((t) => (
                  <ToolCard key={t.id} tool={t} files={dropped.filter((p) => t.accepts.includes(kindOf(p)))} />
                ))}
              </div>
            </div>
          )}
        </div>

        <h2 className="mb-3 mt-9 text-[13px] font-semibold uppercase tracking-wide text-faint">Quick tools</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {quick.map((t) => (
            <ToolCard key={t.id} tool={t} />
          ))}
        </div>

        <div className="mb-1 mt-9 flex items-center justify-between">
          <h2 className="text-[13px] font-semibold uppercase tracking-wide text-faint">Recent</h2>
          {mine.length > 5 && (
            <button className="text-xs text-muted hover:text-text" onClick={() => useStore.getState().setView({ name: "recent" })}>
              See all
            </button>
          )}
        </div>
        <HistoryList entries={mine.slice(0, 6)} empty="Things you make will show up here, so you can find them again." />
        <div className="mt-8 flex flex-wrap gap-2 text-xs text-faint">
          <Tag kind="pdf">PDF</Tag> {TOOLS.filter((t) => t.category === "pdf").length} tools
          <Tag kind="photo">Photo</Tag> {TOOLS.filter((t) => t.category === "photo").length} tools
          <Tag kind="more">Create</Tag> {TOOLS.filter((t) => t.category === "create").length} tools · everything works offline
        </div>
      </div>
    </div>
  );
}

function Chip({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex h-7 items-center rounded-lg px-2.5 text-[13px] font-semibold" style={{ color, background: `color-mix(in srgb, ${color} 15%, transparent)` }}>
      {children}
    </span>
  );
}

function Bubble({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-panel" style={{ background: `color-mix(in srgb, ${color} 25%, var(--panel))`, color }}>
      {children}
    </span>
  );
}
