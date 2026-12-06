import type { CSSProperties, ReactNode } from "react";
import { Thumb } from "../../components/Thumb";
import type { Position } from "../../components/ui";
import type { FileItem } from "../../lib/files";

export const PREVIEW_W = 300;

/** First page preview with an overlay placed like the backend will place it. */
export function PagePreview({ item, children }: { item: FileItem; children?: ReactNode }) {
  const [w, h] = item.pages ? [PREVIEW_W, PREVIEW_W * 1.414] : [PREVIEW_W, PREVIEW_W * 1.414];
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative overflow-hidden rounded-lg bg-white shadow-lg" style={{ width: w, height: h }}>
        <Thumb item={item} size={PREVIEW_W} className="!h-full !w-full border-0 bg-white" />
        <div className="pointer-events-none absolute inset-0">{children}</div>
      </div>
      <div className="text-xs text-faint">Preview of page 1 (approximate)</div>
    </div>
  );
}

export function anchorStyle(pos: Position, marginPx: number): CSSProperties {
  const s: CSSProperties = { position: "absolute" };
  const h = pos.endsWith("Left") ? "left" : pos.endsWith("Right") ? "right" : "center";
  const v = pos.startsWith("top") ? "top" : pos.startsWith("bottom") ? "bottom" : "middle";
  if (h === "left") s.left = marginPx;
  if (h === "right") s.right = marginPx;
  if (v === "top") s.top = marginPx;
  if (v === "bottom") s.bottom = marginPx;
  const tx = h === "center" ? "-50%" : "0";
  const ty = v === "middle" ? "-50%" : "0";
  if (h === "center") s.left = "50%";
  if (v === "middle") s.top = "50%";
  s.transform = `translate(${tx}, ${ty})`;
  return s;
}

/** Points (1/72 in) on an A4 page → preview pixels. */
export const ptToPx = (pt: number) => (pt * PREVIEW_W) / 595;
