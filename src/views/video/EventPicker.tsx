import { CalendarDays, FolderOpen, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button, Field, IconButton, TextInput } from "../../components/ui";
import { call, pickFolder } from "../../lib/api";
import { addDays, expand, formatDay, todayStr } from "../../lib/calendar";
import { fileName } from "../../lib/format";
import { useStore } from "../../lib/store";
import { useVideos } from "../../lib/video/store";

export type FromEvent = { title: string; days: [string, string]; folder: string };

const short = (d: string) => formatDay(d, { day: "numeric", month: "short", year: "numeric" });

/** Choose something from the calendar; its photos are found by their dates. */
export function EventPicker({ pick, close }: { pick: (e: FromEvent) => void; close: () => void }) {
  const events = useStore((s) => s.events); const { doc, update } = useVideos();
  const [find, setFind] = useState(""); const [folder, setFolder] = useState(doc.folder ?? "");
  const [cur, setCur] = useState<{ key: string; title: string; from: string; to: string } | null>(null);
  useEffect(() => { if (!folder) call<string | null>("pictures_folder").then((p) => p && setFolder((f) => f || p)).catch(() => {}); }, [folder]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); close(); } }; window.addEventListener("keydown", k, true); return () => window.removeEventListener("keydown", k, true); }, [close]);
  const list = useMemo(() => {
    const today = todayStr();
    return expand(events, addDays(today, -365 * 3), today)
      // Bills and daily routines have no photos.
      .filter((o) => o.firstDay <= today && o.event.kind !== "bill" && !/FREQ=(DAILY|WEEKLY)/.test(o.event.repeat ?? ""))
      .reverse().map((o) => ({ key: `${o.event.uid}${o.instance}`, title: o.event.title, from: o.firstDay, to: o.lastDay }));
  }, [events]);
  const shown = list.filter((o) => o.title.toLowerCase().includes(find.trim().toLowerCase())).slice(0, 80);
  const ok = cur && folder && cur.from && cur.to && cur.from <= cur.to;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-6" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-label="Choose an event" className="flex max-h-full w-[520px] flex-col rounded-2xl border border-line bg-panel shadow-2xl">
        <div className="flex items-center gap-2 border-b border-line px-5 py-4"><h2 className="flex-1 text-[17px] font-semibold">Which event is it about?</h2><IconButton label="Close" onClick={close}><X size={18} /></IconButton></div>
        <div className="flex min-h-0 flex-col gap-3 p-5">
          <TextInput autoFocus aria-label="Search events" placeholder="Search, for example “Goa”" value={find} onChange={(e) => setFind(e.target.value)} />
          <ul className="min-h-[120px] flex-1 overflow-y-auto rounded-xl border border-line" style={{ maxHeight: 260 }}>
            {shown.map((o) => (
              <li key={o.key}><button onClick={() => setCur(o)} aria-pressed={cur?.key === o.key} className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-sm ${cur?.key === o.key ? "bg-accent-soft" : "hover:bg-card"}`}><CalendarDays size={15} className="shrink-0 text-accent" /><span className="min-w-0 flex-1 truncate">{o.title}</span><span className="shrink-0 text-xs text-faint">{o.from === o.to ? short(o.from) : `${formatDay(o.from, { day: "numeric", month: "short" })} – ${short(o.to)}`}</span></button></li>
            ))}
            {!shown.length && <li className="px-4 py-8 text-center text-sm text-faint">{list.length ? "No event with that name in the last three years." : "No past events on your calendar yet."}</li>}
          </ul>
          {cur && <div className="grid grid-cols-2 gap-3">
            <Field label="From"><TextInput type="date" value={cur.from} onChange={(e) => setCur({ ...cur, from: e.target.value })} /></Field>
            <Field label="To"><TextInput type="date" value={cur.to} onChange={(e) => setCur({ ...cur, to: e.target.value })} /></Field>
          </div>}
          <div className="flex items-center gap-2 text-[13px]"><FolderOpen size={15} className="shrink-0 text-muted" /><span className="min-w-0 flex-1 truncate text-muted" title={folder}>{folder ? <>Look in <b className="text-text">{fileName(folder)}</b> and the folders inside it</> : "Choose the folder your photos are in"}</span><Button size="sm" onClick={async () => { const p = await pickFolder(); if (p) { setFolder(p); update((d) => ({ ...d, folder: p })); } }}>Change</Button></div>
          <Button variant="primary" disabled={!ok} onClick={() => ok && pick({ title: cur.title, days: [cur.from, cur.to], folder })}>Find its photos and videos</Button>
        </div>
      </div>
    </div>
  );
}
