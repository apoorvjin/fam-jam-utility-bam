import { Pause, Play, SkipBack, Trash2, Volume2 } from "lucide-react";
import { useEffect, useMemo, useReducer, useRef, useState, type PointerEvent as P } from "react";
import { clamp, clock, FPS, mediaOf, shapeOf, type Clip, type Item, type Video } from "../../lib/video/model";
import { timesOf } from "../../lib/video/plan";
import type { Player } from "../../lib/video/player";
import { drawItem } from "../../lib/video/titles";

/** Re-draw the component whenever the player moves. */
export function usePlayer(player: Player) {
  const [, again] = useReducer((n: number) => n + 1, 0);
  useEffect(() => player.on(again), [player]);
}

type Props = {
  v: Video; player: Player;
  clip: Clip | null; item: Item | null;
  onItem: (id: string, c: Partial<Item>) => void; onClip: (id: string, c: Partial<Clip>) => void; onDone: () => void;
  select: (s: { kind: "clip" | "item"; id: string } | null) => void;
  removeItem: (id: string) => void;
  guides: boolean;
};

/** The video as it will look. Drag titles to move them; drag the picture to choose what stays in view. */
export function Stage({ v, player, clip, item, onItem, onClip, onDone, select, removeItem, guides }: Props) {
  usePlayer(player);
  const wrap = useRef<HTMLDivElement>(null); const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 270, h: 480 });
  const { w: fw, h: fh } = shapeOf(v.shape);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { const k = Math.min(el.clientWidth / fw, el.clientHeight / fh); setSize({ w: Math.round(fw * k), h: Math.round(fh * k) }); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fw, fh]);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => { player.attach(canvas.current); return () => player.attach(null); }, [player]);
  useEffect(() => { player.redraw(); }, [player, size, dpr]);

  const t = player.n / FPS;
  const here = player.scene.placed.find((p) => player.n < p.end);
  const onShow = useMemo(() => v.items.filter((i) => { const [a, b] = timesOf(i, player.scene); return t >= a - 0.001 && t < b; }), [v.items, player.scene, t]);

  const drag = useRef<{ kind: "item" | "view"; id: string; px: number; py: number; x: number; y: number; moved: boolean } | null>(null);
  const down = (e: P, kind: "item" | "view", id: string, x: number, y: number) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { kind, id, px: e.clientX, py: e.clientY, x, y, moved: false };
  };
  const move = (e: P) => {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.px) / size.w; const dy = (e.clientY - d.py) / size.h;
    if (!d.moved && Math.abs(dx) + Math.abs(dy) < 0.01) return;
    d.moved = true;
    if (player.playing) player.pause();
    if (d.kind === "item") {
      const snap = (n: number) => (Math.abs(n - 0.5) < 0.015 ? 0.5 : n);
      onItem(d.id, { x: snap(clamp(d.x + dx)), y: snap(clamp(d.y + dy)) });
    } else {
      const c = v.clips.find((x) => x.id === d.id); const m = c && mediaOf(v, c);
      if (!c || !m) return;
      // Moving the picture right shows more of its left side.
      const a = m.width / m.height; const r = fw / fh;
      onClip(d.id, { x: clamp(d.x - (dx * Math.min(1, r / a)) / c.zoom), y: clamp(d.y - (dy * Math.min(1, a / r)) / c.zoom) });
    }
  };
  const up = () => {
    const d = drag.current; drag.current = null;
    if (!d) return;
    if (d.moved) onDone();
    else if (d.kind === "view") select({ kind: "clip", id: d.id });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div ref={wrap} className="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        <div ref={frame} className="relative shrink-0 overflow-hidden rounded-lg bg-black shadow-[0_18px_50px_-12px_rgba(0,0,0,0.6)]" style={{ width: size.w, height: size.h }} data-testid="stage"
          onPointerDown={(e) => here && down(e, "view", here.clip.id, here.clip.x, here.clip.y)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <canvas ref={canvas} width={Math.round(size.w * dpr)} height={Math.round(size.h * dpr)} className="h-full w-full cursor-move touch-none" aria-label="Video preview" />
          {guides && v.shape === "9:16" && (
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute inset-x-0 top-0 h-[9%] border-b border-dashed border-white/60 bg-black/30" />
              <div className="absolute inset-x-0 bottom-0 h-[19%] border-t border-dashed border-white/60 bg-black/30 p-2 text-[11px] text-white/90">Instagram's buttons and caption cover the shaded parts</div>
              <div className="absolute bottom-[19%] right-0 h-[32%] w-[14%] border-l border-t border-dashed border-white/60 bg-black/30" />
            </div>
          )}
          {!player.playing && onShow.map((i) => {
            const { box } = drawItem(i, fw, fh);
            return (
              <button key={i.id} aria-label={i.kind === "text" ? `Title “${i.text}”, drag to move` : "Sticker, drag to move"}
                onPointerDown={(e) => { select({ kind: "item", id: i.id }); down(e, "item", i.id, i.x, i.y); }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
                onKeyDown={(e) => {
                  const s = e.shiftKey ? 0.05 : 0.01;
                  const by: Record<string, Partial<Item>> = { ArrowLeft: { x: clamp(i.x - s) }, ArrowRight: { x: clamp(i.x + s) }, ArrowUp: { y: clamp(i.y - s) }, ArrowDown: { y: clamp(i.y + s) } };
                  if (by[e.key]) { e.preventDefault(); e.stopPropagation(); onItem(i.id, by[e.key]); onDone(); }
                }}
                className={`absolute cursor-grab touch-none rounded-md border-2 border-dashed active:cursor-grabbing ${item?.id === i.id ? "border-[#4dabf7]" : "border-transparent hover:border-[#4dabf7]/60"}`}
                style={{ left: `${(i.x - box.w / 2) * 100}%`, top: `${(i.y - box.h / 2) * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }} />
            );
          })}
          {player.waiting > 0 && <div className="absolute right-2 top-2 rounded-full bg-black/60 px-2.5 py-1 text-[11px] text-white">Getting pictures… {player.waiting}</div>}
          {clip && !player.playing && here?.clip.id === clip.id && !item && <div className="pointer-events-none absolute inset-x-0 top-2 text-center"><span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] text-white">Drag the picture to choose what stays in view</span></div>}
        </div>
      </div>
      <div className="flex items-center justify-center gap-3 text-sm">
        <button aria-label="Back to the start" title="Back to the start" onClick={() => player.seek(0)} className="rounded-lg p-2 text-muted hover:bg-card hover:text-text"><SkipBack size={17} /></button>
        <button aria-label={player.playing ? "Pause" : "Play"} title={`${player.playing ? "Pause" : "Play"} (space)`} disabled={!player.scene.frames} onClick={() => (player.playing ? player.pause() : player.play())} className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white hover:bg-accent-strong disabled:opacity-40">{player.playing ? <Pause size={19} /> : <Play size={19} className="ml-0.5" />}</button>
        <span className="w-28 tabular-nums text-muted" data-testid="time">{clock(t, true)} / {clock(player.seconds, true)}</span>
        {item && <button className="flex items-center gap-1.5 text-xs text-danger hover:underline" onClick={() => removeItem(item.id)}><Trash2 size={14} /> Remove {item.kind === "text" ? "title" : "sticker"}</button>}
        {!item && v.music.kind !== "file" && <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted"><input type="checkbox" defaultChecked={player.clicks} onChange={(e) => { player.clicks = e.target.checked; }} className="accent-[var(--accent)]" /><Volume2 size={14} /> Click on the beat</label>}
      </div>
    </div>
  );
}
