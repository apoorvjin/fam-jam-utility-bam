// One-dimensional barcodes: Code 128, Code 39, EAN-13, EAN-8, UPC-A, ISBN, Interleaved 2 of 5 and Codabar.
// Each encoder returns the pattern as dark/light modules; layout and drawing are shared.
import { CodeError, type Layout, type Rect, type TextItem } from "./common";

export type BarcodeType = "code128" | "code39" | "ean13" | "ean8" | "upca" | "isbn" | "itf" | "codabar";

export const BARCODE_TYPES: { id: BarcodeType; label: string; blurb: string; example: string; hint: string }[] = [
  { id: "code128", label: "Code 128", blurb: "Labels, boxes, inventory: any keyboard characters", example: "PANTRY-0042", hint: "Letters, numbers and keyboard symbols (no accents)." },
  { id: "code39", label: "Code 39", blurb: "Libraries, ID cards, simple labels", example: "FAMJAM 2026", hint: "Capital letters, numbers, space and - . $ / + %" },
  { id: "ean13", label: "EAN-13", blurb: "Shop products (world)", example: "5901234123457", hint: "12 digits (the last digit is added for you) or 13 digits to check." },
  { id: "upca", label: "UPC-A", blurb: "Shop products (US, Canada)", example: "036000291452", hint: "11 digits (the last digit is added for you) or 12 digits to check." },
  { id: "ean8", label: "EAN-8", blurb: "Small products", example: "96385074", hint: "7 digits (the last digit is added for you) or 8 digits to check." },
  { id: "isbn", label: "Book (ISBN)", blurb: "Books: ISBN-10 or ISBN-13", example: "978-0-306-40615-7", hint: "Hyphens are fine. An ISBN-10 is converted to ISBN-13." },
  { id: "itf", label: "ITF (2 of 5)", blurb: "Cartons and warehouses", example: "12345670", hint: "Digits only, an even number of them." },
  { id: "codabar", label: "Codabar", blurb: "Libraries, blood banks, old systems", example: "A40156B", hint: "Digits and - $ : / . +, starting and ending with A, B, C or D." },
];

export type Barcode = {
  type: BarcodeType;
  /** true = bar, false = space; one entry per narrow module. */
  modules: boolean[];
  /** What is printed under the bars. */
  text: string;
  /** EAN/UPC: where the digit groups sit. */
  ean?: {
    /** Digit printed to the left of the bars (EAN-13 and UPC-A). */
    first?: string;
    /** Digit printed to the right of the bars (UPC-A). */
    last?: string;
    left: string;
    right: string;
    /** Module ranges the left and right digit groups sit under. */
    leftRegion: [number, number];
    rightRegion: [number, number];
    /** Bars that reach down between the digits. */
    guards: [number, number][];
  };
};

const bits = (s: string) => [...s].map((c) => c === "1");
const widths = (pattern: string, wide: number, startsWithBar = true): boolean[] => {
  const out: boolean[] = [];
  let bar = startsWithBar;
  for (const ch of pattern) {
    const w = /[nN0]/.test(ch) ? 1 : /[wW1]/.test(ch) ? wide : Number(ch);
    for (let i = 0; i < w; i++) out.push(bar);
    bar = !bar;
  }
  return out;
};

// ----------------------------------------------------------------- Code 128

const C128 = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213", "221312", "231212", "112232", "122132", "122231", "113222",
  "123122", "123221", "223211", "221132", "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211", "212123", "212321",
  "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313", "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121",
  "313121", "211331", "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111", "314111", "221411", "431111", "111224",
  "111422", "121124", "121421", "141122", "141221", "112214", "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141", "214121", "412121", "111143", "111341", "131141", "114113",
  "114311", "411113", "411311", "113141", "114131", "311141", "411131", "211412", "211214", "211232", "2331112",
];
const START = { A: 103, B: 104, C: 105 } as const;
const STOP = 106;
const SWITCH = { A: 101, B: 100, C: 99 } as const;
type Set128 = "A" | "B" | "C";

