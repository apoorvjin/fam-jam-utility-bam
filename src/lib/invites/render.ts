// Draws a card on a canvas. The preview, saved pictures and printed pages all come through here.
import { qrMatrix } from "../codes/qr";
import { alpha, darker, gold, legible, lighter, mix, rng, roundRect, sparkle, STICKERS, type Ctx } from "./art";
import { designById, type Design } from "./designs";
import { cssFont, FONTS } from "./fonts";
import { initialsOf, numberIn } from "./monogram";
import { paletteOf } from "./palette";
import { fitCard, type Box, type Fitted, type Line, type Look, type Measure, type Part } from "./layout";
import { isAsIs, isHindi, ratioOf, type FontId, type FrameShape, type Invite, type Photo } from "./model";
import { qrTarget } from "./share";

export const UNIT = 1000;

let probe: Ctx | null = null;
const probeCtx = () => (probe ??= document.createElement("canvas").getContext("2d")!);
const splitter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const letters = (s: string) => (splitter ? [...splitter.segment(s)].map((x) => x.segment) : [...s]);

/** Measured at one large size and scaled, so preview and print break lines in the same places. */
function measurer(font: Exclude<FontId, "design">): Measure {
  const cache = new Map<string, number>();
  const c = probeCtx();
  return (text, size, role, spacing) => {
    const key = `${role}|${text}`;
    let w = cache.get(key);
    if (w === undefined) { c.font = cssFont(font, role, 100); w = c.measureText(text).width; cache.set(key, w); }
    return (w * size) / 100 + (spacing ? spacing * Math.max(0, letters(text).length - 1) : 0);
  };
}
const measurers = new Map<string, Measure>();
const measureFor = (f: Exclude<FontId, "design">) => measurers.get(f) ?? measurers.set(f, measurer(f)).get(f)!;

const pictures = new Map<string, Promise<HTMLImageElement>>();
export function picture(data: string): Promise<HTMLImageElement> {
  let p = pictures.get(data);
  if (!p) {
    p = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("The photo could not be shown.")); i.src = data; });
    p.catch(() => pictures.delete(data));
    if (pictures.size > 24) pictures.delete(pictures.keys().next().value!);
    pictures.set(data, p);
  }
  return p;
}

/** Photos that sit among the words, in a frame. */
type Framed = Exclude<FrameShape, "design" | "full" | "top">;
export const frameOf = (p: Photo, d: Design): Framed => (p.frame === "design" || p.frame === "full" || p.frame === "top" ? (d.frame as Framed) : p.frame);
/** Height ÷ width of the photo area. */
const FRAME_RATIO: Record<Framed, number> = { circle: 1, arch: 1.24, rounded: 0.78, polaroid: 1.06 };

/** How much of the card a photo across the top takes. */
const TOP = 0.44;

export type CardOptions = { countryCode: string; part?: Part; /** Height ÷ width, when printing at a paper size other than the card's own shape. */ ratio?: number };

