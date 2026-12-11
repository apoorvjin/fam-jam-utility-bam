import qrcode from "qrcode-generator";
import { CodeError, type Layout, type Rect } from "./common";

// Non-English letters and symbols (₹, é, 日本) are stored as UTF-8.
const utf8 = new TextEncoder();
qrcode.stringToBytes = (s: string) => Array.from(utf8.encode(s));

export type Ecc = "L" | "M" | "Q" | "H";
export const ECC_CHOICES: { value: Ecc; label: string; hint: string }[] = [
  { value: "L", label: "Low", hint: "Smallest code, for clean screens and prints" },
  { value: "M", label: "Medium", hint: "Good for most uses" },
  { value: "Q", label: "High", hint: "Survives small scratches and smudges" },
  { value: "H", label: "Highest", hint: "Survives a lot of damage; the largest code" },
];

export type Matrix = { size: number; version: number; dark: (x: number, y: number) => boolean };

/** The smallest QR code that holds `text` (numbers and capitals use less space). */
export function qrMatrix(text: string, ecc: Ecc = "M"): Matrix {
  if (!text) throw new CodeError("Type something to make a code.");
  const mode = /^[0-9]+$/.test(text) ? "Numeric" : /^[0-9A-Z $%*+\-./:]+$/.test(text) ? "Alphanumeric" : "Byte";
  const qr = qrcode(0, ecc);
  qr.addData(text, mode);
  try {
    qr.make();
  } catch {
    throw new CodeError("That is too much for one QR code. Shorten it, or choose a lower error-correction level.");
  }
  const size = qr.getModuleCount();
  const cells = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) cells[y * size + x] = qr.isDark(y, x) ? 1 : 0;
  return { size, version: (size - 17) / 4, dark: (x, y) => cells[y * size + x] === 1 };
}

/** Bars of a QR code, in module units, with horizontal runs joined. `quiet` = blank border in modules (4 is the standard). */
export function qrLayout(m: Matrix, quiet = 4, caption?: { text: string; size: number }): Layout {
  const rects: Rect[] = [];
  for (let y = 0; y < m.size; y++) {
    let x = 0;
    while (x < m.size) {
      if (!m.dark(x, y)) {
        x++;
        continue;
      }
      const start = x;
      while (x < m.size && m.dark(x, y)) x++;
      rects.push({ x: quiet + start, y: quiet + y, w: x - start, h: 1 });
    }
  }
  const width = m.size + quiet * 2;
  const capH = caption ? caption.size * 1.6 : 0;
  return {
    width,
    height: width + capH,
    rects,
    texts: caption ? [{ text: caption.text, x: width / 2, y: width + caption.size * 1.05, size: caption.size, anchor: "middle" }] : [],
  };
}