/** The fewest symbols that spell `text`, choosing between sets A, B and C (digit pairs). */
export function code128Symbols(text: string): number[] {
  const n = text.length;
  const codes = [...text].map((c) => c.charCodeAt(0));
  const canA = (c: number) => c < 96;
  const canB = (c: number) => c >= 32 && c < 128;
  const INF = 1e9;
  const sets: Set128[] = ["A", "B", "C"];
  const cost: Record<Set128, number>[] = Array.from({ length: n + 1 }, () => ({ A: INF, B: INF, C: INF }));
  const from: Record<Set128, { i: number; s: Set128; sym: number[] } | null>[] = Array.from({ length: n + 1 }, () => ({ A: null, B: null, C: null }));
  for (const s of sets) cost[0][s] = 1; // the start symbol
  for (let i = 0; i <= n; i++) {
    // Switching set at this position costs one symbol.
    for (const s of sets) {
      for (const t of sets) {
        if (s !== t && cost[i][s] + 1 < cost[i][t] && !(i === 0)) {
          cost[i][t] = cost[i][s] + 1;
          from[i][t] = { i, s, sym: [SWITCH[t]] };
        }
      }
    }
    if (i === n) break;
    const c = codes[i];
    if (canA(c) && cost[i].A + 1 < cost[i + 1].A) {
      cost[i + 1].A = cost[i].A + 1;
      from[i + 1].A = { i, s: "A", sym: [c < 32 ? c + 64 : c - 32] };
    }
    if (canB(c) && cost[i].B + 1 < cost[i + 1].B) {
      cost[i + 1].B = cost[i].B + 1;
      from[i + 1].B = { i, s: "B", sym: [c - 32] };
    }
    if (i + 1 < n && c >= 48 && c <= 57 && codes[i + 1] >= 48 && codes[i + 1] <= 57 && cost[i].C + 1 < cost[i + 2].C) {
      cost[i + 2].C = cost[i].C + 1;
      from[i + 2].C = { i, s: "C", sym: [(c - 48) * 10 + (codes[i + 1] - 48)] };
    }
  }
  const end = sets.reduce((a, b) => (cost[n][a] <= cost[n][b] ? a : b));
  const out: number[] = [];
  let at: { i: number; s: Set128 } = { i: n, s: end };
  while (true) {
    const step = from[at.i][at.s];
    if (!step) break;
    out.unshift(...step.sym);
    at = { i: step.i, s: step.s };
  }
  // `at` is now position 0 in the set the text starts in.
  const first = (at.s) as Set128;
  return [START[first], ...out];
}

function code128(input: string): Barcode {
  if (!input) throw new CodeError("Type what the barcode should say.");
  for (const ch of input) {
    if (ch.charCodeAt(0) > 127) throw new CodeError(`Code 128 can't hold “${ch}”. It takes standard keyboard characters only. Use a QR code for accents, ₹ or other languages.`);
  }
  const symbols = code128Symbols(input);
  let sum = symbols[0];
  symbols.slice(1).forEach((v, i) => (sum += v * (i + 1)));
  const all = [...symbols, sum % 103, STOP];
  const modules = all.flatMap((v) => widths(C128[v], 1));
  return { type: "code128", modules, text: input.replace(/[\x00-\x1f\x7f]/g, " ") };
}

// ----------------------------------------------------------------- Code 39

