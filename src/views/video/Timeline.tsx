import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { horizontalListSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import clsx from "clsx";
import { Sparkles, TriangleAlert, Type, Volume2 } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { clock, FPS, type Video } from "../../lib/video/model";
import { timesOf, type Placed } from "../../lib/video/plan";
import type { Player } from "../../lib/video/player";
import { Shot } from "./Shot";
import { usePlayer } from "./Stage";

type Props = {
  v: Video; player: Player; selected: { kind: "clip" | "item"; id: string } | null;
  select: (s: { kind: "clip" | "item"; id: string } | null) => void;
  reorder: (from: string, to: string) => void;
  setBeats: (id: string, beats: number) => void; done: () => void;
};

function Head({ player, scale }: { player: Player; scale: number }) {
  usePlayer(player);
  const el = useRef<HTMLDivElement>(null); const x = (player.n / FPS) * scale;
  useEffect(() => {
    // Keep the playhead on the screen while playing.
    const box = el.current?.closest("[data-scroll]") as HTMLElement | null;
    if (box && player.playing && (x < box.scrollLeft || x > box.scrollLeft + box.clientWidth - 40)) box.scrollLeft = x - 40;
  });
  return <div ref={el} className="pointer-events-none absolute bottom-0 top-0 z-20 w-0.5 bg-text" style={{ transform: `translateX(${x}px)` }}><div className="absolute -left-[5px] top-0 h-3 w-3 rounded-full bg-text" /></div>;
}

function Block({ p, scale, on, v, select, setBeats, done, player }: { p: Placed; scale: number; on: boolean } & Omit<Props, "selected" | "reorder">) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: p.clip.id });
  const grab = useRef<{ x: number; beats: number } | null>(null);
  const g = player.scene.g; const before = v.clips.slice(0, p.i).reduce((n, c) => n + c.beats, 0);
  const w = ((p.end - p.first) / FPS) * scale;
  const pull = (x: number) => {
    // Snap the end of the clip to the nearest beat.
    const want = g.times[before + grab.current!.beats] + (x - grab.current!.x) / scale;
    let n = 1;
    while (n < 64 && Math.abs(g.times[before + n + 1] - want) < Math.abs(g.times[before + n] - want)) n++;
    if (n !== p.clip.beats) setBeats(p.clip.id, n);
  };
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition, width: w, opacity: isDragging ? 0.6 : 1, zIndex: isDragging ? 10 : undefined }} className="relative h-16 shrink-0 pr-[2px]" data-testid="clip">
      <button {...attributes} {...listeners} aria-label={`Clip ${p.i + 1}, ${((p.end - p.first) / FPS).toFixed(1)} seconds`} aria-pressed={on}
        onClick={(e) => { if (e.detail) e.currentTarget.blur(); select({ kind: "clip", id: p.clip.id }); if (player.n < p.first || player.n >= p.end) player.seek(p.first + Math.min(p.end - p.first - 1, 12)); }}
        className={clsx("relative block h-full w-full cursor-grab touch-none overflow-hidden rounded-md border-2", on ? "border-accent" : "border-transparent hover:border-line-strong")}>
        <Shot media={p.media} at={p.clip.from + (p.media?.kind === "video" ? 0.3 : 0)} x={p.clip.x} y={p.clip.y} className="h-full w-full" />
        {p.clip.change !== "cut" && p.i > 0 && <span className="absolute left-0.5 top-0.5 rounded bg-black/60 p-0.5 text-white"><Sparkles size={10} /></span>}
        {p.clip.sound > 0 && p.media?.hasAudio && <span className="absolute bottom-0.5 left-0.5 rounded bg-black/60 p-0.5 text-white"><Volume2 size={10} /></span>}
        {(!p.media || p.media.broken) && <span className="absolute inset-0 flex items-center justify-center bg-danger/30 text-white"><TriangleAlert size={16} /></span>}
        {w > 44 && <span className="absolute bottom-0.5 right-1.5 rounded bg-black/55 px-1 text-[10px] tabular-nums text-white">{((p.end - p.first) / FPS).toFixed(1)}s</span>}
      </button>
      <span role="presentation" title="Drag to make longer or shorter" className="absolute bottom-0 right-0 top-0 z-10 w-2 cursor-ew-resize touch-none rounded hover:bg-accent/70"
        onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); grab.current = { x: e.clientX, beats: p.clip.beats }; select({ kind: "clip", id: p.clip.id }); }}
        onPointerMove={(e) => grab.current && pull(e.clientX)} onPointerUp={() => { grab.current = null; done(); }} onPointerCancel={() => { grab.current = null; }} />
    </div>
  );
}

