// Turning a drawn code into files: PNG, SVG and PDF (one code, or a sheet of many).
import { PdfDoc, PAGE_SIZES, hex, wrapLines, type Page, type PageSize } from "../pdfkit/kit";
import { drawCanvas, toSvg, type Colors, type Layout } from "./common";

export { toSvg };

/** PNG bytes; `px` is the width of the finished picture. */
export async function layoutPng(l: Layout, px: number, colors: Colors): Promise<Uint8Array> {
  const scale = Math.max(1, Math.round(px / l.width));
  const canvas = document.createElement("canvas");
  drawCanvas(canvas, l, scale, colors);
  const blob: Blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Could not make the picture."))), "image/png"));
  return new Uint8Array(await blob.arrayBuffer());
}

/** Draw a layout on a PDF page as vector shapes, `w` points wide, top-left at (x, y). Returns the height used. */
export function drawLayout(page: Page, l: Layout, x: number, y: number, w: number, colors: Colors): number {
  const k = w / l.width;
  if (colors.bg) page.rect(x, y, w, l.height * k, { fill: hex(colors.bg) });
  const fg = hex(colors.fg);
  for (const r of l.rects) page.rect(x + r.x * k, y + r.y * k, r.w * k, r.h * k, { fill: fg });
  for (const t of l.texts) {
    const s = { family: "sans" as const, style: "regular" as const, size: t.size * k, color: fg };
    const base = y + t.y * k;
    if (t.anchor === "middle") page.textCenter(t.text, x + t.x * k, base, s);
    else if (t.anchor === "end") page.textRight(t.text, x + t.x * k, base, s);
    else page.text(t.text, x + t.x * k, base, s);
  }
  return l.height * k;
}

export type SheetItem = { layout: Layout; label?: string };
export type SheetOptions = { paper: PageSize; /** code width in mm */ sizeMm: number; colors: Colors; title: string };

const MM = 72 / 25.4;

/** A printable sheet: as many codes per page as fit, each with its label, cut-friendly gaps. */
export async function codeSheetPdf(items: SheetItem[], o: SheetOptions): Promise<Uint8Array> {
  const doc = await PdfDoc.create({ title: o.title, subject: "Codes" });
  await doc.preload(["sans"]);
  const [pw, ph] = PAGE_SIZES[o.paper];
  const margin = 15 * MM;
  const gap = 5 * MM;
  const w = Math.min(o.sizeMm * MM, pw - margin * 2);
  const labelStyle = { family: "sans" as const, style: "regular" as const, size: 9, color: [0.1, 0.1, 0.1] as [number, number, number] };
  const cols = Math.max(1, Math.floor((pw - margin * 2 + gap) / (w + gap)));
  let page = doc.addPage(pw, ph);
  let col = 0;
  let y = margin;
  let rowH = 0;
  for (const it of items) {
    const h = w * (it.layout.height / it.layout.width);
    const lines = it.label ? wrapLines(doc, it.label, labelStyle, w) : [];
    const cellH = h + (lines.length ? 3 + lines.length * 11 : 0);
    if (col === 0 && y + cellH > ph - margin && y > margin) {
      page = doc.addPage(pw, ph);
      y = margin;
    }
    if (col > 0 && y + Math.max(rowH, cellH) > ph - margin) {
      page = doc.addPage(pw, ph);
      y = margin;
      col = 0;
      rowH = 0;
    }
    const x = margin + col * (w + gap);
    drawLayout(page, it.layout, x, y, w, o.colors);
    lines.forEach((ln, i) => page.text(ln, x, y + h + 3 + 9 + i * 11, labelStyle));
    rowH = Math.max(rowH, cellH);
    col++;
    if (col >= cols) {
      col = 0;
      y += rowH + gap;
      rowH = 0;
    }
  }
  return doc.save();
}

/** One code on a page of its own (centred), for a poster or sticker. */
export async function singleCodePdf(layout: Layout, o: { paper: PageSize; sizeMm: number; colors: Colors; title: string; heading?: string }): Promise<Uint8Array> {
  const doc = await PdfDoc.create({ title: o.title, subject: "Code" });
  await doc.preload(["sans"]);
  const [pw, ph] = PAGE_SIZES[o.paper];
  const w = Math.min(o.sizeMm * MM, pw - 60);
  const h = w * (layout.height / layout.width);
  const page = doc.addPage(pw, ph);
  const top = (ph - h) / 2 - (o.heading ? 20 : 0);
  if (o.heading) page.textCenter(o.heading, pw / 2, top - 18, { family: "sans", style: "bold", size: 22 });
  drawLayout(page, layout, (pw - w) / 2, top, w, o.colors);
  return doc.save();
}