const C39: Record<string, string> = {
  "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn", "4": "nnnwwnnnw", "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw", "8": "wnnwnnwnn", "9": "nnwwnnwnn",
  A: "wnnnnwnnw", B: "nnwnnwnnw", C: "wnwnnwnnn", D: "nnnnwwnnw", E: "wnnnwwnnn", F: "nnwnwwnnn", G: "nnnnnwwnw", H: "wnnnnwwnn", I: "nnwnnwwnn", J: "nnnnwwwnn",
  K: "wnnnnnnww", L: "nnwnnnnww", M: "wnwnnnnwn", N: "nnnnwnnww", O: "wnnnwnnwn", P: "nnwnwnnwn", Q: "nnnnnnwww", R: "wnnnnnwwn", S: "nnwnnnwwn", T: "nnnnwnwwn",
  U: "wwnnnnnnw", V: "nwwnnnnnw", W: "wwwnnnnnn", X: "nwnnwnnnw", Y: "wwnnwnnnn", Z: "nwwnwnnnn",
  "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn", "*": "nwnnwnwnn", $: "nwnwnwnnn", "/": "nwnwnnnwn", "+": "nwnnnwnwn", "%": "nnnwnwnwn",
};

function code39(input: string): Barcode {
  const text = input.toUpperCase();
  if (!text) throw new CodeError("Type what the barcode should say.");
  for (const ch of text) {
    if (ch === "*" || !(ch in C39)) throw new CodeError(`Code 39 can't hold “${ch}”. It takes capital letters, numbers, space and - . $ / + % only. Code 128 takes lower-case letters too.`);
  }
  const modules: boolean[] = [];
  [..."*" + text + "*"].forEach((ch, i) => {
    if (i > 0) modules.push(false); // gap between characters
    modules.push(...widths(C39[ch], 3));
  });
  return { type: "code39", modules, text };
}

// ----------------------------------------------------------------- EAN / UPC / ISBN

const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const G = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"];
const R = ["1110010", "1100110", "1101100", "1000010", "1011100", "1001110", "1010000", "1000100", "1001000", "1110100"];
const PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

/** The check digit for the digits before it (EAN and UPC share one rule). */
export function checkDigit(digits: string): number {
  let sum = 0;
  [...digits].reverse().forEach((d, i) => (sum += Number(d) * (i % 2 === 0 ? 3 : 1)));
  return (10 - (sum % 10)) % 10;
}

function digitsOnly(input: string, label: string): string {
  const d = input.replace(/[\s-]/g, "");
  if (!/^\d+$/.test(d)) throw new CodeError(`${label} takes digits only.`);
  return d;
}

/** Add the check digit to `body`, or verify it when the full number is given. */
function withCheck(input: string, bodyLen: number, label: string): string {
  const d = digitsOnly(input, label);
  if (d.length === bodyLen) return d + checkDigit(d);
  if (d.length === bodyLen + 1) {
    const want = checkDigit(d.slice(0, bodyLen));
    if (Number(d[bodyLen]) !== want) throw new CodeError(`The last digit of that ${label} number should be ${want}, not ${d[bodyLen]}. Type it without the last digit and it will be added for you.`);
    return d;
  }
  throw new CodeError(`${label} takes ${bodyLen} digits (the check digit is added) or ${bodyLen + 1} digits; you typed ${d.length}.`);
}

function ean13(input: string, type: BarcodeType = "ean13", text?: string): Barcode {
  const d = withCheck(input, 12, "EAN-13");
  const parity = PARITY[Number(d[0])];
  const left = [...d.slice(1, 7)].map((c, i) => (parity[i] === "L" ? L : G)[Number(c)]).join("");
  const right = [...d.slice(7)].map((c) => R[Number(c)]).join("");
  const modules = bits("101" + left + "01010" + right + "101");
  return { type, modules, text: text ?? d, ean: { first: d[0], left: d.slice(1, 7), right: d.slice(7), leftRegion: [3, 45], rightRegion: [50, 92], guards: [[0, 3], [45, 50], [92, 95]] } };
}

function upca(input: string): Barcode {
  const d = withCheck(input, 11, "UPC-A");
  const left = [...d.slice(0, 6)].map((c) => L[Number(c)]).join("");
  const right = [...d.slice(6)].map((c) => R[Number(c)]).join("");
  const modules = bits("101" + left + "01010" + right + "101");
  return { type: "upca", modules, text: d, ean: { first: d[0], left: d.slice(1, 6), right: d.slice(6, 11), last: d[11], leftRegion: [10, 45], rightRegion: [50, 85], guards: [[0, 10], [45, 50], [85, 95]] } };
}

