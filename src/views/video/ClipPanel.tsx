import { ArrowLeft, ArrowRight, Copy, Minus, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button, Field, IconButton, Notice, Segmented, Select, Slider, Toggle } from "../../components/ui";
import { fileName } from "../../lib/format";
import { clipFor, spare, type Pick } from "../../lib/video/arrange";
import { CHANGES, clamp, clock, FPS, mediaOf, MOVES, newId, type Change as In, type Clip, type Move, type Video } from "../../lib/video/model";
import { place } from "../../lib/video/plan";
import type { Change } from "./MediaPanel";
import { Shot } from "./Shot";

export function ClipPanel({ v, clip, change, select }: { v: Video; clip: Clip | null; change: Change; select: (id: string | null) => void }) {
  const [many, setMany] = useState(9);
  useEffect(() => setMany(9), [clip?.id]);
  const others = useMemo(() => (clip ? spare(v, clip) : []), [v, clip]);
  if (!clip) return <p className="py-10 text-center text-sm text-muted">Click a clip below the picture to change it.</p>;
  const i = v.clips.findIndex((c) => c.id === clip.id); const m = mediaOf(v, clip); const p = place(v)[i];
  const sec = (p.end - p.first) / FPS; const need = sec * clip.speed; const room = m?.kind === "video" ? Math.max(0, m.duration - need) : 0;
  const set = (c: Partial<Clip>, group = "") => change((x) => ({ ...x, touched: true, clips: x.clips.map((y) => (y.id === clip.id ? { ...y, ...c } : y)) }), group && `${group}-${clip.id}`);
  const swap = (q: Pick) => { const n = clipFor(v, q, clip.beats, sec, i, clip.change); change((x) => ({ ...x, touched: true, clips: x.clips.map((y) => (y.id === clip.id ? { ...n, id: clip.id } : y)) })); };
  const go = (d: number) => change((x) => { const l = [...x.clips]; const [c] = l.splice(i, 1); l.splice(i + d, 0, c); return { ...x, touched: true, clips: l }; });
  const remove = () => { change((x) => ({ ...x, touched: true, clips: x.clips.filter((c) => c.id !== clip.id) })); select(v.clips[i + 1]?.id ?? v.clips[i - 1]?.id ?? null); };
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1"><div className="text-sm font-medium">Clip {i + 1} of {v.clips.length}</div><div className="truncate text-xs text-faint">{m ? fileName(m.path) : "Missing file"}</div></div>
        <IconButton label="Move earlier" disabled={i === 0} onClick={() => go(-1)}><ArrowLeft size={15} /></IconButton>
        <IconButton label="Move later" disabled={i === v.clips.length - 1} onClick={() => go(1)}><ArrowRight size={15} /></IconButton>
        <IconButton label="Make a copy" onClick={() => change((x) => { const l = [...x.clips]; l.splice(i + 1, 0, { ...clip, id: newId() }); return { ...x, touched: true, clips: l }; })}><Copy size={15} /></IconButton>
        <IconButton label="Remove this clip" onClick={remove}><Trash2 size={15} /></IconButton>
      </div>
      {(!m || m.broken) && <Notice kind="warn">This file can't be found any more. Swap it for another one below, or remove the clip.</Notice>}
      <Field label="Length">
        <div className="flex items-center gap-2">
          <IconButton label="One beat shorter" disabled={clip.beats <= 1} onClick={() => set({ beats: clip.beats - 1 })}><Minus size={15} /></IconButton>
          <span className="w-36 text-center text-sm tabular-nums">{clip.beats} beat{clip.beats === 1 ? "" : "s"}, {sec.toFixed(1)}s</span>
          <IconButton label="One beat longer" disabled={clip.beats >= 64} onClick={() => set({ beats: clip.beats + 1 })}><Plus size={15} /></IconButton>
        </div>
      </Field>
      {m?.kind === "video" && <>
        <Field label={`Starts at ${clock(clip.from, true)} of ${clock(m.duration, true)}`} hint={room < 0.05 && need > m.duration + 0.1 ? "This video is shorter than the clip, so its last picture stays on. Make the clip shorter or slower." : undefined}>
          <Slider min={0} max={Math.max(0.01, room)} step={0.05} value={Math.min(clip.from, room)} onChange={(from) => set({ from }, "from")} />
          <div className="mt-1.5 flex gap-1">{[0, 0.25, 0.5, 0.75, 1].map((u) => <Shot key={u} media={m} at={clip.from + need * u * 0.98} className="h-12 flex-1 rounded" />)}</div>
        </Field>
        <Field label="Speed">
          <Segmented size="sm" value={clip.speed} onChange={(speed) => set({ speed, from: clamp(clip.from, 0, Math.max(0, m.duration - sec * speed)) })} options={[0.25, 0.5, 1, 1.5, 2].map((n) => ({ value: n, label: n === 1 ? "Normal" : `${n}×` }))} />
        </Field>
        {m.hasAudio && <Field label={clip.sound ? `Its own sound, ${Math.round(clip.sound * 100)}%` : "Its own sound: off"} hint={clip.sound && v.music.kind === "file" ? "The song gets quieter while this clip is heard." : undefined}><Slider min={0} max={1} step={0.05} value={clip.sound} onChange={(sound) => set({ sound }, "sound")} /></Field>}
      </>}
      <Field label="Framing">
        <Segmented size="sm" value={clip.whole ? "whole" : "fill"} onChange={(x) => set({ whole: x === "whole" })} options={[{ value: "fill", label: "Fill the frame" }, { value: "whole", label: "Show all of it" }]} />
      </Field>
      <Field label={`Zoom, ${Math.round(clip.zoom * 100)}%`}><Slider min={1} max={3} step={0.02} value={clip.zoom} onChange={(zoom) => set({ zoom }, "zoom")} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Movement"><Select<Move> value={clip.move} onChange={(move) => set({ move })} options={MOVES} /></Field>
        <Field label="Comes in with"><Select<In> value={clip.change} onChange={(c) => set({ change: c })} options={CHANGES} /></Field>
      </div>
      <button className="text-xs text-accent hover:underline" onClick={() => change((x) => ({ ...x, touched: true, clips: x.clips.map((c, n) => ({ ...c, change: n ? clip.change : "cut" })) }))}>Use “{CHANGES.find((c) => c.value === clip.change)?.label}” between all clips</button>
      <div>
        <div className="mb-2 text-[13px] font-medium text-muted">Swap it for</div>
        {others.length === 0 && <p className="text-xs text-faint">Every photo and moment is already in the video.</p>}
        <div className="grid grid-cols-3 gap-2" data-testid="swaps">
          {others.slice(0, many).map((q) => (
            <button key={`${q.media.id}${q.moment.start}`} aria-label={`Swap for ${fileName(q.media.path)}`} title={fileName(q.media.path)} onClick={() => swap(q)} className="relative aspect-square overflow-hidden rounded-lg border border-line hover:border-accent">
              <Shot media={q.media} at={q.moment.peak} x={q.moment.x} y={q.moment.y} className="h-full w-full" />
              {(q.moment.faces > 0 || q.media.kind === "video") && <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[10px] text-white">{q.moment.faces > 0 ? `${q.moment.faces} ${q.moment.faces === 1 ? "face" : "faces"}` : q.moment.sound > 0.35 ? "Loud" : q.moment.motion > 0.5 ? "Lively" : clock(q.moment.start)}</span>}
            </button>
          ))}
        </div>
        {others.length > many && <Button size="sm" variant="ghost" className="mt-2 w-full" onClick={() => setMany(many + 18)}>Show more</Button>}
      </div>
      <Toggle checked={v.pulse} onChange={(pulse) => change((x) => ({ ...x, pulse }))} label="Pulse on the beat" hint="A tiny zoom on every beat, for the whole video." />
    </div>
  );
}
