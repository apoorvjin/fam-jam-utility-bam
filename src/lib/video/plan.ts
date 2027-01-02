// What is drawn where at each instant. The preview and the finished video both follow this list,
// so what you see is what you get.
import { gridOf, type Grid } from "./beats";
import { clamp, fileOf, FPS, mediaOf, shapeOf, type Clip, type Item, type Media, type Video } from "./model";

export type Rect = [number, number, number, number];
export type Layer =
  | { s: number; f: number; c: Rect; d: Rect; a: number; b?: boolean }
  | { o: number; d: Rect; a: number }
  | { k: [number, number, number]; a: number };

/** A clip with its place in the finished video, in pictures (30 a second). */
export type Placed = { clip: Clip; media: Media | undefined; i: number; first: number; /** One past its last picture, not counting the change into the next. */ end: number; /** Pictures it stays on for under the next clip. */ tail: number };

export const lengthBeats = (v: Video) => v.clips.reduce((n, c) => n + c.beats, 0);
export const secondsOf = (v: Video, g: Grid = gridOf(v.music)) => g.times[Math.min(lengthBeats(v), g.times.length - 1)];

const changeLength = (c: Clip, next: number, before: number) => (c.change === "cut" || c.change === "flash" ? 0 : Math.round(Math.min(c.change === "fade" ? 0.5 : 0.34, next / FPS / 2, before / FPS / 2) * FPS));

export function place(v: Video, g: Grid = gridOf(v.music)): Placed[] {
  let b = 0;
  const at = (n: number) => Math.round(g.times[Math.min(n, g.times.length - 1)] * FPS);
  const list = v.clips.map((clip, i) => { const first = at(b); b += clip.beats; return { clip, media: mediaOf(v, clip), i, first, end: at(b), tail: 0 }; });
  list.forEach((p, i) => { if (i) list[i - 1].tail = changeLength(p.clip, p.end - p.first, list[i - 1].end - list[i - 1].first); });
  return list;
}

const ease = (t: number) => t * t * (3 - 2 * t);
const out3 = (t: number) => 1 - (1 - t) ** 3;
const MOVE = 0.12;

/** The part of a picture that fills a frame `r` (width ÷ height) wide. */
function crop(a: number, r: number, zoom: number, x: number, y: number): Rect {
  const w = Math.min(1, r / a) / zoom; const h = Math.min(1, a / r) / zoom;
  return [clamp(x - w / 2, 0, 1 - w), clamp(y - h / 2, 0, 1 - h), w, h];
}

/** How a clip is framed a part `u` (0–1) of the way through. */
export function frameOf(c: Clip, a: number, r: number, u: number, more = 1): { part: Rect; at: Rect } {
  const grow = c.move === "in" ? 1 + MOVE * u : c.move === "out" ? 1 + MOVE * (1 - u) : 1;
  const zoom = c.zoom * grow * more;
  if (c.whole) {
    // All of it, in the middle; zooming in fills more of the frame until it is covered.
    const w = Math.min(1, a / r) * zoom; const h = Math.min(1, r / a) * zoom;
    const part: Rect = [0, 0, Math.min(1, 1 / w), Math.min(1, 1 / h)];
    part[0] = clamp(c.x - part[2] / 2, 0, 1 - part[2]); part[1] = clamp(c.y - part[3] / 2, 0, 1 - part[3]);
    const W = Math.min(1, w); const H = Math.min(1, h);
    return { part, at: [(1 - W) / 2, (1 - H) / 2, W, H] };
  }
  let { x, y } = c;
  if (c.move === "left" || c.move === "right") {
    // Drift across the spare width (or height), gently, around what matters.
    const p = crop(a, r, zoom * 1.04, x, y); const s = (c.move === "left" ? 1 - 2 * u : 2 * u - 1);
    const roomX = 1 - p[2]; const roomY = 1 - p[3];
    if (roomX >= roomY) x = clamp(x, p[2] / 2 + Math.min(0.09, roomX / 2), 1 - p[2] / 2 - Math.min(0.09, roomX / 2)) + s * Math.min(0.09, roomX / 2);
    else y = clamp(y, p[3] / 2 + Math.min(0.09, roomY / 2), 1 - p[3] / 2 - Math.min(0.09, roomY / 2)) + s * Math.min(0.09, roomY / 2);
    return { part: crop(a, r, zoom * 1.04, x, y), at: [0, 0, 1, 1] };
  }
  return { part: crop(a, r, zoom, x, y), at: [0, 0, 1, 1] };
}

/** A clip's layers, moved by `dx`, `dy` and made `grow` times bigger. */
function draw(out: Layer[], p: Placed, n: number, r: number, o: { dx?: number; dy?: number; grow?: number; a?: number }) {
  const m = p.media;
  if (!m || !m.width) return;
  const span = Math.max(1, p.end - p.first + p.tail - 1); const f = n - p.first;
  const a = m.width / m.height; const { dx = 0, dy = 0, grow = 1 } = o; const alpha = o.a ?? 1;
  const { part, at } = frameOf(p.clip, a, r, clamp(f / span), grow);
  const shift = (d: Rect): Rect => [d[0] + dx, d[1] + dy, d[2], d[3]];
  if (p.clip.whole && (at[2] < 0.999 || at[3] < 0.999)) out.push({ s: p.i, f, c: crop(a, r, 1, 0.5, 0.5), d: shift([0, 0, 1, 1]), a: alpha, b: true });
  out.push({ s: p.i, f, c: part, d: shift(at), a: alpha });
}