export function layoutFor(i: Invite, o: CardOptions): { design: Design; fit: Fitted; H: number; k: number; box: Box; font: Exclude<FontId, "design"> } {
  const design = designById(i.design);
  const H = UNIT * (o.ratio ?? ratioOf(i.shape));
  const k = H < 1250 ? Math.max(0.62, H / 1400) : 1;
  const wide = o.part === "inside" ? undefined : i.photo?.frame;
  const box = wide === "full" ? { x: 100, y: 110 * k, w: UNIT - 200, h: H - 220 * k } : wide === "top" ? { x: 110, y: H * TOP + 45 * k, w: UNIT - 220, h: H * (1 - TOP) - 115 * k } : design.safe(UNIT, H, k);
  const font = i.font === "design" ? design.font : i.font;
  // Capitals belong to the design's own lettering; script in capitals can't be read.
  let look: Look = font === design.font ? design.look : { ...design.look, headUpper: font === "caps", headSpacing: font === "caps" ? 3 : 0, headLine: font === "brush" ? 1.2 : font === "script" ? 1.06 : 1.14, headSize: font === "script" ? 126 : font === "caps" ? 82 : 98 };
  if (wide === "full" || wide === "top") look = { ...look, ends: undefined, align: wide === "top" ? "middle" : isAsIs(i) ? "bottom" : (i.photo!.at ?? "bottom") };
  const caption = o.part === "front" || !qrTarget(i, o.countryCode) ? "" : isHindi(i) ? (i.qr === "rsvp" ? "उत्तर के लिए स्कैन करें" : "नक्शे के लिए स्कैन करें") : i.qr === "rsvp" ? "Scan to reply" : "Scan for the map";
  const fit = fitCard(i, box, look, measureFor(font), { part: o.part, photoRatio: i.photo ? FRAME_RATIO[frameOf(i.photo, design)] : 1, qrCaption: caption });
  return { design, fit, H, k, box, font };
}

function framePath(c: Ctx, f: Framed, b: Box) {
  if (f === "circle") { c.beginPath(); c.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, Math.PI * 2); }
  else if (f === "arch") { const r = b.w / 2; c.beginPath(); c.moveTo(b.x, b.y + b.h); c.lineTo(b.x, b.y + r); c.arc(b.x + r, b.y + r, r, Math.PI, 0); c.lineTo(b.x + b.w, b.y + b.h); c.closePath(); }
  else roundRect(c, b.x, b.y, b.w, b.h, f === "rounded" ? 26 : 2);
}

function drawPhoto(c: Ctx, p: Photo, img: HTMLImageElement, f: Framed, b: Box, line: string) {
  c.save();
  let a = b;
  if (f === "polaroid") {
    c.translate(b.x + b.w / 2, b.y + b.h / 2); c.rotate(-0.028); c.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
    c.save(); c.shadowColor = "rgba(0,0,0,0.3)"; c.shadowBlur = 24 * (c.getTransform().a || 1); c.shadowOffsetY = 8 * (c.getTransform().a || 1); c.fillStyle = "#ffffff"; c.fillRect(b.x, b.y, b.w, b.h); c.restore();
    const m = b.w * 0.05; a = { x: b.x + m, y: b.y + m, w: b.w - m * 2, h: b.h - m * 3.4 };
  }
  c.save(); framePath(c, f, a); c.clip();
  const zoom = Math.max(a.w / p.w, a.h / p.h) * p.zoom; const w = p.w * zoom; const h = p.h * zoom;
  c.imageSmoothingQuality = "high";
  c.drawImage(img, a.x - (w - a.w) * p.panX, a.y - (h - a.h) * p.panY, w, h);
  c.restore();
  if (f !== "polaroid") { framePath(c, f, a); c.strokeStyle = "#ffffff"; c.lineWidth = 13; c.stroke(); framePath(c, f, { x: a.x - 9, y: a.y - 9, w: a.w + 18, h: a.h + 18 }); c.strokeStyle = line; c.lineWidth = 4; c.stroke(); }
  c.restore();
}

function cover(c: Ctx, p: Photo, img: HTMLImageElement, b: Box) {
  const zoom = Math.max(b.w / p.w, b.h / p.h) * p.zoom; const w = p.w * zoom; const h = p.h * zoom;
  c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip(); c.imageSmoothingQuality = "high";
  c.drawImage(img, b.x - (w - b.w) * p.panX, b.y - (h - b.h) * p.panY, w, h); c.restore();
}

