// Shared by the QR and barcode makers: errors, geometry, and drawing to SVG / canvas / PDF.

/** A problem the person can fix (bad input), explained in plain words. */
export class CodeError extends Error {}

export type Rect = { x: number; y: number; w: number; h: number };
export type TextItem = { text: string; x: number; y: number; size: number; anchor: "start" | "middle" | "end" };

/** Everything needed to draw a code at any size: bars in module units, then a scale. */
export type Layout = { width: number; height: number; rects: Rect[]; texts: TextItem[] };

export type Colors = { fg: string; bg: string | null };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const num = (n: number) => String(Math.round(n * 1000) / 1000);

/** A tight, valid SVG: all bars in one path. `scale` = px per layout unit. */
export function toSvg(l: Layout, scale: number, colors: Colors, font = "Arial, Helvetica, sans-serif"): string {
  const w = l.width * scale;
  const h = l.height * scale;
  const path = l.rects.map((r) => `M${num(r.x * scale)} ${num(r.y * scale)}h${num(r.w * scale)}v${num(r.h * scale)}h${num(-r.w * scale)}z`).join("");
  const texts = l.texts
    .map((t) => `<text x="${num(t.x * scale)}" y="${num(t.y * scale)}" font-size="${num(t.size * scale)}" text-anchor="${t.anchor}">${esc(t.text)}</text>`)
    .join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${num(w)}" height="${num(h)}" viewBox="0 0 ${num(w)} ${num(h)}" shape-rendering="crispEdges">` +
    (colors.bg ? `<rect width="100%" height="100%" fill="${esc(colors.bg)}"/>` : "") +
    `<path d="${path}" fill="${esc(colors.fg)}"/>` +
    (texts ? `<g fill="${esc(colors.fg)}" font-family="${esc(font)}">${texts}</g>` : "") +
    `</svg>\n`
  );
}

/** Draw onto a canvas (for PNG files and the on-screen preview). Sizes are whole pixels so edges stay sharp. */
export function drawCanvas(canvas: HTMLCanvasElement, l: Layout, scale: number, colors: Colors, font = "Arial, Helvetica, sans-serif") {
  canvas.width = Math.round(l.width * scale);
  canvas.height = Math.round(l.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (colors.bg) {
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.fillStyle = colors.fg;
  for (const r of l.rects) {
    const x = Math.round(r.x * scale);
    const y = Math.round(r.y * scale);
    ctx.fillRect(x, y, Math.max(1, Math.round((r.x + r.w) * scale) - x), Math.max(1, Math.round((r.y + r.h) * scale) - y));
  }
  for (const t of l.texts) {
    ctx.font = `${t.size * scale}px ${font}`;
    ctx.textAlign = t.anchor === "middle" ? "center" : t.anchor === "end" ? "right" : "left";
    ctx.fillText(t.text, t.x * scale, t.y * scale);
  }
}

/** Gray pixels (0 = black) of the bars only, for tests that read the code back. */
export function rasterize(l: Layout, scale: number): { data: Uint8ClampedArray; width: number; height: number } {
  const width = Math.round(l.width * scale);
  const height = Math.round(l.height * scale);
  const data = new Uint8ClampedArray(width * height).fill(255);
  for (const r of l.rects) {
    const x0 = Math.round(r.x * scale);
    const y0 = Math.round(r.y * scale);
    const x1 = Math.round((r.x + r.w) * scale);
    const y1 = Math.round((r.y + r.h) * scale);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) data[y * width + x] = 0;
  }
  return { data, width, height };
}

// ----------------------------------------------------------------- colours

const hexRgb = (h: string): [number, number, number] => {
  const m = /^#?([0-9a-f]{6})$/i.exec(h.trim());
  const n = m ? parseInt(m[1], 16) : 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const luminance = (h: string) => {
  const [r, g, b] = hexRgb(h).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** A warning if the colours may not scan, else null. */
export function colorWarning(fg: string, bg: string | null): string | null {
  if (!bg) return null;
  if (luminance(fg) > luminance(bg)) return "Light code on a dark background: many phone cameras can't read this. Use a dark code on a light background.";
  if (contrast(fg, bg) < 4) return "These colours are too close together. Phones may fail to read the code. Make the code darker or the background lighter.";
  return null;
}
