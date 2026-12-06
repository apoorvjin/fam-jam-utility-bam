import { call, readFileBytes, writeFileBytes, type PdfInfo, type PhotoInfo } from "./api";
import { ext, fileName } from "./format";
import { newId } from "./store";

export type FileKind = "pdf" | "image" | "other";

export type FileItem = {
  id: string;
  /** Path the tools work with (a converted JPEG for iPhone HEIC photos). */
  path: string;
  /** What the person picked (shown in the list). */
  name: string;
  original: string;
  kind: FileKind;
  size: number;
  pages?: number;
  encrypted?: boolean;
  password?: string;
  width?: number;
  height?: number;
  hasLocation?: boolean;
  /** Optional page selection for PDFs ("1-3, 7"). */
  pageSpec?: string;
  error?: string;
};

const IMAGE_EXT = ["jpg", "jpeg", "png", "webp", "heic", "heif", "bmp", "tif", "tiff", "gif"];

export function kindOf(path: string): FileKind {
  const e = ext(path);
  if (e === "pdf") return "pdf";
  if (IMAGE_EXT.includes(e)) return "image";
  return "other";
}

export function isHeic(path: string) {
  return ["heic", "heif"].includes(ext(path));
}

/** Can the window show this image directly? (TIFF needs a backend thumbnail.) */
export function webviewCanShow(path: string) {
  return ["jpg", "jpeg", "png", "webp", "gif", "bmp"].includes(ext(path));
}

/** Converted iPhone photo → the folder of the original, so results land next to the original. */
export const convertedFrom = new Map<string, string>();

async function convertHeic(path: string): Promise<string> {
  const { heicTo } = await import("heic-to/csp");
  const data = await readFileBytes(path);
  const jpeg = await heicTo({ blob: new Blob([data as BlobPart]), type: "image/jpeg", quality: 0.95 });
  const target = await call<string>("temp_path", { name: fileName(path).replace(/\.[^.]+$/, "") });
  await writeFileBytes(target, new Uint8Array(await jpeg.arrayBuffer()));
  convertedFrom.set(target, path);
  return target;
}

export async function makeItem(path: string): Promise<FileItem> {
  const kind = kindOf(path);
  const item: FileItem = { id: newId(), path, original: path, name: fileName(path), kind, size: 0 };
  try {
    if (kind === "pdf") {
      const info = await call<PdfInfo>("pdf_info", { path, password: null });
      Object.assign(item, { pages: info.pages, encrypted: info.encrypted, size: info.sizeBytes });
    } else if (kind === "image") {
      if (isHeic(path)) item.path = await convertHeic(path);
      const info = await call<PhotoInfo>("photo_info", { path: item.path });
      Object.assign(item, { width: info.width, height: info.height, size: info.sizeBytes, hasLocation: info.hasLocation });
      if (isHeic(path)) item.size = (await call<number>("file_size", { path })) || item.size;
    }
  } catch (e: any) {
    item.error = String(e?.message ?? e);
  }
  return item;
}

export async function makeItems(paths: string[], accept: FileKind[]): Promise<{ items: FileItem[]; rejected: string[] }> {
  const rejected = paths.filter((p) => !accept.includes(kindOf(p)));
  const ok = paths.filter((p) => accept.includes(kindOf(p)));
  const items = await Promise.all(ok.map(makeItem));
  return { items, rejected: rejected.map(fileName) };
}

/** Re-check a locked PDF with the password the person typed. */
export async function unlockItem(item: FileItem, password: string): Promise<FileItem> {
  const info = await call<PdfInfo>("pdf_info", { path: item.path, password });
  if (info.encrypted || info.pages === 0) throw new Error("That password is not correct");
  return { ...item, password, pages: info.pages, encrypted: true };
}

export function pdfInput(item: FileItem) {
  return { path: item.path, password: item.password ?? null, pages: item.pageSpec?.trim() || null };
}
