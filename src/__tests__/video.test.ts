import { describe, expect, it } from "vitest";
import { arrange, choose, picks, slots, spare, startFor } from "../lib/video/arrange";
import { countOf, fitTaps, gridOf, nearestBeat } from "../lib/video/beats";
import { clock, newItem, newVideo, parseClock, type Media, type Moment, type Song, type Video } from "../lib/video/model";
import { frameOf, layersAt, place, planOf, sceneOf, secondsOf, soundOf, usedOf, type Layer } from "../lib/video/plan";
import { playerProblem, startIn, videoCode } from "../lib/video/youtube";

let seed = 1;
const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const look = (n: number) => { let s = ""; let x = (n * 2654435761) >>> 0; while (s.length < 16) { x = (x * 1664525 + 1013904223) >>> 0; s += (x >>> 16 & 15).toString(16); } return s; };
const moment = (o: Partial<Moment> = {}): Moment => ({ start: 0, end: 0, peak: 0, score: 0.6, x: 0.5, y: 0.5, faces: 0, sharp: 0.7, light: 0.5, motion: 0, sound: 0, look: look(Math.floor(rand() * 1e6)), ...o });
const photo = (id: string, taken: string, o: Partial<Moment> = {}, w = 4000, h = 3000): Media => ({ id, path: `/p/${id}.jpg`, kind: "photo", width: w, height: h, duration: 0, taken, hdr: "none", untagged: false, hasAudio: false, moments: [moment(o)] });
const film = (id: string, taken: string, duration: number, n: number, w = 1920, h = 1080): Media => ({ id, path: `/v/${id}.mov`, kind: "video", width: w, height: h, duration, taken, hdr: "none", untagged: false, hasAudio: true, moments: Array.from({ length: n }, (_, i) => moment({ start: i * 4, end: i * 4 + 3, peak: i * 4 + 1.5, score: 0.7 - i * 0.02 })) });
const song = (bpm: number, seconds: number, o: Partial<Song> = {}): Song => { const beats = Array.from({ length: Math.floor((seconds - 0.4) / (60 / bpm)) }, (_, i) => 0.4 + (i * 60) / bpm); return { duration: seconds, bpm, beats, energy: beats.map(() => 0.5), strong: 0, start: 0.4, wave: [], ...o }; };
const day = (h: number, m = 0) => `2026-03-10T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
const trip = (n = 24): Media[] => Array.from({ length: n }, (_, i) => photo(`p${i}`, day(8 + Math.floor(i / 2), (i % 2) * 30)));

describe("beats", () => {
  it("finds the steady beat behind uneven tapping, with missed beats", () => {
    const gap = 60 / 117;
    const taps = Array.from({ length: 24 }, (_, i) => 31.2 + i * gap + (rand() - 0.5) * 0.06).filter((_, i) => i !== 7 && i !== 8 && i !== 15);
    const f = fitTaps(taps)!;
    expect(f.bpm).toBeCloseTo(117, 0);
    expect(Math.abs(nearestBeat(f, 31.2 + 10 * gap) - (31.2 + 10 * gap))).toBeLessThan(0.02);
    expect(fitTaps(taps.slice(0, 5))).toBeNull();
    expect(fitTaps(Array.from({ length: 20 }, () => rand() * 12))).toBeNull();
  });
  it("starts the count at the chosen place in the song", () => {
    const s = song(120, 60);
    const g = gridOf({ kind: "file", path: "", name: "", song: s, start: 10.4, gain: 1, every: 1 });
    expect(g.times.slice(0, 3)).toEqual([0, 0.5, 1].map((x) => expect.closeTo(x, 5)));
    expect(g.strong).toBe(0);
    expect(gridOf({ kind: "file", path: "", name: "", song: s, start: 10.9, gain: 1, every: 1 }).strong).toBe(3);
    const mid = gridOf({ kind: "file", path: "", name: "", song: s, start: 10.6, gain: 1, every: 1 });
    expect(mid.times.slice(0, 3)).toEqual([0, 0.3, 0.8].map((x) => expect.closeTo(x, 5)));
    expect(g.times[g.times.length - 1]).toBeGreaterThan(190);
    expect(countOf(s, 2).length).toBe(Math.ceil(s.beats.length / 2));
    expect(countOf(s, 0.5)[1]).toBeCloseTo(0.65, 5);
  });
  it("reads YouTube links", () => {
    for (const l of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=x", "youtu.be/dQw4w9WgXcQ?t=43", "https://music.youtube.com/watch?v=dQw4w9WgXcQ", "https://m.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"]) expect(videoCode(l)).toBe("dQw4w9WgXcQ");
    for (const l of ["https://example.com/watch?v=dQw4w9WgXcQ", "https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ", "https://open.spotify.com/track/1", "hello", "", "https://youtube.com/watch?v=\"><script>"]) expect(videoCode(l)).toBeNull();
    expect([startIn("https://youtu.be/a?t=43"), startIn("x?v=a&t=1m5s"), startIn("x?v=a")]).toEqual([43, 65, 0]);
    expect(playerProblem(150)).toMatch(/doesn't allow/);
  });
  it("writes and reads times", () => {
    expect([clock(65.04), clock(65.04, true), clock(59.97, true)]).toEqual(["1:05", "1:05.0", "1:00.0"]);
    expect([parseClock("1:05.5"), parseClock("65"), parseClock("abc"), parseClock("")]).toEqual([65.5, 65, null, null]);
  });
});

describe("arranging", () => {
  it("leaves out near-copies and weak shots", () => {
    const a = photo("a", day(9), { look: "00ff00ff00ff00ff", score: 0.8 }); const b = photo("b", day(9, 2), { look: "00ff00ff00ff00fe", score: 0.6 });
    const later = photo("c", day(15), { look: "00ff00ff00ff00ff", score: 0.7 });
    const dark = photo("d", day(10), { score: 0.2 });
    const r = picks([a, b, later, dark, photo("e", day(11)), photo("f", day(12))]);
    expect(r.good.map((p) => p.media.id).sort()).toEqual(["a", "c", "e", "f"]);
    expect([r.repeats, r.weak]).toEqual([1, 1]);
    expect(picks([dark]).good.length).toBe(1);
  });
  it("cuts on bars, quicker where the song is lively, close to the length asked for", () => {
    const s = song(120, 90); s.energy = s.beats.map((_, i) => (i < 32 ? 0.2 : 0.9));
    const g = gridOf({ kind: "file", path: "", name: "", song: s, start: 0.4, gain: 1, every: 1 });
    const l = slots(g, "medium", 30);
    let b = 0; const starts = l.map((n) => { const x = b; b += n; return [x, n]; });
    expect(starts.filter(([x]) => x % 4 === 0).length).toBeGreaterThanOrEqual(Math.floor(b / 8));
    const mean = (q: number[][]) => q.reduce((t, x) => t + x[1], 0) / q.length;
    expect(mean(starts.filter(([x]) => x < 28))).toBeGreaterThan(mean(starts.filter(([x]) => x >= 32)) * 1.5);
    expect(Math.abs(g.times[b] - 30)).toBeLessThan(2.1);
  });
  it("tells the day in order, with every cut on a beat", () => {
    const v = newVideo({ media: trip(), music: { kind: "file", path: "/s.mp3", name: "s", song: song(104, 120), start: 0.4, gain: 1, every: 1 } });
    const r = arrange(v); const done = { ...v, clips: r.clips };
    const when = r.clips.map((c) => v.media.find((m) => m.id === c.media)!.taken);
    expect([...when].sort()).toEqual(when);
    expect(new Set(r.clips.map((c) => c.media)).size).toBe(r.clips.length);
    expect(Math.abs(r.seconds - 30)).toBeLessThan(3);
    const g = gridOf(v.music);
    for (const p of place(done, g)) expect(Math.min(...g.times.map((t) => Math.abs(t - p.first / 30)))).toBeLessThan(0.018);
  });
  it("makes a shorter video rather than repeating pictures", () => {
    const r = arrange(newVideo({ media: trip(5), pace: "fast", seconds: 60 }));
    expect(r.clips.length).toBe(5); expect(r.short).toBe(true); expect(r.seconds).toBeGreaterThan(8);
    expect(arrange(newVideo()).clips).toEqual([]);
  });
  it("doesn't take everything from one video, and stays inside it", () => {
    const m = [film("v", day(9), 40, 10), ...trip(10)];
    expect(choose(picks(m).good, 8).filter((p) => p.media.id === "v").length).toBeLessThanOrEqual(4);
    expect(startFor(m[0], moment({ start: 37, end: 40, peak: 39.9 }), 5)).toBeCloseTo(34.97, 2);
    const v = newVideo({ media: m }); const done = { ...v, clips: arrange(v).clips };
    for (const p of place(done)) if (p.media!.kind === "video") expect(p.clip.from + ((p.end - p.first) / 30)).toBeLessThanOrEqual(40);
  });
  it("shows the whole of a wide group photo, and fills the frame with others", () => {
    const v = newVideo({ media: [photo("g", day(9), { faces: 5 }), photo("o", day(10), { faces: 1 })] });
    expect(arrange(v).clips.map((c) => c.whole)).toEqual([true, false]);
  });
  it("offers unused moments to swap in", () => {
    const v = newVideo({ media: trip(12), seconds: 10 }); const done: Video = { ...v, clips: arrange(v).clips };
    const s = spare(done, done.clips[0]);
    expect(s.length).toBe(12 - done.clips.length);
    expect(s.some((p) => done.clips.some((c) => c.media === p.media.id))).toBe(false);
  });
});

describe("the plan", () => {
  const made = (o: Partial<Video> = {}) => { const v = newVideo({ media: [film("v", day(9), 20, 3), ...trip(8)], ...o }); return { ...v, clips: o.clips ?? arrange(v).clips }; };
  const clips = (l: Layer[]) => l.filter((x) => "c" in x) as Extract<Layer, { c: unknown }>[];

  it("covers the frame in every picture, without leaving the photo", () => {
    for (const change of ["cut", "fade", "slide", "rise", "zoom", "flash"] as const) for (const shape of ["9:16", "1:1", "16:9", "4:5"] as const) {
      const v = made({ shape, pulse: true }); v.clips = v.clips.map((c, i) => ({ ...c, change, move: (["in", "out", "left", "right", "none"] as const)[i % 5], x: rand(), y: rand(), zoom: 1 + rand() }));
      const s = sceneOf(v);
      for (let n = 0; n < s.frames; n++) {
        const l = clips(layersAt(s, n));
        for (const x of l) { expect(x.c[0]).toBeGreaterThanOrEqual(-1e-9); expect(x.c[1]).toBeGreaterThanOrEqual(-1e-9); expect(x.c[0] + x.c[2]).toBeLessThanOrEqual(1 + 1e-9); expect(x.c[1] + x.c[3]).toBeLessThanOrEqual(1 + 1e-9); expect(x.f).toBeGreaterThanOrEqual(0); }
        for (const [px, py] of [[0.01, 0.01], [0.99, 0.5], [0.5, 0.99]]) expect(l.some((x) => x.d[0] <= px && x.d[1] <= py && x.d[0] + x.d[2] >= px && x.d[1] + x.d[3] >= py)).toBe(true);
      }
    }
  });
  it("keeps the picture's proportions", () => {
    const v = made();
    for (const p of place(v)) for (const whole of [false, true]) for (const u of [0, 0.5, 1]) {
      const a = p.media!.width / p.media!.height; const r = 9 / 16;
      const { part, at } = frameOf({ ...p.clip, whole, zoom: 1.3 }, a, r, u);
      expect((part[2] * a) / part[3]).toBeCloseTo((at[2] * r) / at[3], 6);
    }
  });
  it("keeps the last clip showing under a change, and reads enough of each file", () => {
    const v = made(); v.clips[1].change = "fade";
    const s = sceneOf(v); const [a, b] = s.placed;
    expect(a.tail).toBeGreaterThan(5);
    const l = clips(layersAt(s, b.first + 2));
    expect(l.map((x) => x.s)).toEqual([0, 1]);
    expect(l[1].a).toBeGreaterThan(0); expect(l[1].a).toBeLessThan(1);
    const most = new Map<number, number>();
    for (let n = 0; n < s.frames; n++) for (const x of clips(layersAt(s, n))) most.set(x.s, Math.max(most.get(x.s) ?? 0, x.f));
    for (const p of s.placed) expect((most.get(p.i)! + 1) / 30).toBeCloseTo(usedOf(p) / p.clip.speed, 5);
  });
  it("shows titles from their beat until theirs is over", () => {
    const v = made({ items: [newItem({ id: "t", start: 2, end: 6, entry: "pop" }), newItem({ id: "u", start: 0, end: null, entry: "none" })] });
    const s = sceneOf(v, { t: { w: 0.5, h: 0.1 }, u: { w: 0.2, h: 0.1 } });
    const on = (t: number) => layersAt(s, Math.round(t * 30)).flatMap((l) => ("o" in l ? [l.o] : []));
    expect([on(0.5), on(1.5), on(3.1), on(secondsOf(v) - 0.05)]).toEqual([[1], [0, 1], [1], [1]]);
    const mid = layersAt(s, 60).find((l) => "o" in l && l.o === 0) as Extract<Layer, { o: number }>;
    expect(mid.d).toEqual([0.25, 0.45, 0.5, 0.1].map((x) => expect.closeTo(x, 6)));
  });
  it("never puts a YouTube song in the video", () => {
    const v = made({ music: { kind: "youtube", link: "l", video: "dQw4w9WgXcQ", title: "Song", by: "", length: 200, taps: [], gap: 0.5, at: 10, start: 20 } });
    v.clips = v.clips.map((c) => ({ ...c, sound: c.media === "v" ? 1 : 0 }));
    const s = soundOf(sceneOf(v));
    expect(s.music).toBeNull();
    expect(s.clips.length).toBeGreaterThan(0);
    const p = planOf(sceneOf(v), []);
    expect(p.frames.length).toBe(Math.round(secondsOf(v) * 30));
    expect(JSON.stringify(p)).not.toContain("dQw4w9WgXcQ");
  });
});
