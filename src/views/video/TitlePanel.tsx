import { Plus, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button, Field, Select, Slider } from "../../components/ui";
import { STICKERS } from "../../lib/invites/art";
import { FONTS } from "../../lib/invites/fonts";
import { drawSticker } from "../../lib/invites/render";
import { lengthBeats } from "../../lib/video/plan";
import { clock, newItem, title, type Entry, type Item, type Look, type Video } from "../../lib/video/model";
import type { Grid } from "../../lib/video/beats";
import type { Change } from "./MediaPanel";

const COLORS = ["#ffffff", "#15151c", "#ffd84d", "#ff7a59", "#ff5d8f", "#3ecf8e", "#4dabf7", "#b197fc"];
const EMOJI = ["❤️", "😂", "🥳", "🎉", "✨", "🔥", "🌊", "☀️", "✈️", "📍", "👶", "🐶"];

function Art({ id, size }: { id: string; size: number }) {
  const el = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = el.current?.getContext("2d"); if (!c) return; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, size * 2, size * 2); c.translate(size, size); drawSticker(c, id, size * 1.7); }, [id, size]);
  return <canvas ref={el} width={size * 2} height={size * 2} style={{ width: size, height: size }} />;
}

export function TitlePanel({ v, g, item, now, change, select }: { v: Video; g: Grid; item: Item | null; /** The beat on show. */ now: () => number; change: Change; select: (id: string | null) => void }) {
  const total = lengthBeats(v);
  const add = (i: Partial<Item>) => { const n = newItem(i); change((x) => ({ ...x, items: [...x.items, n] })); select(n.id); };
  const set = (c: Partial<Item>, group = "") => item && change((x) => ({ ...x, items: x.items.map((y) => (y.id === item.id ? { ...y, ...c } : y)) }), group && `${group}-${item.id}`);
  const at = (b: number) => g.times[Math.min(b, g.times.length - 1)];
  // Long enough to read: at least two seconds.
  const until = (b: number) => { const n = g.times.findIndex((t) => t >= at(b) + 2); return n >= total ? null : n; };
  const beats = Array.from({ length: total + 1 }, (_, b) => b);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-2">
        {([
          ["Title", () => add({ text: title(v) === "Untitled video" ? "Our day out" : title(v), font: "script", size: 0.15, y: 0.42, start: 0, end: until(0), entry: "rise" })],
          ["Caption", () => { const b = now(); add({ text: "Say something", font: "clean", size: 0.065, look: "box", y: 0.72, start: b, end: until(b), entry: "pop" }); }],
          ["Ending", () => { const b = Math.max(0, g.times.findIndex((t) => t >= at(total) - 2.2)); add({ text: "The end", font: "classic", size: 0.13, start: b, end: null, entry: "fade" }); }],
        ] as const).map(([l, fn]) => <button key={l} disabled={!total} onClick={fn} className="flex items-center justify-center gap-1.5 rounded-xl border border-line bg-card py-3 text-[13px] font-medium hover:border-line-strong disabled:opacity-50"><Plus size={14} className="text-accent" />{l}</button>)}
      </div>
      {item && (
        <div className="space-y-4 rounded-xl border border-line bg-card p-4" data-testid="item-editor">
          {item.kind === "text" && <>
            <textarea id="title-text" aria-label="Words" rows={2} value={item.text} onChange={(e) => set({ text: e.target.value }, "text")} className="w-full resize-none rounded-xl border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-accent" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Lettering"><Select value={item.font} onChange={(font) => set({ font })} options={(Object.keys(FONTS) as Item["font"][]).map((f) => ({ value: f, label: FONTS[f].label }))} /></Field>
              <Field label="Style"><Select<Look> value={item.look} onChange={(look) => set({ look })} options={[{ value: "shadow", label: "Soft shadow" }, { value: "box", label: "On a label" }, { value: "outline", label: "Outlined" }, { value: "plain", label: "Plain" }]} /></Field>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {COLORS.map((c) => <button key={c} aria-label={`Colour ${c}`} aria-pressed={item.color === c} onClick={() => set({ color: c })} className={`h-7 w-7 rounded-full border-2 ${item.color === c ? "border-accent" : "border-line-strong"}`} style={{ background: c }} />)}
              <input type="color" aria-label="Another colour" value={item.color} onChange={(e) => set({ color: e.target.value }, "color")} className="h-7 w-9 cursor-pointer rounded border border-line bg-bg" />
            </div>
          </>}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Size"><Slider min={0.03} max={item.kind === "text" ? 0.3 : 0.8} step={0.005} value={item.size} onChange={(size) => set({ size }, "size")} /></Field>
            <Field label="Turn"><Slider min={-45} max={45} value={item.turn} onChange={(turn) => set({ turn }, "turn")} /></Field>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Field label="From"><Select value={String(item.start)} onChange={(s) => set({ start: +s, end: item.end !== null && item.end <= +s ? until(+s) : item.end })} options={beats.slice(0, -1).map((b) => ({ value: String(b), label: clock(at(b), true) }))} /></Field>
            <Field label="Until"><Select value={item.end === null ? "end" : String(item.end)} onChange={(s) => set({ end: s === "end" ? null : +s })} options={[...beats.filter((b) => b > item.start && b < total).map((b) => ({ value: String(b), label: clock(at(b), true) })), { value: "end", label: "The end" }]} /></Field>
            <Field label="Comes in"><Select<Entry> value={item.entry} onChange={(entry) => set({ entry })} options={[{ value: "fade", label: "Fade" }, { value: "rise", label: "Rise" }, { value: "pop", label: "Pop" }, { value: "none", label: "At once" }]} /></Field>
          </div>
          <Button size="sm" variant="danger" icon={<Trash2 size={13} />} onClick={() => { change((x) => ({ ...x, items: x.items.filter((y) => y.id !== item.id) })); select(null); }}>Remove</Button>
        </div>
      )}
      <div>
        <div className="mb-2 text-[13px] font-medium text-muted">Stickers</div>
        <div className="grid grid-cols-6 gap-1.5">
          {[...STICKERS.map((s) => ({ id: s.id, label: s.label })), ...EMOJI.map((e) => ({ id: e, label: e }))].map((s) => (
            <button key={s.id} disabled={!total} aria-label={`Add ${s.label}`} title={s.label} onClick={() => { const b = now(); add({ kind: "sticker", text: s.id, size: 0.28, x: 0.5, y: 0.3, start: b, end: until(b), entry: "pop" }); }} className="flex aspect-square items-center justify-center rounded-lg border border-line bg-card hover:border-accent disabled:opacity-50"><Art id={s.id} size={34} /></button>
          ))}
        </div>
      </div>
    </div>
  );
}
