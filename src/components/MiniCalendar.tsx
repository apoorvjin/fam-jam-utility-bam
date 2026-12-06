import clsx from "clsx";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { addDays, expand, formatDay, monthGrid, onDay, timeOf, formatTime, todayStr, type CalEvent } from "../lib/calendar";
import { PROFILE_COLORS, useStore, type Profile } from "../lib/store";

/** Colour for a family member's events (their profile colour, else a stable pick). */
export function memberColor(member: string | null, profiles: Profile[]): string {
  if (!member) return "var(--muted)";
  const p = profiles.find((x) => x.name.toLowerCase() === member.toLowerCase());
  if (p) return p.color;
  let h = 0;
  for (const c of member) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PROFILE_COLORS[h % PROFILE_COLORS.length];
}

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

/** Small month calendar for the left pane. */
export function MiniCalendar() {
  const events = useStore((s) => s.events);
  const profiles = useStore((s) => s.prefs.profiles);
  const view = useStore((s) => s.view);
  const openCalendar = useStore((s) => s.openCalendar);
  const today = todayStr();
  const selected = view.name === "calendar" ? (view.date ?? today) : null;
  const [month, setMonth] = useState(() => ({ y: +today.slice(0, 4), m: +today.slice(5, 7) - 1 }));
  const grid = useMemo(() => monthGrid(month.y, month.m), [month]);
  const occ = useMemo(() => expand(events, grid[0], grid[41]), [events, grid]);
  const next = useMemo(() => nextUp(events, today), [events, today]);
  const shift = (d: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m + d) / 12), m: (((m + d) % 12) + 12) % 12 }));
  const title = new Date(Date.UTC(month.y, month.m, 1)).toLocaleDateString([], { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <div className="px-1.5" aria-label="Calendar">
      <div className="flex items-center px-1.5 pb-1">
        <button className="flex-1 text-left text-[13px] font-semibold hover:text-accent" onClick={() => openCalendar(selected ?? today)}>
          {title}
        </button>
        <button aria-label="Previous month" onClick={() => shift(-1)} className="flex h-6 w-6 items-center justify-center rounded-md text-faint hover:bg-card hover:text-text">
          <ChevronLeft size={14} />
        </button>
        <button aria-label="Next month" onClick={() => shift(1)} className="flex h-6 w-6 items-center justify-center rounded-md text-faint hover:bg-card hover:text-text">
          <ChevronRight size={14} />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-[10px] font-medium text-faint">
        {WEEK.map((d, i) => (
          <div key={i} className="py-0.5">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5 text-center">
        {grid.map((day) => {
          const inMonth = +day.slice(5, 7) - 1 === month.m;
          const items = onDay(occ, day);
          const dots = [...new Set(items.map((o) => memberColor(o.event.member, profiles)))].slice(0, 3);
          return (
            <button
              key={day}
              onClick={() => openCalendar(day)}
              title={items.length ? `${formatDay(day)}: ${items.map((o) => o.event.title).join(", ")}` : formatDay(day)}
              aria-label={formatDay(day)}
              className={clsx(
                "relative mx-auto flex h-[26px] w-[26px] flex-col items-center justify-center rounded-full text-[11.5px] transition-colors",
                day === selected ? "bg-accent font-semibold text-white" : day === today ? "font-bold text-accent ring-1 ring-accent" : "hover:bg-card",
                !inMonth && day !== selected && "text-faint/60",
              )}
            >
              {+day.slice(8, 10)}
              {dots.length > 0 && (
                <span className="absolute bottom-[2px] flex gap-[2px]">
                  {dots.map((c) => (
                    <span key={c} className="h-[3px] w-[3px] rounded-full" style={{ background: day === selected ? "white" : c }} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {next && (
        <button
          onClick={() => openCalendar(next.firstDay)}
          className="mt-2 flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-[12px] text-muted hover:bg-card hover:text-text"
          title="Next event"
        >
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: memberColor(next.event.member, profiles) }} />
          <span className="min-w-0 flex-1 truncate">{next.event.title || "(no title)"}</span>
          <span className="shrink-0 text-faint">{next.firstDay === today ? (next.event.allDay ? "Today" : formatTime(timeOf(next.start))) : formatDay(next.firstDay, { day: "numeric", month: "short" })}</span>
        </button>
      )}
    </div>
  );
}

/** The next thing coming up (today's not-yet-finished events count). */
export function nextUp(events: CalEvent[], today: string) {
  const now = new Date();
  const nowStr = `${today}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  return expand(events, today, addDays(today, 60)).find((o) => o.lastDay >= today && (o.event.allDay || (o.end ?? o.start) >= nowStr)) ?? null;
}

export function upcoming(events: CalEvent[], today: string, days = 14, limit = 5) {
  return expand(events, today, addDays(today, days)).filter((o) => o.lastDay >= today).slice(0, limit);
}