/** The photo as the card itself. Shading is strongest where the words are. */
function drawFull(c: Ctx, p: Photo, img: HTMLImageElement, H: number) {
  const all = { x: 0, y: 0, w: UNIT, h: H };
  if (p.asIs) {
    // The whole picture is shown. If its shape differs from the card's, a soft copy of it fills the edges.
    const tiny = document.createElement("canvas"); tiny.width = 12; tiny.height = 12;
    tiny.getContext("2d")!.drawImage(img, 0, 0, 12, 12);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(tiny, 0, 0, UNIT, H);
    const fit = Math.min(UNIT / p.w, H / p.h); const near = Math.abs(p.h / p.w - H / UNIT) < 0.02;
    const s = (near ? Math.max(UNIT / p.w, H / p.h) : fit) * p.zoom; const w = p.w * s; const h = p.h * s;
    c.drawImage(img, (UNIT - w) * (w > UNIT ? p.panX : 0.5), (H - h) * (h > H ? p.panY : 0.5), w, h);
    return;
  }
  cover(c, p, img, all);
  const col = p.tone === "light" ? "#ffffff" : "#0b0b12"; const s = p.shade ?? 0.6; const at = p.at ?? "bottom";
  if (at === "middle") c.fillStyle = alpha(col, s);
  else {
    const g = c.createLinearGradient(0, at === "top" ? 0 : H, 0, at === "top" ? H : 0);
    g.addColorStop(0, alpha(col, Math.min(1, s * 1.25))); g.addColorStop(0.5, alpha(col, s)); g.addColorStop(1, alpha(col, s * 0.2)); c.fillStyle = g;
  }
  c.fillRect(0, 0, UNIT, H);
}

function drawLine(c: Ctx, l: Line, font: Exclude<FontId, "design">, measure: Measure, fill: string | CanvasGradient) {
  c.font = cssFont(font, l.role, l.size); c.fillStyle = fill; c.textBaseline = "alphabetic";
  if (!l.spacing) { c.textAlign = l.left ? "left" : "center"; c.fillText(l.text, l.x, l.y); return; }
  c.textAlign = "left";
  let x = l.left ? l.x : l.x - measure(l.text, l.size, l.role, l.spacing) / 2;
  for (const ch of letters(l.text)) { c.fillText(ch, x, l.y); x += c.measureText(ch).width + l.spacing; }
}

function drawQr(c: Ctx, b: Box & { caption: string }, text: string, ink: string, font: Exclude<FontId, "design">, left: boolean) {
  const m = qrMatrix(text, "L"); const q = 3; const n = m.size + q * 2; const s = b.w / n;
  roundRect(c, b.x, b.y, b.w, b.h, 8); c.fillStyle = "#ffffff"; c.fill(); c.fillStyle = "#111111";
  for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.dark(x, y)) c.fillRect(b.x + (x + q) * s, b.y + (y + q) * s, s * 1.03, s * 1.03);
  c.font = cssFont(font, "body", 22); c.textAlign = left ? "left" : "center"; c.fillStyle = ink; c.fillText(b.caption, left ? b.x : b.x + b.w / 2, b.y + b.h + 26);
}

