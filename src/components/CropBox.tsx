import { useEffect, useRef, useState } from "react";

export type CropRect = { x: number; y: number; w: number; h: number };

/** Biggest centred rectangle with the given aspect (width/height in pixels) inside a W×H image. */
export function centeredCrop(imgW: number, imgH: number, aspect: number | null): CropRect {
  if (!aspect || !imgW || !imgH) return { x: 0, y: 0, w: 1, h: 1 };
  const imgAspect = imgW / imgH;
  if (imgAspect > aspect) {
    const w = aspect / imgAspect;
    return { x: (1 - w) / 2, y: 0, w, h: 1 };
  }
  const h = imgAspect / aspect;
  return { x: 0, y: (1 - h) / 2, w: 1, h };
}

type Drag = { mode: "move" | "nw" | "ne" | "sw" | "se"; startX: number; startY: number; start: CropRect };

/**
 * Drag-to-crop on top of a photo. `aspect` locks the shape (null = free).
 * Values are fractions of the photo so they work at any resolution.
 */
export function CropBox({
  src,
  aspect,
  value,
  onChange,
  maxHeight = 440,
  guides,
}: {
  src: string;
  aspect: number | null;
  value: CropRect | null;
  onChange: (r: CropRect) => void;
  maxHeight?: number;
  guides?: "thirds" | "passport";
}) {
  const box = useRef<HTMLDivElement>(null);
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const drag = useRef<Drag | null>(null);
  const rect = value ?? (nat ? centeredCrop(nat.w, nat.h, aspect) : { x: 0, y: 0, w: 1, h: 1 });

  // Reset to a centred crop whenever the photo or shape changes.
  useEffect(() => {
    if (nat) onChange(centeredCrop(nat.w, nat.h, aspect));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nat?.w, nat?.h, aspect, src]);

  const onPointerDown = (mode: Drag["mode"]) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { mode, startX: e.clientX, startY: e.clientY, start: rect };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !box.current || !nat) return;
    const b = box.current.getBoundingClientRect();
    const dx = (e.clientX - d.startX) / b.width;
    const dy = (e.clientY - d.startY) / b.height;
    const s = d.start;
    const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
    if (d.mode === "move") {
      onChange({ ...s, x: clamp(s.x + dx, 0, 1 - s.w), y: clamp(s.y + dy, 0, 1 - s.h) });
      return;
    }
    // Resize from a corner; the opposite corner stays put.
    const left = d.mode === "nw" || d.mode === "sw";
    const top = d.mode === "nw" || d.mode === "ne";
    const ax = left ? s.x + s.w : s.x; // anchor
    const ay = top ? s.y + s.h : s.y;
    let w = left ? s.w - dx : s.w + dx;
    let h = top ? s.h - dy : s.h + dy;
    const maxW = left ? ax : 1 - ax;
    const maxH = top ? ay : 1 - ay;
    const ratio = aspect ? (aspect * nat.h) / nat.w : null; // w/h in fraction space
    w = clamp(w, 0.04, maxW);
    h = clamp(h, 0.04, maxH);
    if (ratio) {
      // Follow the larger movement, keep the shape, stay inside.
      if (w / h > ratio) h = w / ratio;
      else w = h * ratio;
      if (w > maxW) { w = maxW; h = w / ratio; }
      if (h > maxH) { h = maxH; w = h * ratio; }
    }
    onChange({ x: left ? ax - w : ax, y: top ? ay - h : ay, w, h });
  };

  const onPointerUp = () => (drag.current = null);
  const pct = (v: number) => `${v * 100}%`;

  return (
    <div className="flex justify-center">
      <div
        ref={box}
        className="relative inline-block select-none touch-none"
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <img
          src={src}
          alt="Photo to crop"
          draggable={false}
          onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          style={{ maxHeight, maxWidth: "100%" }}
          className="block rounded-lg"
        />
        {nat && (
          <>
            {/* dim outside the crop */}
            <div className="pointer-events-none absolute inset-0 rounded-lg" style={{ background: "rgba(0,0,0,.55)", clipPath: `polygon(0 0,100% 0,100% 100%,0 100%,0 0, ${pct(rect.x)} ${pct(rect.y)}, ${pct(rect.x)} ${pct(rect.y + rect.h)}, ${pct(rect.x + rect.w)} ${pct(rect.y + rect.h)}, ${pct(rect.x + rect.w)} ${pct(rect.y)}, ${pct(rect.x)} ${pct(rect.y)})` }} />
            <div
              role="slider"
              aria-label="Crop area — drag to move"
              tabIndex={0}
              onPointerDown={onPointerDown("move")}
              className="absolute cursor-move border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,.4)]"
              style={{ left: pct(rect.x), top: pct(rect.y), width: pct(rect.w), height: pct(rect.h) }}
            >
              {guides === "passport" ? (
                <>
                  {/* face guide: head should fill roughly 70–80% of the height */}
                  <div className="pointer-events-none absolute left-1/2 top-[10%] h-[62%] w-[52%] -translate-x-1/2 rounded-[50%] border-2 border-dashed border-white/70" />
                </>
              ) : (
                <>
                  <div className="pointer-events-none absolute inset-y-0 left-1/3 border-l border-white/40" />
                  <div className="pointer-events-none absolute inset-y-0 left-2/3 border-l border-white/40" />
                  <div className="pointer-events-none absolute inset-x-0 top-1/3 border-t border-white/40" />
                  <div className="pointer-events-none absolute inset-x-0 top-2/3 border-t border-white/40" />
                </>
              )}
              {(["nw", "ne", "sw", "se"] as const).map((c) => (
                <div
                  key={c}
                  onPointerDown={onPointerDown(c)}
                  className="absolute h-4 w-4 rounded-sm border-2 border-white bg-accent"
                  style={{
                    left: c.endsWith("w") ? -8 : undefined,
                    right: c.endsWith("e") ? -8 : undefined,
                    top: c.startsWith("n") ? -8 : undefined,
                    bottom: c.startsWith("s") ? -8 : undefined,
                    cursor: c === "nw" || c === "se" ? "nwse-resize" : "nesw-resize",
                  }}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
