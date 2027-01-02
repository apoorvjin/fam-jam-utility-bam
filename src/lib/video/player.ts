// Plays a video on the screen from small pictures, following the same list the finished one is made from.
import { fileUrl, readFileBytes } from "../api";
import { runJob, still, Stopped, strip } from "./engine";
import { clamp, FPS, shapeOf, type Media, type Video } from "./model";
import { layersAt, sceneOf, soundOf, usedOf, type Box, type Placed, type Scene } from "./plan";
import { drawItem } from "./titles";

const SHOW = 15;
const SHORT = 400;

/** A song playing outside the app's own sound (YouTube's player). */
export type Outside = { /** False when it couldn't start. */ working: boolean; play: (t: number) => void; pause: () => void; /** Where it is now, or null if it isn't playing yet. */ now: () => number | null };

type Shots = { from: number; images: HTMLImageElement[] };
const open = (path: string, cors: boolean) => new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); if (cors) i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => bad(new Error("picture")); i.src = fileUrl(path); });
const image = (path: string) => open(path, true).catch(() => open(path, false));

/** Same file, same stretch: same pictures. */
const shotKey = (p: Placed) => (p.media!.kind === "photo" ? `p ${p.media!.path}` : `v ${p.media!.path} ${p.clip.from.toFixed(3)} ${usedOf(p).toFixed(3)}`);

export class Player {
  scene: Scene = sceneOf({ shape: "9:16", clips: [], items: [], media: [], music: { kind: "none", bpm: 120 } } as unknown as Video);
  /** The picture on show. */
  n = 0;
  playing = false;
  /** Told when the picture, or whether it is playing, changes. */
  on(cb: () => void): () => void { this.told.add(cb); return () => { this.told.delete(cb); }; }
  private told = new Set<() => void>();
  private tell() { this.told.forEach((f) => f()); }
  onTrouble: (message: string) => void = () => {};
  outside: Outside | null = null;
  /** Play a click on every beat (useful when the song itself isn't there). */
  clicks = false;
  private shots = new Map<string, Shots | "wait" | "bad">();
  private canvas: HTMLCanvasElement | null = null;
  private tiny = document.createElement("canvas");
  private raf = 0;
  private dirty = false;
  private audio: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private sound: { key: string; buffer: AudioBuffer | null } = { key: "", buffer: null };
  private mixing: AbortController | null = null;
  private clock = { at: 0, n: 0 };
  private clicked = -1;
  private gone = false;

  attach(c: HTMLCanvasElement | null) { this.canvas = c; this.redraw(); }

  show(v: Video) {
    const { w, h } = shapeOf(v.shape); const boxes: Record<string, Box> = {};
    for (const i of v.items) boxes[i.id] = drawItem(i, w, h).box;
    const before = this.playing ? JSON.stringify(soundOf(this.scene)) + this.scene.frames : "";
    this.scene = sceneOf(v, boxes);
    this.n = clamp(this.n, 0, Math.max(0, this.scene.frames - 1));
    // Changed while playing: carry on from here with the new sound.
    if (this.playing && before !== JSON.stringify(soundOf(this.scene)) + this.scene.frames) { this.pause(); }
    this.fetch();
    this.redraw();
    this.tell();
  }

  /** Get the pictures of every clip, starting with the one on show. */
  private fetch() {
    const need = new Map<string, Placed>();
    for (const p of this.scene.placed) if (p.media && !p.media.broken) need.set(shotKey(p), p);
    for (const k of this.shots.keys()) if (!need.has(k) && this.shots.size > 60) this.shots.delete(k);
    const now = [...need].sort(([, a], [, b]) => Math.abs(a.first - this.n) - Math.abs(b.first - this.n));
    // The newest request is served first, so ask for the nearest last.
    for (const [k, p] of now.reverse()) {
      if (this.shots.has(k)) continue;
      this.shots.set(k, "wait");
      this.load(p.media!, p).then((s) => { this.shots.set(k, s); this.redraw(); this.tell(); }).catch(() => { this.shots.set(k, "bad"); this.tell(); });
    }
  }
  private async load(m: Media, p: Placed): Promise<Shots> {
    if (m.kind === "photo") return { from: 0, images: [await image(await still(m, 0, 720))] };
    const from = p.clip.from; const list = await strip(m, from, usedOf(p) + 0.1, SHOW, SHORT);
    return { from, images: await Promise.all(list.map(image)) };
  }

