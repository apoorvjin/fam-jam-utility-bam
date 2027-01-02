import clsx from "clsx";
import { CalendarDays, Check, EyeOff, FolderOpen, ImagePlus, Plus, Wand2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, Field, IconButton, Notice, Segmented } from "../../components/ui";
import { fileName } from "../../lib/format";
import { picks } from "../../lib/video/arrange";
import { clock, type Media, type Pace, type Video } from "../../lib/video/model";
import { Shot } from "./Shot";

export type Change = (fn: (v: Video) => Video, group?: string) => void;
export type Work = { f: number; message: string } | null;
const LENGTHS = [15, 30, 45, 60, 90];

export function Working({ work, stop }: { work: NonNullable<Work>; stop?: () => void }) {
  return (
    <div className="rounded-xl border border-line bg-card p-3.5" role="status">
      <div className="flex items-center justify-between gap-2 text-[13px]"><span>{work.message}</span>{stop && <button className="text-xs text-muted hover:text-text hover:underline" onClick={stop}>Cancel</button>}</div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${Math.max(3, work.f * 100)}%` }} /></div>
    </div>
  );
}

export function MediaPanel({ v, change, work, stop, add, again, note, use }: { v: Video; change: Change; work: Work; stop: () => void; add: { folder: () => void; files: () => void; event: () => void }; again: () => void; note: string; use: (m: Media) => void }) {
  const [all, setAll] = useState(false);
  const p = useMemo(() => picks(v.media), [v.media]);
  const used = new Set(v.clips.map((c) => c.media)); const photos = v.media.filter((m) => m.kind === "photo").length;
  const list = all ? v.media : v.media.slice(0, 60);
  const left = [p.repeats && `${p.repeats} near-${p.repeats === 1 ? "copy" : "copies"}`, p.weak && `${p.weak} blurry or dark`].filter(Boolean).join(" and ");
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-2">
        {([["Folder", FolderOpen, add.folder], ["Files", ImagePlus, add.files], ["Event", CalendarDays, add.event]] as const).map(([l, I, fn]) => (
          <button key={l} disabled={!!work} onClick={fn} className="flex flex-col items-center gap-1.5 rounded-xl border border-line bg-card py-3 text-[12.5px] font-medium hover:border-line-strong disabled:opacity-50"><I size={18} className="text-accent" /> Add {l.toLowerCase()}</button>
        ))}
      </div>
      {work && <Working work={work} stop={stop} />}
      {note && !work && <Notice>{note}</Notice>}
      {v.media.length > 0 && <>
        <Field label="Length">
          <Segmented size="sm" value={v.seconds} onChange={(seconds) => change((x) => ({ ...x, seconds }))} options={LENGTHS.map((n) => ({ value: n, label: `${n}s` }))} />
        </Field>
        <Field label="Pace">
          <Segmented<Pace> size="sm" value={v.pace} onChange={(pace) => change((x) => ({ ...x, pace }))} options={[{ value: "calm", label: "Calm" }, { value: "medium", label: "Medium" }, { value: "fast", label: "Fast" }]} />
        </Field>
        <Button variant="primary" className="w-full" disabled={!!work} icon={<Wand2 size={16} />} onClick={again}>{v.clips.length ? "Arrange again" : "Make it for me"}</Button>
        {v.touched && <p className="-mt-3 text-xs text-faint">This replaces your own changes to the clips. Undo brings them back.</p>}
        <div>
          <div className="mb-2 flex items-baseline justify-between"><span className="text-[13px] font-medium">{[photos && `${photos} photo${photos === 1 ? "" : "s"}`, v.media.length - photos && `${v.media.length - photos} video${v.media.length - photos === 1 ? "" : "s"}`].filter(Boolean).join(", ")}</span><span className="text-xs text-faint">{used.size} used</span></div>
          {left && <p className="mb-2 text-xs text-faint" data-testid="left-out">Left out of suggestions: {left}.</p>}
          <ul className="grid grid-cols-3 gap-2">
            {list.map((m) => (
              <li key={m.id} className={clsx("group relative aspect-square overflow-hidden rounded-lg border", used.has(m.id) ? "border-accent" : "border-line", (m.off || m.broken) && "opacity-45")} title={fileName(m.path)} data-testid="media">
                <Shot media={m} at={m.moments[0]?.peak ?? 0} x={m.moments[0]?.x} y={m.moments[0]?.y} className="h-full w-full" />
                {m.kind === "video" && <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[10px] text-white">{clock(m.duration)}</span>}
                {used.has(m.id) && <span className="absolute right-1 top-1 rounded-full bg-accent p-0.5 text-white"><Check size={11} /></span>}
                {m.broken ? <span className="absolute inset-0 flex items-center justify-center bg-black/50 p-1 text-center text-[11px] text-white">File not found</span> : (
                  <div className="absolute inset-x-1 bottom-1 flex justify-end gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                    <IconButton label={m.off ? "Suggest this again" : "Don't suggest this"} className="!h-7 !w-7 bg-panel/90" onClick={() => change((x) => ({ ...x, media: x.media.map((y) => (y.id === m.id ? { ...y, off: !y.off } : y)) }))}><EyeOff size={13} /></IconButton>
                    <IconButton label="Add to the end" className="!h-7 !w-7 bg-panel/90" onClick={() => use(m)}><Plus size={14} /></IconButton>
                  </div>
                )}
              </li>
            ))}
          </ul>
          {v.media.length > list.length && <Button size="sm" variant="ghost" className="mt-2 w-full" onClick={() => setAll(true)}>Show all {v.media.length}</Button>}
        </div>
      </>}
    </div>
  );
}