function ean8(input: string): Barcode {
  const d = withCheck(input, 7, "EAN-8");
  const left = [...d.slice(0, 4)].map((c) => L[Number(c)]).join("");
  const right = [...d.slice(4)].map((c) => R[Number(c)]).join("");
  const modules = bits("101" + left + "01010" + right + "101");
  return { type: "ean8", modules, text: d, ean: { left: d.slice(0, 4), right: d.slice(4), leftRegion: [3, 31], rightRegion: [36, 64], guards: [[0, 3], [31, 36], [64, 67]] } };
}

/** ISBN-10 or ISBN-13 as an EAN-13 "Bookland" barcode. */
export function isbnTo13(input: string): string {
  const raw = input.replace(/[\s-]/g, "").toUpperCase().replace(/^ISBN/, "");
  if (/^\d{9}[\dX]$/.test(raw)) {
    let sum = 0;
    [...raw].forEach((c, i) => (sum += (c === "X" ? 10 : Number(c)) * (10 - i)));
    if (sum % 11 !== 0) {
      // Say what the last character should have been.
      let s9 = 0;
      [...raw.slice(0, 9)].forEach((c, i) => (s9 += Number(c) * (10 - i)));
      const want = (11 - (s9 % 11)) % 11;
      throw new CodeError(`That ISBN-10 doesn't add up: its last character should be ${want === 10 ? "X" : want}. Check the number on the book.`);
    }
    const body = "978" + raw.slice(0, 9);
    return body + checkDigit(body);
  }
  if (/^\d{13}$/.test(raw)) {
    if (!/^97[89]/.test(raw)) throw new CodeError("An ISBN-13 starts with 978 or 979.");
    const want = checkDigit(raw.slice(0, 12));
    if (Number(raw[12]) !== want) throw new CodeError(`That ISBN-13 doesn't add up: its last digit should be ${want}. Check the number on the book.`);
    return raw;
  }
  throw new CodeError("An ISBN has 10 or 13 characters (digits, and X at the end of some ISBN-10s).");
}

function isbn(input: string): Barcode {
  const d = isbnTo13(input);
  return ean13(d, "isbn", `ISBN ${d.slice(0, 3)}-${d.slice(3, 4)}-${d.slice(4, 9)}-${d.slice(9, 12)}-${d.slice(12)}`);
}

// ----------------------------------------------------------------- ITF

const ITF = ["nnwwn", "wnnnw", "nwnnw", "wwnnn", "nnwnw", "wnwnn", "nwwnn", "nnnww", "wnnwn", "nwnwn"];

function itf(input: string): Barcode {
  const d = digitsOnly(input, "Interleaved 2 of 5");
  if (!d) throw new CodeError("Type some digits.");
  if (d.length % 2) throw new CodeError(`Interleaved 2 of 5 needs an even number of digits; you typed ${d.length}. Add a 0 at the front.`);
  const modules: boolean[] = [...bits("1010")];
  for (let i = 0; i < d.length; i += 2) {
    const a = ITF[Number(d[i])];
    const b = ITF[Number(d[i + 1])];
    for (let k = 0; k < 5; k++) {
      modules.push(...Array(a[k] === "w" ? 3 : 1).fill(true));
      modules.push(...Array(b[k] === "w" ? 3 : 1).fill(false));
    }
  }
  modules.push(true, true, true, false, true); // stop: wide bar, narrow space, narrow bar
  return { type: "itf", modules, text: d };
}

// ----------------------------------------------------------------- Codabar

const CODABAR: Record<string, string> = {
  "0": "0000011", "1": "0000110", "2": "0001001", "3": "1100000", "4": "0010010", "5": "1000010", "6": "0100001", "7": "0100100", "8": "0110000", "9": "1001000",
  "-": "0001100", $: "0011000", ":": "1000101", "/": "1010001", ".": "1010100", "+": "0010101", A: "0011010", B: "0101001", C: "0001011", D: "0001110",
};

