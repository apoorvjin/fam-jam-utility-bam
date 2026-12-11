// Shared by tests that build and then read back PDFs.
import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { setFontLoader } from "../lib/pdfkit/fonts";

const root = join(__dirname, "..", "..");

/** Read the bundled fonts from disk instead of fetching them. */
export function useDiskFonts() {
  setFontLoader(async (url) => new Uint8Array(readFileSync(join(root, "src/assets/fonts", basename(url.split("?")[0])))));
}

export type PdfRead = {
  pages: number;
  /** Text of each page in the order it is stored in the file (what text extraction tools see). */
  text: string[];
  /** Words with their position, top-left origin. */
  items: { page: number; str: string; x: number; y: number; w: number; h: number; font: string }[];
  links: { page: number; url: string; rect: number[] }[];
  info: Record<string, any>;
  sizes: [number, number][];
};

export async function readPdf(bytes: Uint8Array): Promise<PdfRead> {
  const doc = await pdfjs.getDocument({ data: bytes.slice(), useSystemFonts: false, isEvalSupported: false, verbosity: 0 } as any).promise;
  const out: PdfRead = { pages: doc.numPages, text: [], items: [], links: [], info: {}, sizes: [] };
  const meta = await doc.getMetadata();
  out.info = (meta.info as Record<string, any>) ?? {};
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const [, , w, h] = page.view;
    out.sizes.push([w, h]);
    const tc = await page.getTextContent();
    let text = "";
    for (const it of tc.items as any[]) {
      if (!("str" in it)) continue;
      text += it.str + (it.hasEOL ? "\n" : "");
      out.items.push({ page: p, str: it.str, x: it.transform[4], y: h - it.transform[5], w: it.width, h: it.height, font: it.fontName });
    }
    out.text.push(text);
    for (const a of await page.getAnnotations()) if (a.subtype === "Link" && a.url) out.links.push({ page: p, url: a.url, rect: a.rect });
  }
  await (doc as any).destroy?.();
  return out;
}
