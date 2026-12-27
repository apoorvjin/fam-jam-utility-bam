// Files made from a card: pictures, and PDFs to print (single, several per sheet, or folded).
import { canvasBytes } from "../canvas";
import { PAGE_SIZES, PdfDoc, type Page, type PageSize } from "../pdfkit/kit";
import { openPicture } from "../resume/photo";
import { cardFonts } from "./fonts";
import type { Fitted } from "./layout";
import { ratioOf, type Invite, type Photo } from "./model";
import { drawCard, UNIT, type CardOptions } from "./render";
import { mapLink, qrTarget, rsvpLink } from "./share";

/** 5 inches at 300 dots per inch: sharp in print and on any phone. */
const PRINT_WIDTH = 1500;
const chatWidth = (i: Invite) => (i.shape === "portrait" ? PRINT_WIDTH : 1080);

async function draw(i: Invite, width: number, o: CardOptions) {
  await cardFonts();
  const canvas = document.createElement("canvas");
  const fit = await drawCard(canvas, i, width, o);
  return { canvas, fit };
}

export async function cardPicture(i: Invite, countryCode: string, type: "png" | "jpg"): Promise<Uint8Array> {
  const { canvas } = await draw(i, chatWidth(i), { countryCode });
  return canvasBytes(canvas, type === "png" ? "image/png" : "image/jpeg", 0.93);
}
export async function cardBlob(i: Invite, countryCode: string): Promise<Blob> {
  return new Blob([(await cardPicture(i, countryCode, "png")) as BlobPart], { type: "image/png" });
}

/** Tapping the address, reply line or code in the PDF opens the map or chat. */
function addLinks(page: Page, i: Invite, countryCode: string, fit: Fitted, x: number, y: number, w: number) {
  if (i.kind !== "invite") return;
  const s = w / UNIT;
  for (const a of fit.areas) {
    const url = a.field === "venue" ? mapLink(i) : a.field === "rsvpName" ? rsvpLink(i, countryCode) : a.field === "qr" ? qrTarget(i, countryCode) : "";
    if (url) page.link(x + a.box.x * s, y + a.box.y * s, a.box.w * s, a.box.h * s, url);
  }
}

export type PrintLayout = "card" | "large" | "two" | "four" | "folded";

export async function printPdf(i: Invite, countryCode: string, layout: PrintLayout, paper: PageSize, title: string): Promise<Uint8Array> {
  const doc = await PdfDoc.create({ title });
  const jpg = async (c: HTMLCanvasElement) => doc.embedImage(await canvasBytes(c, "image/jpeg", 0.95), "jpg");
  const [pw, ph] = PAGE_SIZES[paper];

  if (layout === "folded") {
    // A landscape sheet folded down the middle. Outside: back on the left, front on the right.
    // The left halves stay white: it saves ink and leaves room to write.
    const W = ph; const H = pw; const half = W / 2;
    const o = { countryCode, ratio: H / half };
    const front = await draw(i, 1750, { ...o, part: "front" });
    const inside = await draw({ ...i, photo: null }, 1750, { ...o, part: "inside" });
    const outer = doc.addPage(W, H);
    outer.image(await jpg(front.canvas), half, 0, half, H);
    const inner = doc.addPage(W, H);
    inner.image(await jpg(inside.canvas), half, 0, half, H);
    addLinks(inner, i, countryCode, inside.fit, half, 0, half);
    return doc.save();
  }

  const { canvas, fit } = await draw(i, layout === "large" ? 2100 : PRINT_WIDTH, { countryCode });
  const image = await jpg(canvas);
  const ratio = ratioOf(i.shape);
  if (layout === "card") {
    const w = 360; // 5 inches
    const page = doc.addPage(w, w * ratio);
    page.image(image, 0, 0, w, w * ratio);
    addLinks(page, i, countryCode, fit, 0, 0, w);
    return doc.save();
  }
  const landscape = layout === "two";
  const [W, H] = landscape ? [ph, pw] : [pw, ph];
  const cols = layout === "large" ? 1 : 2;
  const rows = layout === "four" ? 2 : 1;
  const page = doc.addPage(W, H);
  const cw = W / cols; const ch = H / rows; const m = 20;
  let w = Math.min(cw - m * 2, (ch - m * 2) / ratio);
  if (layout === "two" && i.shape === "portrait") w = Math.min(w, 360); // true 5 × 7 inches
  const h = w * ratio;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = cw * c + (cw - w) / 2; const y = ch * r + (ch - h) / 2;
    page.image(image, x, y, w, h);
    if (layout !== "large") {
      const L = 9; const g = 4; const col: [number, number, number] = [0.45, 0.45, 0.45];
      for (const X of [x, x + w]) { page.line(X, y - g - L, X, y - g, 0.5, col); page.line(X, y + h + g, X, y + h + g + L, 0.5, col); }
      for (const Y of [y, y + h]) { page.line(x - g - L, Y, x - g, Y, 0.5, col); page.line(x + w + g, Y, x + w + g + L, Y, 0.5, col); }
    }
  }
  return doc.save();
}

/** A photo from disk, made small enough to keep with the invite (longest side 1600). */
export async function loadCardPhoto(path: string): Promise<Photo> {
  const bmp = await openPicture(path);
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bmp.width * s)); canvas.height = Math.max(1, Math.round(bmp.height * s));
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#ffffff"; c.fillRect(0, 0, canvas.width, canvas.height); c.imageSmoothingQuality = "high";
  c.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return { data: canvas.toDataURL("image/jpeg", 0.86), w: canvas.width, h: canvas.height, zoom: 1, panX: 0.5, panY: 0.35, frame: "design", size: 1 };
}
