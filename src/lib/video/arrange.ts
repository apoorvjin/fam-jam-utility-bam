// Choosing the best moments and laying them out on the beat.
import { gridOf, type Grid } from "./beats";
import { clamp, newId, shapeOf, type Change, type Clip, type Media, type Moment, type Move, type Pace, type Video } from "./model";

export type Pick = { media: Media; moment: Moment; /** Local time it happened, in ms. */ when: number };

const alike = (a: string, b: string) => {
  if (a.length !== 16 || b.length !== 16) return 64;
  let n = 0;
  for (let i = 0; i < 16; i += 4) { let x = parseInt(a.slice(i, i + 4), 16) ^ parseInt(b.slice(i, i + 4), 16); while (x) { n += x & 1; x >>= 1; } }
  return n;
};
const time = (m: Media, k: Moment) => (Date.parse(m.taken) || 0) + k.start * 1000;
const WEAK = 0.3;

/** Everything worth showing, best first, with near-copies and weak shots taken out. */
export function picks(media: Media[]): { good: Pick[]; repeats: number; weak: number } {
  const all = media.filter((m) => !m.off && !m.broken).flatMap((m) => m.moments.map((moment) => ({ media: m, moment, when: time(m, moment) }))).sort((a, b) => b.moment.score - a.moment.score);
  const fine: Pick[] = []; const weak: Pick[] = [];
  let repeats = 0;
  for (const p of all) {
    // The same shot taken again within ten minutes. The better one came first.
    if (fine.some((q) => Math.abs(q.when - p.when) < 600_000 && alike(q.moment.look, p.moment.look) <= (q.media.id === p.media.id ? 4 : 9))) { repeats++; continue; }
    (p.moment.score < WEAK || p.moment.light < 0.07 || p.moment.sharp < 0.08 ? weak : fine).push(p);
  }
  // Better a weak shot than an empty video.
  const good = fine.length >= 4 ? fine : [...fine, ...weak];
  return { good, repeats, weak: fine.length >= 4 ? weak.length : 0 };
}

const TARGET: Record<Pace, number> = { calm: 3, medium: 1.7, fast: 0.95 };

/** How many beats each picture lasts: shorter where the song is lively, and always in step with its bars. */
export function slots(g: Grid, pace: Pace, seconds: number): number[] {
  const gap = (g.times[16] - g.times[0]) / 16;
  const near = (sec: number) => [1, 2, 4, 8].reduce((a, b) => (Math.abs(Math.log((b * gap) / sec)) < Math.abs(Math.log((a * gap) / sec)) ? b : a));
  const out: number[] = [];
  let b = 0;
  const limit = g.times.findIndex((t) => t >= seconds - gap * 2);
  if (g.strong > 0) { out.push(g.strong); b = g.strong; }
  while (b < limit || out.length === 0) {
    const e = g.energy[b] ?? 0.5;
    let n = near(TARGET[pace] * (e > 0.7 ? 0.7 : e < 0.3 ? 1.5 : 1));
    while (n > 1 && g.times[b + n] - g.times[b] > TARGET[pace] * 2.2) n /= 2;
    // The opening picture gets time to be taken in.
    if (!out.length) n = Math.max(n, near(1.8));
    const bar = Math.max(4, n);
    const from = b;
    do { out.push(n); b += n; } while (b - from < bar && b < limit);
  }
  return out;
}

/** The best `n`, spread over the day and not all from one video. */
export function choose(good: Pick[], n: number): Pick[] {
  const left = [...good]; const got: Pick[] = [];
  const same = new Map<string, number>(); const hour = new Map<number, number>();
  while (got.length < n && left.length) {
    let best = 0; let top = -1;
    left.forEach((p, i) => {
      const v = p.moment.score * 0.72 ** (same.get(p.media.id) ?? 0) * 0.93 ** (hour.get(Math.floor(p.when / 900_000)) ?? 0);
      if (v > top) { top = v; best = i; }
    });
    const [p] = left.splice(best, 1);
    got.push(p);
    same.set(p.media.id, (same.get(p.media.id) ?? 0) + 1);
    const h = Math.floor(p.when / 900_000); hour.set(h, (hour.get(h) ?? 0) + 1);
  }
  return got.sort((a, b) => a.when - b.when || (a.media.path < b.media.path ? -1 : 1));
}

