// When the beats fall, from a song file, from someone tapping along, or from a plain count.
import type { Music, Song } from "./model";

export type Fit = { gap: number; at: number; bpm: number; /** Typical distance of a tap from its beat, in seconds. */ off: number };
export const LEAST_TAPS = 8;

/** The steady beat behind a row of taps, or null if there are too few or they are too uneven. */
export function fitTaps(taps: number[]): Fit | null {
  const t = [...taps].sort((a, b) => a - b).filter((x, i, l) => i === 0 || x - l[i - 1] > 0.15);
  if (t.length < LEAST_TAPS) return null;
  const gaps = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b);
  let gap = gaps[Math.floor(gaps.length / 2)];
  if (gap > 2.5) return null;
  let at = t[0];
  // Number the taps, skipping missed beats, then draw the best straight line through them.
  for (let round = 0; round < 6; round++) {
    let n = 0;
    const k = t.map((x, i) => (i === 0 ? 0 : (n += Math.max(1, Math.round((x - t[i - 1]) / gap)))));
    const mk = k.reduce((a, b) => a + b, 0) / k.length; const mt = t.reduce((a, b) => a + b, 0) / t.length;
    const up = k.reduce((s, x, i) => s + (x - mk) * (t[i] - mt), 0); const down = k.reduce((s, x) => s + (x - mk) ** 2, 0);
    const next = up / down;
    at = mt - next * mk;
    const done = Math.abs(next - gap) < 1e-5;
    gap = next;
    if (done) break;
  }
  const off = t.map((x) => Math.abs(x - at - Math.round((x - at) / gap) * gap)).sort((a, b) => a - b)[Math.floor(t.length / 2)];
  return off > gap * 0.22 ? null : { gap, at, bpm: 60 / gap, off };
}

/** The beat nearest to a time. */
export const nearestBeat = (f: { gap: number; at: number }, t: number) => Math.max(0, f.at + Math.round((t - f.at) / f.gap) * f.gap);

/** A song's beats the way the person wants to count them. */
export function countOf(song: Song, every: 0.5 | 1 | 2): number[] {
  if (every === 1) return song.beats;
  if (every === 2) return song.beats.filter((_, i) => i % 2 === song.strong % 2);
  return song.beats.flatMap((b, i) => (i + 1 < song.beats.length ? [b, (b + song.beats[i + 1]) / 2] : [b]));
}

export type Grid = {
  /** Seconds into the video of beat 0, 1, 2… Always longer than any video needs. */
  times: number[];
  /** How lively the song is there, 0–1. */
  energy: number[];
  /** The first strong beat ("one"). */
  strong: number;
};
const LONGEST = 200;

/** The beats of a video, starting at 0. */
export function gridOf(m: Music): Grid {
  const even = (gap: number): Grid => {
    const times = Array.from({ length: Math.ceil(LONGEST / gap) + 1 }, (_, i) => i * gap);
    return { times, energy: times.map(() => 0.5), strong: 0 };
  };
  if (m.kind === "none") return even(60 / m.bpm);
  if (m.kind === "youtube") return even(m.gap > 0 ? m.gap : 0.5);
  const list = countOf(m.song, m.every);
  const gap = list.length > 1 ? (list[list.length - 1] - list[0]) / (list.length - 1) : 0.5;
  let first = list.findIndex((b) => b > m.start - 0.02);
  if (first < 0) first = list.length;
  const at = (t: number) => { const i = m.song.beats.findIndex((b) => b >= t - 0.01); return m.song.energy[i < 0 ? m.song.energy.length - 1 : i] ?? 0.5; };
  const times = list.slice(first).map((b) => b - m.start).filter((t) => t < LONGEST);
  const energy = times.map((t) => at(t + m.start));
  // Starting between beats: the first picture simply lasts until the next one.
  if (!times.length || times[0] > 0.02) { times.unshift(0); energy.unshift(energy[0] ?? 0.5); } else times[0] = 0;
  while (times[times.length - 1] < LONGEST) { times.push(times[times.length - 1] + gap); energy.push(0.3); }
  const ones = new Set(m.song.beats.filter((_, i) => i % 4 === m.song.strong % 4).map((b) => b.toFixed(3)));
  const strong = list.slice(first).findIndex((b) => ones.has(b.toFixed(3)));
  return { times, energy, strong: strong < 0 || strong > 7 ? 0 : strong + (list[first] - m.start > 0.02 ? 1 : 0) };
}

export const bpmOf = (m: Music) => (m.kind === "none" ? m.bpm : m.kind === "youtube" ? (m.gap > 0 ? 60 / m.gap : 120) : m.song.bpm / m.every);