/** Paint the card so it is `width` pixels wide. */
export async function drawCard(canvas: HTMLCanvasElement, i: Invite, width: number, o: CardOptions): Promise<Fitted> {
  const img = i.photo && o.part !== "inside" ? await picture(i.photo.data).catch(() => null) : null;
  const { design, fit, H, k, box, font } = layoutFor(i, o);
  const full = !!img && i.photo?.frame === "full"; const upper = !!img && i.photo?.frame === "top";
  let p = paletteOf(i, design);
  if (full) { const dark = i.photo!.tone !== "light"; p = { ...p, bg: dark ? "#16161d" : "#f7f5f1", ink: i.colours?.ink ?? (dark ? "#ffffff" : "#1f1f26"), soft: dark ? "#e4e2dd" : "#3c3a40", head: i.colours?.head }; }
  const s = width / UNIT;
  canvas.width = Math.round(width); canvas.height = Math.round(H * s);
  const c = canvas.getContext("2d")!;
  c.setTransform(s, 0, 0, s, 0, 0);
  c.save();
  if (full) drawFull(c, i.photo!, img!, H);
  else if (upper) { c.fillStyle = p.bg; c.fillRect(0, 0, UNIT, H); cover(c, i.photo!, img!, { x: 0, y: 0, w: UNIT, h: H * TOP }); c.fillStyle = p.accent; c.fillRect(0, H * TOP, UNIT, 9); }
  else design.paint(c, { W: UNIT, H, p, r: rng(1234), box, k, num: numberIn(i), initials: initialsOf(i) }); c.restore();
  if (img && i.photo && fit.photo) drawPhoto(c, i.photo, img, frameOf(i.photo, design), fit.photo, p.accent);

  const measure = measureFor(font);
  const on = full || upper ? p.bg : (design.behind?.(p) ?? p.bg);
  const ink = legible(p.ink, on, 4.5); const accent = legible(p.accent, on, full ? 10 : 4.6); const soft = legible(p.soft, on, 4.6);
  const head = fit.lines.filter((l) => l.field === "headline");
  const top = Math.min(...head.map((l) => l.y - l.size * 0.8)); const bottom = Math.max(...head.map((l) => l.y));
  const isDark = parseInt(p.bg.slice(1, 3), 16) + parseInt(p.bg.slice(3, 5), 16) * 2 < 330;
  // Emoji keep their own colours either way.
  const headFill = design.metal && !full && !i.colours?.head && head.length ? gold(c, box.x, top, box.x + box.w, bottom, metalFor(design, p, isDark)) : legible(p.head ?? p.ink, on, 3.2);
  if (full) { const s1 = c.getTransform().a || 1; c.shadowColor = i.photo!.tone === "light" ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.5)"; c.shadowBlur = 14 * s1; }
  for (const l of fit.lines) drawLine(c, l, font, measure, l.field === "headline" ? headFill : l.tone === "accent" ? accent : l.tone === "soft" ? soft : ink);
  c.shadowColor = "transparent"; c.shadowBlur = 0;
  for (const r of fit.rules) {
    const y = r.y + r.h / 2; c.strokeStyle = accent;
    if (design.look.across === "left") { c.lineWidth = 7; c.beginPath(); c.moveTo(r.x, y); c.lineTo(r.x + r.w * 0.6, y); c.stroke(); continue; }
    c.lineWidth = 2.4; c.beginPath(); c.moveTo(r.x, y); c.lineTo(r.x + r.w * 0.4, y); c.moveTo(r.x + r.w * 0.6, y); c.lineTo(r.x + r.w, y); c.stroke(); sparkle(c, r.x + r.w / 2, y, r.h * 0.85, accent);
  }
  if (fit.qr) drawQr(c, fit.qr, qrTarget(i, o.countryCode), soft, font, design.look.across === "left" && !isAsIs(i));
  if (o.part !== "inside") for (const st of i.stickers) {
    c.save(); c.translate(st.x * UNIT, st.y * H); c.rotate((st.turn * Math.PI) / 180); drawSticker(c, st.art, st.size * UNIT); c.restore();
  }
  return fit;
}

function metalFor(d: Design, p: Design["palettes"][number], dark: boolean): string {
  if (dark) return lighter(p.accent, 0.12);
  // The wedding arch is light inside a dark border: use a deeper gold there.
  return d.id === "shaadi" && p.name !== "Ivory" ? lighter(p.accent, 0.12) : darker(mix(p.accent, "#a9782a", 0.35), 0.22);
}

/** A drawing, or an emoji when it isn't one of ours. */
export function drawSticker(c: Ctx, art: string, size: number) {
  const s = STICKERS.find((x) => x.id === art);
  if (s) return s.draw(c, size);
  c.font = `${size * 0.8}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#222222"; c.fillText(art, 0, size * 0.04); c.textBaseline = "alphabetic";
}

export const fontLabel = (f: FontId) => (f === "design" ? "Design's own" : FONTS[f].label);