/** Where to start a clip that must last `need` seconds of its video. */
export function startFor(m: Media, k: Moment, need: number): number {
  if (m.kind === "photo") return 0;
  const inside = k.end - k.start >= need ? clamp(k.peak - need * 0.4, k.start, k.end - need) : k.peak - need * 0.4;
  return Math.round(clamp(inside, 0, Math.max(0, m.duration - need - 0.03)) * 1000) / 1000;
}

/** A clip for a picture, framed and moving in a way that suits it. */
export function clipFor(v: Video, p: { media: Media; moment: Moment }, beats: number, sec: number, n: number, change: Change = "cut"): Clip {
  const { w, h } = shapeOf(v.shape); const wide = p.media.width / p.media.height / (w / h);
  const k = p.moment;
  // Cropping a wide group photo to a tall frame would lose people, so show all of it.
  const whole = (k.faces >= 3 && wide > 1.9) || wide > 3.2 || wide < 1 / 3.2;
  let move: Move = "none";
  if (p.media.kind === "photo") move = whole ? "none" : wide > 1.5 && k.faces === 0 ? (n % 2 ? "left" : "right") : n % 2 ? "out" : "in";
  return { id: newId(), media: p.media.id, from: startFor(p.media, k, sec), beats, speed: 1, x: k.x, y: k.y, zoom: 1, whole, move, sound: 0, change };
}

export type Arranged = { clips: Clip[]; /** Seconds it came to. */ seconds: number; short: boolean };

/** Lay the best moments out on the beat. */
export function arrange(v: Video): Arranged {
  const g = gridOf(v.music);
  const { good } = picks(v.media);
  if (!good.length) return { clips: [], seconds: 0, short: true };
  const order: Pace[] = ["fast", "medium", "calm"];
  let list = slots(g, v.pace, v.seconds);
  // Not enough pictures: give each more time before making the video shorter.
  for (let i = order.indexOf(v.pace) + 1; list.length > good.length && i < 3; i++) list = slots(g, order[i], v.seconds);
  const short = list.length > good.length;
  list = list.slice(0, good.length);
  const got = choose(good, list.length);
  let b = 0;
  const clips = got.map((p, i) => {
    const sec = g.times[b + list[i]] - g.times[b];
    b += list[i];
    const gapBefore = i ? p.when - got[i - 1].when : 0;
    // A new day or a long break is a new chapter.
    const change: Change = i === 0 ? "cut" : gapBefore > 4 * 3_600_000 ? "fade" : i % 8 === 0 ? "zoom" : "cut";
    return clipFor(v, p, list[i], sec, i, change);
  });
  return { clips, seconds: g.times[b], short };
}

/** Moments not used yet, best first: what a clip could be swapped for. */
export function spare(v: Video, near?: Clip): Pick[] {
  const used = (m: Media, k: Moment) => v.clips.some((c) => c.media === m.id && (m.kind === "photo" || (c.from < k.end - 0.3 && c.from + 0.5 > k.start)));
  const list = v.media.filter((m) => !m.broken).flatMap((m) => m.moments.map((moment) => ({ media: m, moment, when: time(m, moment) }))).filter((p) => !used(p.media, p.moment));
  const here = near && v.media.find((m) => m.id === near.media); const at = here ? Date.parse(here.taken) || 0 : 0;
  // Around the same time first, so the story still makes sense.
  const worth = (p: Pick) => p.moment.score - (here ? Math.min(0.25, Math.abs(p.when - at) / 86_400_000) : 0);
  return list.sort((a, b) => worth(b) - worth(a));
}