/** Beats as ticks, with the song's loudness behind them. */
function Beats({ v, player, scale, width }: { v: Video; player: Player; scale: number; width: number }) {
  const el = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = el.current; const k = c?.getContext("2d");
    if (!c || !k) return;
    const css = getComputedStyle(document.documentElement); const col = (n: string) => css.getPropertyValue(n).trim();
    c.width = Math.min(8000, width); k.clearRect(0, 0, c.width, 30);
    const m = v.music; const total = player.seconds;
    if (m.kind === "file") {
      k.fillStyle = col("--line-strong"); const n = m.song.wave.length;
      for (let x = 0; x < total * scale; x += 3) { const a = m.song.wave[Math.floor(((m.start + x / scale) / m.song.duration) * n)] ?? 0; const h = Math.max(1, a * 28); k.fillRect(x, 30 - h, 2, h); }
    }
    const { times, strong } = player.scene.g; const gap = times[1] - times[0];
    times.forEach((t, i) => { if (t > total) return; const one = (i - strong) % 4 === 0; if (!one && gap * scale < 7) return; k.fillStyle = one ? col("--accent") : col("--faint"); k.fillRect(Math.round(t * scale), one ? 4 : 14, one ? 2 : 1, one ? 26 : 16); });
  });
  return <canvas ref={el} height={30} style={{ width, height: 30 }} className="block" />;
}

export function Timeline({ v, player, selected, select, reorder, setBeats, done }: Props) {
  usePlayerScene(player);
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(600);
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setRoom(el.clientWidth)); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const s = player.scene; const total = player.seconds || 1;
  const scale = Math.max((room - 4) / total, 24); const width = Math.ceil(total * scale);
  const seek = (e: React.PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); player.seek(((e.clientX - r.left) / scale) * FPS); };
  // Titles on at the same time sit on separate rows.
  const rows: number[] = [];
  const laid = v.items.map((i) => { const [a, b] = timesOf(i, s); const end = Math.max(b, a + 20 / scale); let r = rows.findIndex((e) => e <= a + 0.01); if (r < 0) r = rows.length < 4 ? rows.length : 3; rows[r] = end; return { i, a, b, r }; });
  const marks = Array.from({ length: Math.floor(total / 5) + 1 }, (_, i) => i * 5);
  return (
    <div ref={box} data-scroll className="overflow-x-auto overflow-y-hidden rounded-xl border border-line bg-panel" data-testid="timeline">
      <div className="relative" style={{ width }}>
        <Head player={player} scale={scale} />
        <div className="relative h-5 cursor-pointer select-none" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); seek(e); }} onPointerMove={(e) => e.buttons === 1 && seek(e)}>
          {marks.map((t) => <span key={t} className="absolute top-0.5 text-[10px] tabular-nums text-faint" style={{ left: t * scale + 4 }}>{clock(t)}</span>)}
        </div>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => { if (e.over && e.over.id !== e.active.id) reorder(String(e.active.id), String(e.over.id)); }}>
          <SortableContext items={v.clips.map((c) => c.id)} strategy={horizontalListSortingStrategy}>
            <div className="flex">{s.placed.map((p) => <Block key={p.clip.id} p={p} scale={scale} on={selected?.id === p.clip.id} v={v} select={select} setBeats={setBeats} done={done} player={player} />)}</div>
          </SortableContext>
        </DndContext>
        {v.items.length > 0 && (
          <div className="relative mt-1" style={{ height: rows.length * 18 }}>
            {laid.map(({ i, a, b, r }) => (
              <button key={i.id} title={i.kind === "text" ? i.text : "Sticker"} onClick={() => { select({ kind: "item", id: i.id }); if (player.n / FPS < a || player.n / FPS >= b) player.seek((a + Math.min(0.5, (b - a) / 2)) * FPS); }}
                className={clsx("absolute flex h-4 items-center gap-1 truncate rounded px-1.5 text-[10px] font-medium", selected?.id === i.id ? "bg-accent text-white" : "bg-tag-more/30 text-text hover:bg-tag-more/50")} style={{ left: a * scale, width: Math.max(18, (b - a) * scale - 2), top: r * 18, zIndex: selected?.id === i.id ? 5 : 1 }}><Type size={9} className="shrink-0" /><span className="truncate">{i.kind === "text" ? i.text : "Sticker"}</span></button>
            ))}
          </div>
        )}
        <div onPointerDown={seek} className="cursor-pointer"><Beats v={v} player={player} scale={scale} width={width} /></div>
      </div>
    </div>
  );
}

/** Re-draw when the video changes, but not for every picture played. */
function usePlayerScene(player: Player) {
  const [, set] = useState(player.scene);
  useEffect(() => player.on(() => set(player.scene)), [player]);
}
