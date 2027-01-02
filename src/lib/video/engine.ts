// Talking to the video engine, and getting files ready for it.
import { call, readFileBytes, writeFileBytes } from "../api";
import { isHeic } from "../files";
import { newId } from "../ids";
import { useStore } from "../store";
import { fileOf, type Media, type MediaFile, type Moment, type Song } from "./model";

export type Job = { /** 0–1 and what is happening. */ onProgress?: (f: number, message: string) => void; signal?: AbortSignal };
export class Stopped extends Error { constructor() { super("Cancelled"); } }

/** Run a job and wait for it. Cancelling the signal stops it. */
export async function runJob<T>(tool: string, params: Record<string, unknown>, o: Job = {}): Promise<T> {
  if (o.signal?.aborted) throw new Stopped();
  const id = await call<number>("run_tool", { tool, params: { profile: useStore.getState().prefs.activeProfile, ...params } });
  return new Promise<T>((resolve, reject) => {
    const stop = () => { call("cancel_job", { id }).catch(() => {}); };
    o.signal?.addEventListener("abort", stop);
    const end = () => { off(); o.signal?.removeEventListener("abort", stop); };
    const look = () => {
      const j = useStore.getState().jobs[id];
      if (!j) return;
      if (j.status === "running") o.onProgress?.(j.fraction, j.message);
      else {
        end();
        if (j.status === "done") resolve((j.outcome.outputs.length ? j.outcome : j.outcome.details) as T);
        else if (j.status === "cancelled") reject(new Stopped());
        else reject(new Error(j.error));
      }
    };
    const off = useStore.subscribe(look);
    look();
  });
}

const tries = new Map<string, Promise<string>>();
/** A JPEG copy of an iPhone photo (kept between sessions). */
function jpegOf(path: string): Promise<string> {
  const again = tries.get(path);
  if (again) return again;
  const p = (async () => {
    const c = await call<{ path: string; ready: boolean }>("video_jpeg", { path });
    if (!c.ready) {
      const { heicTo } = await import("heic-to/csp");
      const jpeg = await heicTo({ blob: new Blob([(await readFileBytes(path)) as BlobPart]), type: "image/jpeg", quality: 0.9 });
      await writeFileBytes(c.path, new Uint8Array(await jpeg.arrayBuffer()));
    }
    return c.path;
  })();
  tries.set(path, p);
  p.catch(() => tries.delete(path));
  return p;
}

async function each<T>(list: T[], at: number, fn: (x: T, i: number) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(at, list.length) }, async () => { while (next < list.length) { const i = next++; await fn(list[i], i); } }));
}

export type Added = { media: Media[]; seen: number; unreadable: string[]; tooMany: boolean };
/** Find the photos and videos in files and folders, and mark the good parts of each. */
export async function addMedia(paths: string[], have: Media[], o: Job & { days?: [string, string] | null } = {}): Promise<Added> {
  const say = (from: number, to: number) => (f: number, m: string) => o.onProgress?.(from + (to - from) * f, m);
  const found = await runJob<{ files: MediaFile[]; unreadable: string[]; seen: number; tooMany: boolean }>("video.scan", { paths, days: o.days ?? null }, { ...o, onProgress: say(0, 0.15) });
  const known = new Set(have.map((m) => m.path));
  const media: Media[] = found.files.filter((f) => !known.has(f.path)).map((f) => ({ ...f, id: newId(), moments: [] }));
  const phone = media.filter((m) => isHeic(m.path));
  let n = 0;
  await each(phone, 2, async (m) => {
    if (o.signal?.aborted) throw new Stopped();
    o.onProgress?.(0.15 + (0.35 * n) / phone.length, `Opening iPhone photos… ${n + 1} of ${phone.length}`);
    try { m.copy = await jpegOf(m.path); } catch { m.broken = true; }
    n++;
  });
  const fine = media.filter((m) => !m.broken);
  const marks = fine.length ? await runJob<({ moments: Moment[]; width: number; height: number } | null)[]>("video.moments", { media: fine.map(fileOf) }, { ...o, onProgress: say(phone.length ? 0.5 : 0.15, 1) }) : [];
  fine.forEach((m, i) => { const r = marks[i]; if (r?.moments.length) Object.assign(m, r); else m.broken = true; });
  const bad = media.filter((m) => m.broken).map((m) => m.path);
  return { media: media.filter((m) => !m.broken), seen: found.seen, unreadable: [...found.unreadable, ...bad], tooMany: found.tooMany };
}

/** Before opening a saved video: are its files still there, and the iPhone copies too? */
export async function checkMedia(media: Media[]): Promise<Media[]> {
  const out = [...media];
  await each(media, 6, async (m, i) => {
    const there = await call<boolean>("path_exists", { path: m.path });
    let copy = m.copy;
    if (there && copy && !(await call<boolean>("path_exists", { path: copy }))) copy = await jpegOf(m.path).catch(() => undefined);
    const broken = !there || (!!m.copy && !copy) || undefined;
    if (broken !== m.broken || copy !== m.copy) out[i] = { ...m, copy, broken };
  });
  return out;
}

export const listen = (path: string, o: Job = {}) => runJob<Song>("video.listen", { path }, o);

// A few at a time, newest asked-for first: what is on the screen now matters most.
const waiting: (() => void)[] = []; let busy = 0;
async function turn<T>(fn: () => Promise<T>): Promise<T> {
  if (busy >= 3) await new Promise<void>((r) => waiting.push(r));
  busy++;
  try { return await fn(); } finally { busy--; waiting.pop()?.(); }
}
const kept = new Map<string, Promise<unknown>>();
function once<T>(key: string, fn: () => Promise<T>): Promise<T> {
  let p = kept.get(key) as Promise<T> | undefined;
  if (!p) {
    p = turn(fn);
    kept.set(key, p);
    p.catch(() => kept.delete(key));
  }
  return p;
}
/** One picture from a file, `short` pixels on its short side. */
export const still = (m: Media, at: number, short: number) => once(`${m.path} ${at.toFixed(2)} ${short}`, () => call<string>("video_still", { media: fileOf(m), at, short }));
/** The pictures of a stretch of video, in order. */
export const strip = (m: Media, start: number, length: number, fps: number, short: number) => once(`${m.path} ${start.toFixed(3)} ${length.toFixed(3)} ${fps} ${short}`, () => call<string[]>("video_strip", { media: fileOf(m), start, length, fps, short }));