function codabar(input: string): Barcode {
  const text = input.toUpperCase().replace(/\s/g, "");
  if (!text) throw new CodeError("Type what the barcode should say.");
  if (!/^[A-D]/.test(text) || !/[A-D]$/.test(text) || text.length < 3) throw new CodeError("Codabar must start and end with A, B, C or D (like A40156B).");
  const modules: boolean[] = [];
  [...text].forEach((ch, i) => {
    if (!(ch in CODABAR)) throw new CodeError(`Codabar can't hold “${ch}”. It takes digits and - $ : / . + between the A–D letters.`);
    if (i > 0 && i < text.length - 1 && /[A-D]/.test(ch)) throw new CodeError("The letters A–D are only for the first and last character.");
    if (i > 0) modules.push(false);
    modules.push(...widths(CODABAR[ch], 3));
  });
  return { type: "codabar", modules, text };
}

export function encodeBarcode(type: BarcodeType, input: string): Barcode {
  switch (type) {
    case "code128": return code128(input);
    case "code39": return code39(input);
    case "ean13": return ean13(input);
    case "ean8": return ean8(input);
    case "upca": return upca(input);
    case "isbn": return isbn(input);
    case "itf": return itf(input);
    case "codabar": return codabar(input);
  }
}

// ----------------------------------------------------------------- layout

export type BarcodeOptions = {
  /** Height of the bars, in modules. */
  barHeight: number;
  /** Show the readable text under the bars. */
  showText: boolean;
  /** Quiet zone each side, in modules (at least 10 for most types). */
  quiet: number;
  /** Text printed under the code, instead of the code's own (labels). */
  label?: string;
};

export function barcodeLayout(b: Barcode, o: BarcodeOptions): Layout {
  const rects: Rect[] = [];
  const texts: TextItem[] = [];
  const quiet = b.ean ? Math.max(o.quiet, b.type === "ean8" ? 7 : 9) : o.quiet;
  const size = Math.max(7, Math.min(12, o.barHeight * 0.33));
  const guardExtra = b.ean && o.showText ? size * 0.6 : 0;
  const isGuard = (i: number) => !!b.ean?.guards.some(([from, to]) => i >= from && i < to);
  let i = 0;
  while (i < b.modules.length) {
    if (!b.modules[i]) {
      i++;
      continue;
    }
    const start = i;
    const g = isGuard(i);
    while (i < b.modules.length && b.modules[i] && isGuard(i) === g) i++;
    rects.push({ x: quiet + start, y: 0, w: i - start, h: o.barHeight + (g ? guardExtra : 0) });
  }
  const width = b.modules.length + quiet * 2;
  const baseline = o.barHeight + size * 0.95;
  let height = o.barHeight;
  if (o.showText) {
    height += size * 1.35;
    if (b.ean) {
      const e = b.ean;
      const centre = ([from, to]: [number, number]) => quiet + (from + to) / 2;
      if (e.first) texts.push({ text: e.first, x: quiet - size * 0.3, y: baseline, size, anchor: "end" });
      texts.push({ text: e.left, x: centre(e.leftRegion), y: baseline, size, anchor: "middle" });
      texts.push({ text: e.right, x: centre(e.rightRegion), y: baseline, size, anchor: "middle" });
      if (e.last) texts.push({ text: e.last, x: quiet + b.modules.length + size * 0.3, y: baseline, size, anchor: "start" });
      if (o.label) {
        height += size * 1.3;
        texts.push({ text: o.label, x: width / 2, y: baseline + size * 1.3, size, anchor: "middle" });
      }
    } else {
      texts.push({ text: o.label ?? b.text, x: width / 2, y: baseline, size, anchor: "middle" });
    }
  }
  return { width, height, rects, texts };
}