export type Box = { w: number; h: number };
export type Scene = { v: Video; r: number; g: Grid; placed: Placed[]; frames: number; /** Sizes of the titles as parts of the frame, by id. */ boxes: Record<string, Box> };
export function sceneOf(v: Video, boxes: Record<string, Box> = {}): Scene {
  const { w, h } = shapeOf(v.shape); const g = gridOf(v.music); const placed = place(v, g);
  return { v, r: w / h, g, placed, frames: placed.length ? placed[placed.length - 1].end : 0, boxes };
}

/** Seconds a title is on for. */
export function timesOf(it: Item, s: { g: Grid; frames: number }): [number, number] {
  const at = (b: number) => s.g.times[Math.min(Math.max(0, b), s.g.times.length - 1)];
  const last = s.frames / FPS;
  return [Math.min(at(it.start), last), it.end === null ? last : Math.min(at(it.end), last)];
}

/** Everything to draw in picture `n`, back to front. */
export function layersAt(s: Scene, n: number): Layer[] {
  const out: Layer[] = [];
  const i = s.placed.findIndex((p) => n < p.end);
  const p = s.placed[i < 0 ? s.placed.length - 1 : i];
  if (!p) return out;
  const t = n / FPS;
  let bump = 1;
  if (s.v.pulse) {
    let last = 0;
    for (const b of s.g.times) { if (b > t + 0.001) break; last = b; }
    bump = 1 + 0.05 * Math.exp(-(t - last) / 0.11);
  }
  const before = s.placed[p.i - 1]; const k = n - p.first;
  if (before && k < before.tail) {
    const u = (k + 1) / (before.tail + 1); const e = ease(u);
    const c = p.clip.change;
    if (c === "fade") { draw(out, before, n, s.r, {}); draw(out, p, n, s.r, { a: e }); }
    if (c === "slide") { draw(out, before, n, s.r, { dx: -out3(u) }); draw(out, p, n, s.r, { dx: 1 - out3(u) }); }
    if (c === "rise") { draw(out, before, n, s.r, { dy: -out3(u) }); draw(out, p, n, s.r, { dy: 1 - out3(u) }); }
    if (c === "zoom") { draw(out, before, n, s.r, { grow: 1 + 0.6 * e }); draw(out, p, n, s.r, { a: e, grow: 1.35 - 0.35 * out3(u) }); }
  } else draw(out, p, n, s.r, { grow: bump });
  if (p.clip.change === "flash" && p.i > 0 && k < 7) out.push({ k: [255, 255, 255], a: 0.85 * (1 - k / 7) ** 1.5 });

  s.v.items.forEach((it, o) => {
    const box = s.boxes[it.id];
    const [from, to] = timesOf(it, s);
    if (!box || t < from - 0.001 || t >= to) return;
    const inn = it.entry === "none" ? 1 : clamp((t - from + 1 / FPS) / 0.35); const gone = it.end === null ? 1 : clamp((to - t) / 0.2);
    let a = Math.min(it.entry === "pop" ? clamp(inn * 3) : ease(inn), it.entry === "none" ? 1 : gone); let dy = 0; let size = 1;
    if (it.entry === "rise") dy = 0.05 * (1 - out3(inn));
    // Grows a little past its size, then settles.
    if (it.entry === "pop" && inn < 1) size = inn < 0.7 ? 0.6 + 0.48 * out3(inn / 0.7) : 1.08 - 0.08 * ease((inn - 0.7) / 0.3);
    a = Math.round(a * 1000) / 1000;
    if (a <= 0) return;
    const w = box.w * size; const h = box.h * size;
    out.push({ o, d: [it.x - w / 2, it.y - h / 2 + dy, w, h], a });
  });
  return out;
}

const round = (l: Layer): Layer => { const r = (x: Rect) => x.map((n) => Math.round(n * 1e6) / 1e6) as Rect; return "c" in l ? { ...l, c: r(l.c), d: r(l.d) } : "d" in l ? { ...l, d: r(l.d) } : l; };

/** How much of its file a clip uses, in seconds. */
export const usedOf = (p: Placed) => ((p.end - p.first + p.tail) / FPS) * p.clip.speed;

export type Sound = { music: { path: string; start: number; gain: number } | null; clips: { path: string; start: number; length: number; speed: number; at: number; gain: number }[] };
/** What is heard. A YouTube song is never part of it. */
export function soundOf(s: Scene): Sound {
  const m = s.v.music;
  return {
    music: m.kind === "file" && m.gain > 0 ? { path: m.path, start: m.start, gain: m.gain } : null,
    clips: s.placed.flatMap((p) => (p.media?.kind === "video" && p.media.hasAudio && p.clip.sound > 0 ? [{ path: p.media.path, start: p.clip.from, length: ((p.end - p.first) / FPS) * p.clip.speed, speed: p.clip.speed, at: p.first / FPS, gain: p.clip.sound }] : [])),
  };
}

/** The whole job for the engine. `overlays` are the titles' pictures, in the order of `items`. */
export function planOf(s: Scene, overlays: string[]) {
  const { w, h } = shapeOf(s.v.shape);
  return {
    width: w, height: h, fps: FPS,
    sources: s.placed.map((p) => ({ media: fileOf(p.media!), start: p.clip.from, length: Math.round(usedOf(p) * 1000) / 1000, speed: p.clip.speed })),
    overlays,
    frames: Array.from({ length: s.frames }, (_, n) => layersAt(s, n).map(round)),
    sound: soundOf(s),
  };
}
