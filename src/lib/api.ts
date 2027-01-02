// Thin, typed wrappers around the desktop backend. When the UI runs in a plain
// browser (design preview), a small mock keeps every screen usable.
import { invoke, convertFileSrc } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

export const isDesktop = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export type Outcome = {
  summary: string;
  outputs: string[];
  before: number;
  after: number;
  details: any;
};

export type HistoryEntry = {
  id: string;
  tool: string;
  title: string;
  outputs: string[];
  before: number;
  after: number;
  at: number;
  profile: string;
};

export type PdfInfo = {
  pages: number;
  sizeBytes: number;
  encrypted: boolean;
  title?: string | null;
  firstPageSize?: [number, number] | null;
};

export type PhotoInfo = {
  width: number;
  height: number;
  sizeBytes: number;
  format: string;
  hasLocation: boolean;
  taken?: string | null;
  camera?: string | null;
  dpi?: number | null;
};

export type ProgressEvent = { id: number; fraction: number; message: string };
export type DoneEvent = {
  id: number;
  ok: boolean;
  cancelled: boolean;
  outcome?: Outcome;
  error?: string;
  needsPassword: boolean;
};

// ----------------------------------------------------------------- mock (browser preview only)
const mock = {
  history: [] as HistoryEntry[],
  nextId: 1,
  listeners: new Map<string, Set<(p: any) => void>>(),
  emit(name: string, payload: any) {
    this.listeners.get(name)?.forEach((cb) => cb(payload));
  },
};

function seedMock() {
  const now = Date.now();
  const mk = (tool: string, title: string, mins: number, before = 0, after = 0): HistoryEntry => ({
    id: `${now - mins}-${tool}`,
    tool,
    title,
    outputs: ["/Users/you/Documents/" + title.split("→").pop()?.trim()],
    before,
    after,
    at: now - mins * 60000,
    profile: "me",
  });
  mock.history = [
    mk("pdf.merge", "Merged 4 PDFs into Tax_2026 (merged).pdf", 14, 8_400_000, 8_100_000),
    mk("photo.resize", "Resized 12 photos", 38, 48_000_000, 6_200_000),
    mk("pdf.compress", "Compressed Lease.pdf → Lease (compressed).pdf (85% smaller)", 320, 8_100_000, 1_200_000),
    mk("photo.printSheet", "Print sheet with 6 copies → Aarav (print sheet).jpg", 60 * 26, 2_000_000, 1_400_000),
  ];
}
if (!isDesktop) seedMock();

async function mockInvoke(cmd: string, args: any): Promise<any> {
  switch (cmd) {
    case "get_history":
      return mock.history;
    case "load_prefs":
      return JSON.parse(localStorage.getItem("fjub-prefs") || "null");
    case "save_prefs":
      localStorage.setItem("fjub-prefs", JSON.stringify(args.prefs));
      return null;
    case "add_history":
      mock.history.unshift(args.entry);
      return null;
    case "clear_history":
      mock.history = [];
      return null;
    case "pdf_info":
      return { pages: 12, sizeBytes: 1_830_000, encrypted: false, firstPageSize: [595, 842] } satisfies PdfInfo;
    case "photo_info":
      return { width: 4032, height: 3024, sizeBytes: 3_400_000, format: "JPEG", hasLocation: true, taken: "2026-10-31 17:00:00", camera: "iPhone 17" } satisfies PhotoInfo;
    case "preview_rename":
      return (args.inputs as string[]).map((p, i) => ({ from: p, to: p.replace(/[^/\\]+$/, `${args.options.pattern.replace("{n}", String(i + 1).padStart(3, "0"))}.jpg`) }));
    case "run_tool": {
      const id = mock.nextId++;
      let f = 0;
      const timer = setInterval(() => {
        f += 0.2;
        mock.emit("job://progress", { id, fraction: Math.min(f, 1), message: "Working…" });
        if (f >= 1) {
          clearInterval(timer);
          mock.emit("job://done", {
            id,
            ok: true,
            cancelled: false,
            needsPassword: false,
            outcome: { summary: "Done (preview mode)", outputs: ["/Users/you/Documents/result.pdf"], before: 2_000_000, after: 600_000, details: null },
          });
        }
      }, 250);
      return id;
    }
    case "unique_path":
      return `${args.dir}/${args.base} (${args.tag}).${args.ext}`;
    default:
      return null;
  }
}

export async function call<T = any>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  return isDesktop ? invoke<T>(cmd, args) : mockInvoke(cmd, args ?? {});
}

export async function on<T>(event: string, cb: (payload: T) => void): Promise<UnlistenFn> {
  if (isDesktop) return listen<T>(event, (e) => cb(e.payload));
  if (!mock.listeners.has(event)) mock.listeners.set(event, new Set());
  mock.listeners.get(event)!.add(cb);
  return () => mock.listeners.get(event)?.delete(cb);
}

/** URL the window can load a local file from (images, PDFs for preview). */
export function fileUrl(path: string): string {
  return isDesktop ? convertFileSrc(path) : path;
}

export async function readFileBytes(path: string): Promise<Uint8Array> {
  const res = await fetch(fileUrl(path));
  if (!res.ok) throw new Error(`Could not read ${path}`);
  return new Uint8Array(await res.arrayBuffer());
}