  /** How much is still being prepared. */
  get waiting() { let n = 0; for (const p of this.scene.placed) if (p.media && this.shots.get(shotKey(p)) === "wait") n++; return n; }

  private picture(s: number, f: number): HTMLImageElement | null {
    const p = this.scene.placed[s];
    const shots = p?.media ? this.shots.get(shotKey(p)) : undefined;
    if (!shots || typeof shots === "string") return null;
    return shots.images[clamp(Math.floor((f / FPS) * p.clip.speed * SHOW + 0.01), 0, shots.images.length - 1)] ?? null;
  }

  redraw() {
    if (this.dirty) return;
    this.dirty = true;
    requestAnimationFrame(() => { this.dirty = false; if (!this.gone) this.draw(); });
  }

  /** Draw picture `n` the way the engine will. */
  private draw() {
    const el = this.canvas; const c = el?.getContext("2d");
    if (!el || !c) return;
    const W = el.width; const H = el.height; const s = this.scene;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = "#000000"; c.fillRect(0, 0, W, H);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
    const full = shapeOf(s.v.shape);
    for (const l of s.frames ? layersAt(s, this.n) : []) {
      if ("k" in l) { c.globalAlpha = l.a; c.fillStyle = `rgb(${l.k.join(",")})`; c.fillRect(0, 0, W, H); continue; }
      if ("o" in l && !this.playing) {
        // While paused, a title is shown in full and in its place, not half-way through coming in.
        const i = s.v.items[l.o]; const d = drawItem(i, full.w, full.h);
        c.globalAlpha = 1; c.drawImage(d.canvas, (i.x - d.box.w / 2) * W, (i.y - d.box.h / 2) * H, d.box.w * W, d.box.h * H);
        continue;
      }
      c.globalAlpha = l.a;
      const [x, y, w, h] = [l.d[0] * W, l.d[1] * H, l.d[2] * W, l.d[3] * H];
      if ("o" in l) { c.drawImage(drawItem(s.v.items[l.o], full.w, full.h).canvas, x, y, w, h); continue; }
      const img = this.picture(l.s, l.f);
      if (!img) { c.fillStyle = "#1b1b22"; c.fillRect(x, y, w, h); continue; }
      const iw = img.naturalWidth; const ih = img.naturalHeight;
      const part: [number, number, number, number] = [l.c[0] * iw, l.c[1] * ih, Math.max(1, l.c[2] * iw), Math.max(1, l.c[3] * ih)];
      if (l.b) {
        const t = this.tiny; t.width = W > H ? 24 : 14; t.height = W > H ? 14 : 24;
        const k = t.getContext("2d")!; k.imageSmoothingQuality = "high"; k.drawImage(img, ...part, 0, 0, t.width, t.height);
        k.fillStyle = "rgba(0,0,0,0.3)"; k.fillRect(0, 0, t.width, t.height);
        c.drawImage(t, 0, 0, t.width, t.height, x, y, w, h);
      } else c.drawImage(img, ...part, x, y, w, h);
    }
    c.globalAlpha = 1;
  }

  get seconds() { return this.scene.frames / FPS; }

  seek(n: number) {
    const was = this.playing;
    if (was) this.pause();
    this.n = clamp(Math.round(n), 0, Math.max(0, this.scene.frames - 1));
    this.redraw(); this.tell();
    if (was) this.play();
  }

