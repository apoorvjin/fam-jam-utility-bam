// A video being made: the photos and clips it may use, the music, and what is shown when.
import { newId } from "../ids";
import type { FontId } from "../invites/model";

export type Moment = { start: number; end: number; peak: number; score: number; x: number; y: number; faces: number; sharp: number; light: number; motion: number; sound: number; look: string };
/** What the engine knows about a file (same names as in Rust). */
export type MediaFile = { path: string; kind: "photo" | "video"; width: number; height: number; duration: number; taken: string; hdr: "none" | "hlg" | "pq"; untagged: boolean; hasAudio: boolean };
export type Media = MediaFile & {
  id: string;
  /** JPEG copy of an iPhone photo, used instead of `path`. */
  copy?: string;
  /** Empty until it has been looked at. */
  moments: Moment[];
  /** Left out of suggestions. */
  off?: boolean;
  /** Could not be read. */
  broken?: boolean;
};

export type Shape = "9:16" | "4:5" | "1:1" | "16:9";
export const SHAPES: { id: Shape; label: string; hint: string; w: number; h: number }[] = [
  { id: "9:16", label: "Upright", hint: "Reels, Stories, WhatsApp status", w: 1080, h: 1920 },
  { id: "4:5", label: "Portrait", hint: "Instagram posts", w: 1080, h: 1350 },
  { id: "1:1", label: "Square", hint: "Posts and chats", w: 1080, h: 1080 },
  { id: "16:9", label: "Wide", hint: "TV, YouTube", w: 1920, h: 1080 },
];
export const shapeOf = (s: Shape) => SHAPES.find((x) => x.id === s) ?? SHAPES[0];
export const FPS = 30;

export type Song = { duration: number; bpm: number; beats: number[]; energy: number[]; strong: number; start: number; wave: number[] };
export type Music =
  | { kind: "none"; bpm: number }
  | { kind: "file"; path: string; name: string; song: Song; start: number; gain: number; /** Cut on every 2nd beat, or twice per beat. */ every: 0.5 | 1 | 2 }
  | { kind: "youtube"; link: string; video: string; title: string; by: string; length: number; taps: number[]; /** Seconds per beat and the time of one beat, worked out from the taps. */ gap: number; at: number; start: number };

export type Change = "cut" | "fade" | "slide" | "rise" | "zoom" | "flash";
export const CHANGES: { value: Change; label: string }[] = [
  { value: "cut", label: "Cut" }, { value: "fade", label: "Fade" }, { value: "slide", label: "Slide" }, { value: "rise", label: "Push up" }, { value: "zoom", label: "Zoom" }, { value: "flash", label: "Flash" },
];
export type Move = "none" | "in" | "out" | "left" | "right";
export const MOVES: { value: Move; label: string }[] = [
  { value: "none", label: "Still" }, { value: "in", label: "Move in" }, { value: "out", label: "Move out" }, { value: "left", label: "Drift left" }, { value: "right", label: "Drift right" },
];
export type Clip = {
  id: string;
  media: string;
  /** Seconds into the video where it begins. */
  from: number;
  /** How long it lasts, counted in beats. */
  beats: number;
  speed: number;
  /** What to keep in view (0–1), and how close. */
  x: number;
  y: number;
  zoom: number;
  /** Show the whole picture over a soft copy, instead of filling the frame. */
  whole: boolean;
  move: Move;
  /** Its own sound, 0–1. */
  sound: number;
  /** How it comes in. */
  change: Change;
};

export type Look = "plain" | "shadow" | "box" | "outline";
export type Entry = "none" | "fade" | "rise" | "pop";
export type Item = {
  id: string;
  kind: "text" | "sticker";
  /** The words, or the sticker's name. */
  text: string;
  font: Exclude<FontId, "design">;
  color: string;
  look: Look;
  /** Middle, as parts of the frame. */
  x: number;
  y: number;
  /** Height of the letters (or the sticker's width) as a part of the frame's width. */
  size: number;
  turn: number;
  /** First beat it shows on, and the beat it is gone by (null: stays to the end). */
  start: number;
  end: number | null;
  entry: Entry;
};

export type Pace = "calm" | "medium" | "fast";
export type Video = {
  id: string;
  name: string;
  updated: number;
  shape: Shape;
  media: Media[];
  music: Music;
  pace: Pace;
  seconds: number;
  /** A tiny zoom on every beat. */
  pulse: boolean;
  clips: Clip[];
  items: Item[];
  /** Arranged by hand since the last automatic arrangement. */
  touched: boolean;
};
export type VideosDoc = { version: 1; videos: Video[]; /** Folder last looked in. */ folder: string | null };
export const emptyVideos = (): VideosDoc => ({ version: 1, videos: [], folder: null });

export const newVideo = (more: Partial<Video> = {}): Video => ({
  id: newId(), name: "", updated: Date.now(), shape: "9:16", media: [], music: { kind: "none", bpm: 120 }, pace: "medium", seconds: 30, pulse: false, clips: [], items: [], touched: false, ...more,
});
export const newItem = (more: Partial<Item> = {}): Item => ({
  id: newId(), kind: "text", text: "Your words", font: "clean", color: "#ffffff", look: "shadow", x: 0.5, y: 0.5, size: 0.1, turn: 0, start: 0, end: null, entry: "fade", ...more,
});
export const title = (v: Video) => v.name.trim() || "Untitled video";
export const mediaOf = (v: Video, c: Clip) => v.media.find((m) => m.id === c.media);
/** What to hand the engine: the JPEG copy for iPhone photos, and none of the window's own notes. */
export const fileOf = (m: Media): MediaFile => ({ path: m.copy ?? m.path, kind: m.kind, width: m.width, height: m.height, duration: m.duration, taken: m.taken, hdr: m.hdr, untagged: m.untagged, hasAudio: m.hasAudio });
export const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
export const clock = (t: number, tenths = false) => {
  const r = tenths ? Math.round(t * 10) / 10 : Math.floor(t + 1e-6);
  const m = Math.floor(r / 60); const s = r - m * 60;
  return `${m}:${tenths ? s.toFixed(1).padStart(4, "0") : String(s).padStart(2, "0")}`;
};
/** "1:05.5", "65" or "1:05" in seconds; null if it isn't a time. */
export const parseClock = (s: string): number | null => {
  const m = s.trim().match(/^(?:(\d{1,3}):)?(\d{1,4}(?:\.\d+)?)$/);
  return m ? (m[1] ? +m[1] * 60 : 0) + +m[2] : null;
};
export { newId };