export async function writeFileBytes(path: string, bytes: Uint8Array): Promise<string> {
  if (!isDesktop) return path;
  return invoke<string>("write_file", bytes, { headers: { "x-path": encodeURIComponent(path) } });
}

// ----------------------------------------------------------------- dialogs & OS
export const PHOTO_TYPES = ["jpg", "jpeg", "png", "webp", "heic", "heif", "bmp", "tif", "tiff", "gif"];
export const VIDEO_TYPES = ["mp4", "mov", "m4v", "avi", "mkv", "webm", "mts", "m2ts", "3gp", "3g2", "mpg", "mpeg", "wmv", "flv", "dv"];
export const SONG_TYPES = ["mp3", "m4a", "aac", "wav", "flac", "ogg", "opus", "aif", "aiff", "wma"];
const bothCases = (l: string[]) => [...l, ...l.map((x) => x.toUpperCase())];

export async function pickFiles(kind: "pdf" | "image" | "calendar" | "contacts" | "media" | "song" | "any", multiple = true): Promise<string[]> {
  if (!isDesktop) return [];
  const { open } = await import("@tauri-apps/plugin-dialog");
  const filters =
    kind === "pdf"
      ? [{ name: "PDF documents", extensions: ["pdf", "PDF"] }]
      : kind === "image"
        ? [{ name: "Photos", extensions: ["jpg", "jpeg", "png", "webp", "heic", "heif", "bmp", "tif", "tiff", "gif", "JPG", "JPEG", "PNG", "HEIC"] }]
        : kind === "calendar"
          ? [{ name: "Calendar files", extensions: ["ics", "ICS", "ical", "icalendar"] }]
          : kind === "contacts"
            ? [{ name: "Contacts (vCard or CSV)", extensions: ["vcf", "VCF", "csv", "CSV"] }]
            : kind === "media"
              ? [{ name: "Photos and videos", extensions: bothCases([...PHOTO_TYPES, ...VIDEO_TYPES]) }]
              : kind === "song"
                ? [{ name: "Music", extensions: bothCases(SONG_TYPES) }]
            : undefined;
  const res = await open({ multiple, directory: false, filters });
  if (!res) return [];
  return Array.isArray(res) ? res : [res];
}

/** "Save as" dialog. Returns the chosen path or null. */
export async function pickSavePath(defaultName: string, filter: { name: string; extensions: string[] }): Promise<string | null> {
  // Test hook: the end-to-end tests cannot click a native "Save as" window, so they name the file in advance.
  const preset = (window as unknown as { __fjubSavePath?: string }).__fjubSavePath;
  if (preset) {
    (window as unknown as { __fjubSavePath?: string }).__fjubSavePath = undefined;
    return preset;
  }
  if (!isDesktop) return `/Users/you/Documents/${defaultName}`;
  const { save } = await import("@tauri-apps/plugin-dialog");
  return (await save({ defaultPath: defaultName, filters: [filter] })) ?? null;
}

export async function pickFolder(): Promise<string | null> {
  if (!isDesktop) return "/Users/you/Documents";
  const { open } = await import("@tauri-apps/plugin-dialog");
  const res = await open({ directory: true, multiple: false });
  return typeof res === "string" ? res : null;
}

export async function openPath(path: string) {
  if (!isDesktop) return;
  const { openPath } = await import("@tauri-apps/plugin-opener");
  await openPath(path);
}

/** A web page, chat or e-mail, in the person's own browser or app. */
export async function openLink(url: string) {
  // Test hook: the end-to-end tests check the link instead of leaving the app.
  const seen = (window as unknown as { __fjubLinks?: string[] }).__fjubLinks;
  if (seen) { seen.push(url); return; }
  if (!isDesktop) { window.open(url, "_blank", "noopener"); return; }
  const { openUrl } = await import("@tauri-apps/plugin-opener");
  await openUrl(url);
}

export async function revealPath(path: string) {
  if (!isDesktop) return;
  const { revealItemInDir } = await import("@tauri-apps/plugin-opener");
  await revealItemInDir(path);
}

export async function confirmDialog(message: string, title = "Please confirm"): Promise<boolean> {
  if (!isDesktop) return window.confirm(message);
  const { ask } = await import("@tauri-apps/plugin-dialog");
  return ask(message, { title, kind: "warning" });
}

export function onFileDrop(cb: (paths: string[]) => void, onHover?: (hovering: boolean) => void): () => void {
  if (!isDesktop) return () => {};
  let unlisten: (() => void) | undefined;
  let cancelled = false;
  import("@tauri-apps/api/webview").then(({ getCurrentWebview }) =>
    getCurrentWebview()
      .onDragDropEvent((event) => {
        const p = event.payload;
        if (p.type === "enter" || p.type === "over") onHover?.(true);
        else if (p.type === "leave") onHover?.(false);
        else if (p.type === "drop") {
          onHover?.(false);
          if (p.paths.length) cb(p.paths);
        }
      })
      .then((u) => {
        if (cancelled) u();
        else unlisten = u;
      }),
  );
  return () => {
    cancelled = true;
    unlisten?.();
  };
}