  async play() {
    if (this.playing || !this.scene.frames) return;
    if (this.n >= this.scene.frames - 2) this.n = 0;
    this.playing = true; this.tell();
    try {
      this.audio ??= new AudioContext();
      await this.audio.resume();
      const buffer = await this.mix();
      if (!this.playing || this.gone) return;
      const t = this.n / FPS;
      if (buffer) {
        const src = this.audio.createBufferSource();
        src.buffer = buffer; src.connect(this.audio.destination); src.start(0, t);
        this.source = src;
      }
      const m = this.scene.v.music;
      if (m.kind === "youtube" && this.outside?.working) this.outside.play(m.start + t);
    } catch (e: any) {
      if (e instanceof Stopped) { this.playing = false; this.tell(); return; }
      // Without sound the pictures can still be watched.
      this.onTrouble(`The preview has no sound: ${e?.message ?? e}`);
    }
    if (!this.playing || this.gone) return;
    this.clock = { at: performance.now(), n: this.n };
    this.clicked = -1;
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.tick);
  }

  /** The song and clips mixed the way they will be in the finished video. */
  private async mix(): Promise<AudioBuffer | null> {
    const s = soundOf(this.scene);
    if (!s.music && !s.clips.length) return null;
    const key = JSON.stringify(s) + this.seconds;
    if (this.sound.key === key) return this.sound.buffer;
    this.mixing?.abort(); this.mixing = new AbortController();
    const path = await runJob<string>("video.sound", { sound: s, total: this.seconds }, { signal: this.mixing.signal });
    const bytes = await readFileBytes(path);
    const buffer = await this.audio!.decodeAudioData(bytes.buffer as ArrayBuffer);
    this.sound = { key, buffer };
    return buffer;
  }

  private tick = (now: number) => {
    if (!this.playing) return;
    let t = this.clock.n / FPS + (now - this.clock.at) / 1000;
    const m = this.scene.v.music;
    if (m.kind === "youtube" && this.outside?.working) {
      // The pictures follow the song: wait while it loads, and catch up gently if it drifts.
      const s = this.outside.now();
      if (s === null) { this.clock = { at: now, n: this.n }; t = this.n / FPS; }
      else { const off = s - m.start - t; if (Math.abs(off) > 0.04) { t += Math.abs(off) > 0.5 ? off : off * 0.2; this.clock = { at: now, n: t * FPS }; } }
    }
    const n = Math.max(0, Math.floor(t * FPS + 0.001));
    if (this.clicks) this.click(t);
    if (n >= this.scene.frames) { this.pause(); this.n = Math.max(0, this.scene.frames - 1); this.draw(); this.tell(); return; }
    if (n !== this.n) { this.n = n; this.draw(); this.tell(); }
    this.raf = requestAnimationFrame(this.tick);
  };

  private click(t: number) {
    const a = this.audio; if (!a) return;
    const b = this.scene.g.times.findIndex((x) => x > t + 0.03);
    if (b < 1 || b === this.clicked) return;
    const wait = this.scene.g.times[b] - t;
    if (wait > 0.12) return;
    this.clicked = b;
    const o = a.createOscillator(); const g = a.createGain(); const at = a.currentTime + wait;
    o.frequency.value = b % 4 === this.scene.g.strong % 4 ? 1500 : 1000;
    g.gain.setValueAtTime(0.25, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
    o.connect(g).connect(a.destination); o.start(at); o.stop(at + 0.06);
  }

  /** `keepSong` stops the pictures but lets YouTube's player carry on. */
  pause(keepSong = false) {
    const was = this.playing;
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.mixing?.abort(); this.mixing = null;
    try { this.source?.stop(); } catch { /* not started yet */ }
    this.source = null;
    if (was) { if (!keepSong) this.outside?.pause(); this.redraw(); this.tell(); }
  }

  open() { this.gone = false; }
  close() { this.pause(); this.gone = true; this.canvas = null; this.audio?.close().catch(() => {}); this.audio = null; this.shots.clear(); }
}
