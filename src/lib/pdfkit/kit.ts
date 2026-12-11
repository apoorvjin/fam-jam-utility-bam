// A small layer over pdf-lib for documents we build ourselves (resumes, printable calendars).
// Coordinates are in points from the TOP-LEFT of the page, y growing downwards.
// Text is real, selectable, extractable text in an embedded font (so applicant-tracking
// systems read it correctly), laid out with the same measurements the PDF uses.
import fontkit from "@cantoo/fontkit";
import { PDFDocument, PDFName, PDFString, PDFArray, rgb, degrees, type PDFFont, type PDFImage, type PDFPage } from "@cantoo/pdf-lib";
import { FONT_METRICS, loadFont, type FamilyId, type Style } from "./fonts";

export type RGB = [number, number, number];
export const hex = (h: string): RGB => {
  const m = /^#?([0-9a-f]{6})$/i.exec(h.trim());
  if (!m) return [0, 0, 0];
  const n = parseInt(m[1], 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export const PAGE_SIZES = { a4: [595.28, 841.89], letter: [612, 792] } as const;
export type PageSize = keyof typeof PAGE_SIZES;

export type TextStyle = { family: FamilyId; style: Style; size: number; color?: RGB };

export type Meta = { title?: string; author?: string; subject?: string; keywords?: string[]; language?: string };

export class PdfDoc {
  private fonts = new Map<string, PDFFont>();
  private widths = new Map<string, number>();
  private constructor(readonly pdf: PDFDocument) {}

  static async create(meta: Meta = {}): Promise<PdfDoc> {
    const pdf = await PDFDocument.create({ updateMetadata: false });
    pdf.registerFontkit(fontkit);
    if (meta.title) pdf.setTitle(meta.title, { showInWindowTitleBar: true });
    if (meta.author) pdf.setAuthor(meta.author);
    if (meta.subject) pdf.setSubject(meta.subject);
    if (meta.keywords?.length) pdf.setKeywords(meta.keywords);
    pdf.setCreator("Fam Jam Utility Bam");
    pdf.setProducer("Fam Jam Utility Bam");
    pdf.setLanguage(meta.language ?? "en-US");
    const now = new Date();
    pdf.setCreationDate(now);
    pdf.setModificationDate(now);
    return new PdfDoc(pdf);
  }

  /** The font, embedded on first use (only the letters actually used are stored). */
  async font(family: FamilyId, style: Style): Promise<PDFFont> {
    const key = `${family}/${style}`;
    let f = this.fonts.get(key);
    if (!f) {
      // Ligatures off: "fi" must stay two letters so text can be searched and parsed.
      f = await this.pdf.embedFont(await loadFont(family, style), { subset: true, features: { liga: false, clig: false, dlig: false } });
      this.fonts.set(key, f);
    }
    return f;
  }

  /** Load every style of the families, so drawing and measuring can stay synchronous. */
  async preload(families: FamilyId[]) {
    for (const fam of families) for (const st of ["regular", "bold", "italic", "boldItalic"] as Style[]) await this.font(fam, st);
  }

  private get(family: FamilyId, style: Style): PDFFont {
    const f = this.fonts.get(`${family}/${style}`);
    if (!f) throw new Error(`Font ${family}/${style} was not loaded`);
    return f;
  }

  /** Width of text in points. */
  width(text: string, s: Pick<TextStyle, "family" | "style" | "size">): number {
    const key = `${s.family}/${s.style}/${s.size}/${text}`;
    let w = this.widths.get(key);
    if (w === undefined) {
      w = this.get(s.family, s.style).widthOfTextAtSize(text, s.size);
      if (this.widths.size > 20000) this.widths.clear();
      this.widths.set(key, w);
    }
    return w;
  }

  addPage(width: number, height: number): Page {
    return new Page(this, this.pdf.addPage([width, height]), width, height);
  }

  async embedImage(bytes: Uint8Array, type: "jpg" | "png"): Promise<PDFImage> {
    return type === "jpg" ? this.pdf.embedJpg(bytes) : this.pdf.embedPng(bytes);
  }

  save(): Promise<Uint8Array> {
    return this.pdf.save({ useObjectStreams: true });
  }

  /** @internal */ fontFor(family: FamilyId, style: Style) {
    return this.get(family, style);
  }
}

export class Page {
  constructor(readonly doc: PdfDoc, readonly page: PDFPage, readonly width: number, readonly height: number) {}

  /** Draw one line of text with its baseline at `baseline` (from the top). */
  text(text: string, x: number, baseline: number, s: TextStyle) {
    if (!text) return;
    this.page.drawText(text, { x, y: this.height - baseline, font: this.doc.fontFor(s.family, s.style), size: s.size, color: rgb(...(s.color ?? [0, 0, 0])) });
  }

  /** Draw text ending at `right`. */
  textRight(text: string, right: number, baseline: number, s: TextStyle) {
    this.text(text, right - this.doc.width(text, s), baseline, s);
  }

  textCenter(text: string, center: number, baseline: number, s: TextStyle) {
    this.text(text, center - this.doc.width(text, s) / 2, baseline, s);
  }

  line(x1: number, y1: number, x2: number, y2: number, thickness: number, color: RGB = [0, 0, 0], dash?: number[]) {
    this.page.drawLine({ start: { x: x1, y: this.height - y1 }, end: { x: x2, y: this.height - y2 }, thickness, color: rgb(...color), dashArray: dash });
  }

  rect(x: number, y: number, w: number, h: number, o: { fill?: RGB; stroke?: RGB; strokeWidth?: number; opacity?: number } = {}) {
    this.page.drawRectangle({
      x,
      y: this.height - y - h,
      width: w,
      height: h,
      color: o.fill ? rgb(...o.fill) : undefined,
      borderColor: o.stroke ? rgb(...o.stroke) : undefined,
      borderWidth: o.stroke ? (o.strokeWidth ?? 0.5) : 0,
      opacity: o.opacity,
    });
  }

  image(img: PDFImage, x: number, y: number, w: number, h: number) {
    this.page.drawImage(img, { x, y: this.height - y - h, width: w, height: h });
  }

  /** A clickable area that opens a web address or e-mail. */
  link(x: number, y: number, w: number, h: number, uri: string) {
    const ctx = this.doc.pdf.context;
    const annot = ctx.register(
      ctx.obj({
        Type: "Annot",
        Subtype: "Link",
        Rect: [x, this.height - y - h, x + w, this.height - y],
        Border: [0, 0, 0],
        A: { Type: "Action", S: "URI", URI: PDFString.of(uri) },
      }),
    );
    const key = PDFName.of("Annots");
    const existing = this.page.node.lookupMaybe(key, PDFArray);
    if (existing) existing.push(annot);
    else this.page.node.set(key, ctx.obj([annot]) as PDFArray);
  }

  /** @internal for rotated labels */
  rotated(text: string, x: number, baseline: number, s: TextStyle, angle: number) {
    this.page.drawText(text, { x, y: this.height - baseline, font: this.doc.fontFor(s.family, s.style), size: s.size, color: rgb(...(s.color ?? [0, 0, 0])), rotate: degrees(angle) });
  }
}

export const metrics = (family: FamilyId, size: number) => {
  const m = FONT_METRICS[family];
  return { ascent: m.ascent * size, descent: m.descent * size, cap: m.capHeight * size, x: m.xHeight * size };
};

// ----------------------------------------------------------------- line breaking

/** Split text into lines no wider than `max`. Long words (web addresses) break after / - _ . or, as a last resort, anywhere. */
export function wrapLines(doc: PdfDoc, text: string, s: Pick<TextStyle, "family" | "style" | "size">, max: number): string[] {
  const out: string[] = [];
  for (const para of text.replace(/\r\n?/g, "\n").split("\n")) {
    const words = para.split(/ +/).filter(Boolean);
    if (!words.length) {
      out.push("");
      continue;
    }
    let line = "";
    const push = () => {
      out.push(line);
      line = "";
    };
    for (const word of words) {
      const trial = line ? `${line} ${word}` : word;
      if (doc.width(trial, s) <= max) {
        line = trial;
        continue;
      }
      if (line) push();
      if (doc.width(word, s) <= max) {
        line = word;
        continue;
      }
      // A single word wider than the line.
      let rest = word;
      while (doc.width(rest, s) > max) {
        const cut = breakPoint(doc, rest, s, max);
        out.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      line = rest;
    }
    if (line) push();
  }
  return out;
}

function breakPoint(doc: PdfDoc, word: string, s: Pick<TextStyle, "family" | "style" | "size">, max: number): number {
  // Longest prefix that fits, then back up to a nicer place to break if there is one.
  let lo = 1;
  let hi = word.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (doc.width(word.slice(0, mid), s) <= max) lo = mid;
    else hi = mid - 1;
  }
  const fit = Math.max(1, lo);
  for (let i = fit; i > fit * 0.5; i--) if (/[/\-_.,;&?=]/.test(word[i - 1])) return i;
  return fit;
}
