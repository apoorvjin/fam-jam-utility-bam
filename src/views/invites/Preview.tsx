import { Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent as P } from "react";
import type { Field, Fitted } from "../../lib/invites/layout";
import { ratioOf, type Invite, type Sticker } from "../../lib/invites/model";
import { CardCanvas } from "./CardCanvas";

const NAMES: Partial<Record<Field, string>> = { kicker: "the small line on top", headline: "the main line", message: "the message", date: "the date", start: "the time", venue: "the place", extra: "the note", rsvpName: "the reply line", from: "who it is from", to: "the greeting", photo: "the photo", qr: "the QR code" };

/** The live card. Click words to edit them; drag stickers to move them. */
export function Preview({ invite, countryCode, onField, onSticker, onStickerDone, selected, select, onFit }: {
  invite: Invite; countryCode: string; onField: (f: Field) => void;
  onSticker: (id: string, change: Partial<Sticker>) => void; onStickerDone: () => void;
  selected: string | null; select: (id: string | null) => void; onFit: (f: Fitted) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<Fitted | null>(null);
  const [size, setSize] = useState({ w: 420, h: 588 });
  const ratio = ratioOf(invite.shape);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = Math.max(220, Math.min(el.clientWidth, el.clientHeight / ratio, 620));
      setSize({ w, h: w * ratio });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ratio]);

  const drag = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const at = (e: P) => { const r = card.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  const down = (e: P<HTMLButtonElement>, s: Sticker) => {
    if (e.button !== 0) return;
    const p = at(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: s.id, dx: s.x - p.x, dy: s.y - p.y, moved: false };
    select(s.id);
  };
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  const move = (e: P) => {
    const d = drag.current;
    if (!d) return;
    d.moved = true;
    const p = at(e);
    onSticker(d.id, { x: clamp(p.x + d.dx), y: clamp(p.y + d.dy) });
  };
  const up = () => { if (drag.current?.moved) onStickerDone(); drag.current = null; };
  const H = 1000 * ratio;

  return (
    <div ref={wrap} className="flex h-full w-full items-center justify-center overflow-hidden" onPointerDown={(e) => e.target === e.currentTarget && select(null)}>
      <div ref={card} className="relative shrink-0 overflow-hidden rounded-lg shadow-[0_18px_50px_-12px_rgba(0,0,0,0.6)]" style={{ width: size.w, height: size.h }} data-testid="card-preview">
        <CardCanvas invite={invite} width={size.w} countryCode={countryCode} eager label="Card preview" onFit={(f) => { setFit(f); onFit(f); }} />
        {fit?.areas.filter((a) => NAMES[a.field]).map((a, n) => (
          <button key={`${a.field}${n}`} aria-label={`Edit ${NAMES[a.field]}`} title={`Edit ${NAMES[a.field]}`} onClick={() => { select(null); onField(a.field); }}
            className="absolute rounded-md border border-transparent transition-colors hover:border-[#4dabf7] hover:bg-[#4dabf7]/10 focus-visible:border-[#4dabf7]"
            style={{ left: `${a.box.x / 10 - 1}%`, top: `${(a.box.y / H) * 100 - 0.4}%`, width: `${a.box.w / 10 + 2}%`, height: `${(a.box.h / H) * 100 + 0.8}%` }} />
        ))}
        {invite.stickers.map((s) => (
          <button key={s.id} aria-label="Sticker, drag to move" onPointerDown={(e) => down(e, s)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 0.05 : 0.01;
              const by: Record<string, Partial<Sticker>> = { ArrowLeft: { x: clamp(s.x - step) }, ArrowRight: { x: clamp(s.x + step) }, ArrowUp: { y: clamp(s.y - step) }, ArrowDown: { y: clamp(s.y + step) } };
              if (by[e.key]) { e.preventDefault(); onSticker(s.id, by[e.key]); onStickerDone(); }
            }}
            onFocus={() => select(s.id)}
            className={`absolute cursor-grab touch-none rounded-lg border-2 border-dashed active:cursor-grabbing ${selected === s.id ? "border-[#4dabf7]" : "border-transparent hover:border-[#4dabf7]/60"}`}
            style={{ left: `${(s.x - s.size / 2) * 100}%`, top: `${s.y * 100}%`, width: `${s.size * 100}%`, aspectRatio: "1", transform: `translateY(-50%) rotate(${s.turn}deg)` }} />
        ))}
      </div>
    </div>
  );
}

export function StickerBar({ s, change, done, remove }: { s: Sticker; change: (c: Partial<Sticker>) => void; done: () => void; remove: () => void }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-line bg-panel px-4 py-2 text-xs text-muted">
      <label className="flex flex-1 items-center gap-2">Size<input type="range" min={0.05} max={0.6} step={0.005} value={s.size} onChange={(e) => change({ size: +e.target.value })} onPointerUp={done} onKeyUp={done} className="w-full accent-[var(--accent)]" /></label>
      <label className="flex flex-1 items-center gap-2">Turn<input type="range" min={-180} max={180} step={1} value={s.turn} onChange={(e) => change({ turn: +e.target.value })} onPointerUp={done} onKeyUp={done} className="w-full accent-[var(--accent)]" /></label>
      <button className="flex items-center gap-1.5 text-danger hover:underline" onClick={remove}><Trash2 size={14} /> Remove</button>
    </div>
  );
}
