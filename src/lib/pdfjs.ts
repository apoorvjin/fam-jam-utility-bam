// PDF previews and PDF → image, rendered locally with pdf.js.
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { readFileBytes } from "./api";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

type Doc = pdfjs.PDFDocumentProxy;
const docs = new Map<string, Promise<Doc>>();
const thumbs = new Map<string, Promise<string>>();

export class PdfPasswordError extends Error {}

export function loadPdf(path: string, password?: string): Promise<Doc> {
  const key = `${path}\u0000${password ?? ""}`;
  let p = docs.get(key);
  if (!p) {
    p = readFileBytes(path).then((data) =>
      pdfjs
        .getDocument({ data, password: password || undefined })
        .promise.catch((e: any) => {
          if (e?.name === "PasswordException") throw new PdfPasswordError("This PDF needs a password");
          throw e;
        }),
    );
    p.catch(() => docs.delete(key));
    docs.set(key, p);
  }
  return p;
}

export async function renderPage(doc: Doc, pageNo: number, scale: number, rotate = 0): Promise<HTMLCanvasElement> {
  const page = await doc.getPage(pageNo);
  const viewport = page.getViewport({ scale, rotation: (page.rotate + rotate) % 360 });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  return canvas;
}

/** Small preview image of one page as a data URL (cached). */
export function pageThumb(path: string, pageNo = 1, width = 220, password?: string): Promise<string> {
  const key = `${path}|${pageNo}|${width}|${password ?? ""}`;
  let p = thumbs.get(key);
  if (!p) {
    p = (async () => {
      const doc = await loadPdf(path, password);
      const page = await doc.getPage(pageNo);
      const base = page.getViewport({ scale: 1 });
      const canvas = await renderPage(doc, pageNo, width / base.width);
      return canvas.toDataURL("image/jpeg", 0.8);
    })();
    p.catch(() => thumbs.delete(key));
    thumbs.set(key, p);
  }
  return p;
}

export async function canvasBytes(canvas: HTMLCanvasElement, type: "image/png" | "image/jpeg", quality = 0.92): Promise<Uint8Array> {
  const blob: Blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create image"))), type, quality),
  );
  return new Uint8Array(await blob.arrayBuffer());
}
