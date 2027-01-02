// Drawing titles and stickers, with the lettering and drawings made for Invites.
import { call, writeFileBytes } from "../api";
import { contrast, roundRect, type Ctx } from "../invites/art";
import { cssFont } from "../invites/fonts";
import { drawSticker } from "../invites/render";
import type { Item } from "./model";
import type { Box } from "./plan";

const LINE = 1.18;
let pen: Ctx | null = null;
const measurer = () => (pen ??= document.createElement("canvas").getContext("2d")!);

/** Words broken into lines that fit the frame. Line breaks typed by hand are kept. */
export function linesOf(text: string, wide: number, width: (s: string) => number): string[] {
  return text.split("\n").flatMap((para) => {
    const out: string[] = []; let line = "";
    for (const w of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${w}` : w;
      if (line && width(next) > wide) { out.push(line); line = w; } else line = next;
    }
    return [...out, line];
  });
}

type Made = { canvas: HTMLCanvasElement; box: Box };
const made = new Map<string, Made>();
const lookOf = (i: Item) => JSON.stringify([i.kind, i.text, i.font, i.color, i.look, i.size, i.turn]);

/** Draw them again: the lettering has arrived. */
export const forgetItems = () => made.clear();

/** A title or sticker as a picture for a frame `W`×`H`, and its size as parts of that frame. */
export function drawItem(i: Item, W: number, H: number): Made {
  const key = `${lookOf(i)} ${W} ${H}`;
  const again = made.get(key);
  if (again) return again;
  const px = i.size * W; const rad = (i.turn * Math.PI) / 180;
  const m = measurer(); m.font = cssFont(i.font, "head", px);
  const lines = i.kind === "text" ? linesOf(i.text, W * 0.9, (s) => m.measureText(s).width) : [];
  // Room for the letters' own swashes, shadow or box.
  const pad = px * (i.kind === "sticker" ? 0.12 : 0.45);
  const w = (i.kind === "sticker" ? px : Math.max(1, ...lines.map((l) => m.measureText(l).width))) + pad * 2;
  const h = (i.kind === "sticker" ? px : lines.length * px * LINE) + pad * 2;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(2, Math.ceil(Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad))));
  canvas.height = Math.max(2, Math.ceil(Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad))));
  const c = canvas.getContext("2d")!;
  c.translate(canvas.width / 2, canvas.height / 2); c.rotate(rad);
  if (i.kind === "sticker") drawSticker(c, i.text, px);
  else {
    c.font = cssFont(i.font, "head", px); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    const dark = contrast(i.color, "#000000") > 7; const back = dark ? "#15151c" : "#ffffff";
    const y = (n: number) => (n - (lines.length - 1) / 2) * px * LINE;
    if (i.look === "box") lines.forEach((l, n) => {
      const lw = c.measureText(l).width;
      if (l) { c.fillStyle = back; roundRect(c, -lw / 2 - px * 0.3, y(n) - px * 0.62, lw + px * 0.6, px * 1.24, px * 0.24); c.fill(); }
    });
    lines.forEach((l, n) => {
      if (i.look === "outline") { c.strokeStyle = back; c.lineWidth = px * 0.16; c.strokeText(l, 0, y(n)); }
      c.save();
      if (i.look === "shadow") { c.shadowColor = dark ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.7)"; c.shadowBlur = px * 0.22; c.shadowOffsetY = px * 0.05; }
      c.fillStyle = i.color; c.fillText(l, 0, y(n));
      if (i.look === "shadow") c.fillText(l, 0, y(n));
      c.restore();
    });
  }
  const r = { canvas, box: { w: canvas.width / W, h: canvas.height / H } };
  if (made.size > 80) made.clear();
  made.set(key, r);
  return r;
}

/** Save the titles at full size for the engine. */
export async function saveItems(items: Item[], W: number, H: number): Promise<string[]> {
  const out: string[] = [];
  for (const i of items) {
    const { canvas } = drawItem(i, W, H);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (!blob) throw new Error("A title could not be drawn.");
    const path = await call<string>("video_title_path", { name: `${lookOf(i)} ${W}x${H}` });
    out.push(await writeFileBytes(path, new Uint8Array(await blob.arrayBuffer())));
  }
  return out;
}
