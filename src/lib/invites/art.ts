// Drawings used by the card designs and as stickers. Everything is drawn in code, so there is no artwork to
// license and it stays sharp at any size. Units: a card is 1000 wide.
export type Ctx = CanvasRenderingContext2D;
export type Rng = () => number;
const TAU = Math.PI * 2;

/** Same seed, same card: the preview and the saved file always match. */
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ----------------------------------------------------------------- colour
const parts = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
/** Blend two #rrggbb colours. */
export const mix = (a: string, b: string, t: number) => { const x = parts(a); const y = parts(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
export const lighter = (c: string, t: number) => mix(c, "#ffffff", t);
export const darker = (c: string, t: number) => mix(c, "#000000", t);
export const alpha = (c: string, a: number) => { const [r, g, b] = parts(c); return `rgba(${r},${g},${b},${a})`; };
const light = (h: string) => { const [r, g, b] = parts(h).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** Turn a colour around the wheel, keeping how light and how strong it looks (OKLCH). */
export function turnHue(h: string, deg: number): string {
  if (!deg) return h;
  const [r, g, b] = parts(h).map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b); const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b); const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s; const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s; const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const t = (deg * Math.PI) / 180; const co = Math.cos(t); const si = Math.sin(t);
  // Some turned colours can't be shown on a screen: take strength away until they can.
  for (let k = 1; k >= 0; k -= 0.05) {
    const x = (A * co - B * si) * k; const y = (A * si + B * co) * k;
    const p = (L + 0.3963377774 * x + 0.2158037573 * y) ** 3; const q = (L - 0.1055613458 * x - 0.0638541728 * y) ** 3; const u = (L - 0.0894841775 * x - 1.291485548 * y) ** 3;
    const out = [4.0767416621 * p - 3.3077115913 * q + 0.2309699292 * u, -1.2684380046 * p + 2.6097574011 * q - 0.3413193965 * u, -0.0041960863 * p - 0.7034186147 * q + 1.707614701 * u];
    if (k > 0.04 && out.some((v) => v < -0.002 || v > 1.002)) continue;
    return `#${out.map((v) => { const c = Math.min(1, Math.max(0, v)); return Math.round((c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, "0"); }).join("")}`;
  }
  return h;
}
/** How well two colours stand apart: 1 (the same) to 21 (black on white). */
export const contrast = (a: string, b: string) => { const x = light(a); const y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** The same colour, made darker or lighter just enough to be read on this background. */
export function legible(col: string, bg: string, least: number): string {
  const lean = light(col) > light(bg) ? "#ffffff" : "#000000";
  const to = contrast(lean, bg) >= least ? lean : lean === "#ffffff" ? "#000000" : "#ffffff";
  for (let t = 0; t < 1; t += 0.05) { const c = mix(col, to, t); if (contrast(c, bg) >= least) return c; }
  return to;
}

// ----------------------------------------------------------------- basics
export function at(c: Ctx, x: number, y: number, turn: number, size: number, fn: () => void) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(size, size);
  fn();
  c.restore();
}
export function disc(c: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient) {
  c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fillStyle = fill; c.fill();
}
export function oval(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, turn = 0) {
  c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, TAU); c.fillStyle = fill; c.fill();
}
export function roundRect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + k, y);
  c.arcTo(x + w, y, x + w, y + h, k); c.arcTo(x + w, y + h, x, y + h, k); c.arcTo(x, y + h, x, y, k); c.arcTo(x, y, x + w, y, k);
  c.closePath();
}
export function poly(c: Ctx, pts: number[][], fill: string | CanvasGradient) {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill();
}
export function stroke(c: Ctx, color: string | CanvasGradient, width: number, path: () => void) {
  c.beginPath(); path(); c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.lineJoin = "round"; c.stroke();
}
export function shine(c: Ctx, x: number, y: number, r: number, inner: string, outer: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, inner); g.addColorStop(1, outer); return g;
}
export function down(c: Ctx, y0: number, y1: number, ...stops: string[]) {
  const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / Math.max(1, stops.length - 1), s)); return g;
}
/** Soft light, for lamps and moons. */
export function glow(c: Ctx, x: number, y: number, r: number, color: string, strength = 0.6) {
  c.fillStyle = shine(c, x, y, r, alpha(color, strength), alpha(color, 0)); c.fillRect(x - r, y - r, r * 2, r * 2);
}
/** Metal look for frames and lettering. */
export function gold(c: Ctx, x0: number, y0: number, x1: number, y1: number, base = "#d4a94e") {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  [[0, darker(base, 0.12)], [0.22, lighter(base, 0.45)], [0.45, base], [0.6, darker(base, 0.18)], [0.8, lighter(base, 0.38)], [1, darker(base, 0.1)]].forEach(([o, s]) => g.addColorStop(o as number, s as string));
  return g;
}
export function star(c: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient, points = 5, inner = 0.45, turn = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) { const a = turn + (i * Math.PI) / points; const q = i % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fillStyle = fill; c.fill();
}
/** Four-pointed twinkle. */
export function sparkle(c: Ctx, x: number, y: number, r: number, fill: string) {
  c.beginPath(); c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r);
  c.fillStyle = fill; c.fill();
}
export function heart(c: Ctx, x: number, y: number, s: number, fill: string | CanvasGradient, turn = 0) {
  at(c, x, y, turn, s, () => {
    c.beginPath(); c.moveTo(0, 0.42);
    c.bezierCurveTo(-0.95, -0.2, -0.5, -0.82, 0, -0.35); c.bezierCurveTo(0.5, -0.82, 0.95, -0.2, 0, 0.42);
    c.fillStyle = fill; c.fill();
  });
}

// ----------------------------------------------------------------- party
export function balloon(c: Ctx, x: number, y: number, r: number, color: string, o: { string?: number; turn?: number } = {}) {
  at(c, x, y, o.turn ?? 0, r, () => {
    if (o.string) stroke(c, alpha(darker(color, 0.35), 0.55), 0.028, () => { c.moveTo(0, 1.3); c.bezierCurveTo(0.35, 1.3 + o.string! * 0.3, -0.35, 1.3 + o.string! * 0.6, 0.06, 1.3 + o.string!); });
    c.beginPath(); c.moveTo(0, 1.2);
    c.bezierCurveTo(-0.5, 1.0, -0.98, 0.45, -0.98, -0.12); c.bezierCurveTo(-0.98, -0.72, -0.55, -1.12, 0, -1.12);
    c.bezierCurveTo(0.55, -1.12, 0.98, -0.72, 0.98, -0.12); c.bezierCurveTo(0.98, 0.45, 0.5, 1.0, 0, 1.2);
    const g = c.createRadialGradient(-0.35, -0.5, 0.05, 0, 0, 1.4);
    g.addColorStop(0, lighter(color, 0.42)); g.addColorStop(0.45, color); g.addColorStop(1, darker(color, 0.22));
    c.fillStyle = g; c.fill();
    poly(c, [[0, 1.16], [-0.12, 1.34], [0.12, 1.34]], darker(color, 0.18));
    oval(c, -0.42, -0.52, 0.15, 0.27, "rgba(255,255,255,0.5)", 0.5);
  });
}
/** Paper pieces scattered everywhere except the text area. */
export function confetti(c: Ctx, W: number, H: number, colors: string[], n: number, r: Rng, keep?: { x: number; y: number; w: number; h: number }, size = 1) {
  for (let i = 0; i < n; i++) {
    const x = r() * W; const y = r() * H; const s = (10 + r() * 14) * size; const col = colors[Math.floor(r() * colors.length)]; const kind = r(); const t = r() * TAU;
    if (keep && x > keep.x - s && x < keep.x + keep.w + s && y > keep.y - s && y < keep.y + keep.h + s) continue;
    at(c, x, y, t, s, () => {
      if (kind < 0.4) { c.fillStyle = col; c.fillRect(-0.7, -0.3, 1.4, 0.6); }
      else if (kind < 0.65) disc(c, 0, 0, 0.45, col);
      else if (kind < 0.85) stroke(c, col, 0.24, () => { c.moveTo(-1, 0); c.bezierCurveTo(-0.5, -0.9, 0, 0.9, 0.5, 0); c.quadraticCurveTo(0.75, -0.5, 1, 0); });
      else poly(c, [[0, -0.6], [0.6, 0.45], [-0.6, 0.45]], col);
    });
  }
}
export function bunting(c: Ctx, x0: number, y0: number, x1: number, y1: number, sag: number, colors: string[], n: number) {
  const pt = (t: number) => { const mx = (x0 + x1) / 2; const my = (y0 + y1) / 2 + sag * 2; const u = 1 - t; return [u * u * x0 + 2 * u * t * mx + t * t * x1, u * u * y0 + 2 * u * t * my + t * t * y1]; };
  for (let i = 0; i < n; i++) {
    const a = pt(i / n + 0.008); const b = pt((i + 1) / n - 0.008); const w = Math.hypot(b[0] - a[0], b[1] - a[1]); const col = colors[i % colors.length];
    const nx = -(b[1] - a[1]) / w; const ny = (b[0] - a[0]) / w;
    poly(c, [a, b, [(a[0] + b[0]) / 2 + nx * w * 1.15, (a[1] + b[1]) / 2 + ny * w * 1.15]], col);
    poly(c, [a, b, [b[0] + nx * w * 0.13, b[1] + ny * w * 0.13], [a[0] + nx * w * 0.13, a[1] + ny * w * 0.13]], alpha("#ffffff", 0.28));
  }
  stroke(c, alpha("#6b5a50", 0.55), 4, () => { c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); });
}
export function cake(c: Ctx, x: number, y: number, s: number, col: string, cream: string, accent: string, candles = 5) {
  at(c, x, y, 0, s, () => {
    oval(c, 0, 0.02, 1.12, 0.09, lighter(accent, 0.55)); oval(c, 0, 0, 1.12, 0.08, lighter(accent, 0.8));
    const tier = (w: number, top: number, h: number, body: string) => {
      roundRect(c, -w, top, w * 2, h, 0.07); c.fillStyle = body; c.fill();
      c.fillStyle = "rgba(0,0,0,0.06)"; c.fillRect(w * 0.55, top + 0.05, w * 0.45, h - 0.05);
      const n = Math.round(w * 9); const dw = (w * 2) / n;
      c.beginPath(); c.moveTo(-w, top + 0.03);
      for (let i = 0; i < n; i++) { const d = 0.09 + ((i * 37) % 5) * 0.025; const x0 = -w + i * dw; c.lineTo(x0, top + d); c.arc(x0 + dw / 2, top + d, dw / 2, Math.PI, 0, true); }
      c.lineTo(w, top + 0.03); c.quadraticCurveTo(w, top - 0.03, w - 0.07, top - 0.03); c.lineTo(-w + 0.07, top - 0.03); c.quadraticCurveTo(-w, top - 0.03, -w, top + 0.03); c.closePath(); c.fillStyle = cream; c.fill();
    };
    tier(0.95, -0.52, 0.52, col); tier(0.66, -0.96, 0.46, lighter(col, 0.28));
    for (let i = -4; i <= 4; i++) disc(c, i * 0.2, -0.13, 0.034, cream);
    for (let i = 0; i < candles; i++) {
      const cx = (i - (candles - 1) / 2) * (1.0 / candles); c.fillStyle = i % 2 ? accent : lighter(accent, 0.4); c.fillRect(cx - 0.026, -1.24, 0.052, 0.26);
      flame(c, cx, -1.3, 0.085);
    }
  });
}
export function flame(c: Ctx, x: number, y: number, s: number) {
  glow(c, x, y, s * 3.2, "#ffcf5c", 0.5);
  at(c, x, y, 0, s, () => {
    c.beginPath(); c.moveTo(0, -1.2); c.bezierCurveTo(0.35, -0.5, 0.62, -0.1, 0.5, 0.3); c.bezierCurveTo(0.4, 0.75, -0.4, 0.75, -0.5, 0.3); c.bezierCurveTo(-0.62, -0.1, -0.2, -0.5, 0, -1.2);
    c.fillStyle = down(c, -1.2, 0.7, "#ffe27a", "#ffb22e", "#f7742a"); c.fill(); oval(c, 0, 0.25, 0.2, 0.32, "#fff6cf");
  });
}
export function gift(c: Ctx, x: number, y: number, s: number, col: string, ribbon: string) {
  at(c, x, y, 0, s, () => {
    c.fillStyle = col; c.fillRect(-0.7, -0.9, 1.4, 0.9); c.fillStyle = "rgba(0,0,0,0.08)"; c.fillRect(0.3, -0.9, 0.4, 0.9);
    c.fillStyle = lighter(col, 0.18); c.fillRect(-0.8, -1.12, 1.6, 0.28); c.fillStyle = ribbon; c.fillRect(-0.12, -1.12, 0.24, 1.12);
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, -1.12); c.bezierCurveTo(d * 0.2, -1.65, d * 0.75, -1.6, d * 0.6, -1.25); c.bezierCurveTo(d * 0.5, -1.08, d * 0.2, -1.1, 0, -1.12); c.fillStyle = ribbon; c.fill(); oval(c, d * 0.38, -1.33, 0.12, 0.09, darker(ribbon, 0.22), d * 0.4); }
    disc(c, 0, -1.14, 0.11, darker(ribbon, 0.1));
  });
}
export function firework(c: Ctx, x: number, y: number, r: number, color: string, rays = 20, seed = 1) {
  const q = rng(seed * 97 + 5); glow(c, x, y, r * 0.9, color, 0.3);
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < rays; i++) {
    const a = ((i + ring * 0.5) / rays) * TAU; const R = r * (1 - ring * 0.3) * (0.88 + q() * 0.14); const x1 = x + Math.cos(a) * R; const y1 = y + Math.sin(a) * R + R * 0.06;
    const col = ring === 1 ? lighter(color, 0.55) : color;
    const g = c.createLinearGradient(x, y, x1, y1); g.addColorStop(0.15, alpha(col, 0)); g.addColorStop(1, col);
    c.beginPath(); c.moveTo(x + Math.cos(a) * R * 0.3, y + Math.sin(a) * R * 0.3); c.lineTo(x1, y1); c.strokeStyle = g; c.lineWidth = r * 0.014; c.lineCap = "round"; c.stroke(); disc(c, x1, y1, r * 0.022, lighter(col, 0.4));
  }
}
export function flute(c: Ctx, x: number, y: number, s: number, turn: number, line: string, wine: string) {
  at(c, x, y, turn, s, () => {
    c.beginPath(); c.moveTo(-0.26, -0.75); c.bezierCurveTo(-0.3, 0.1, -0.14, 0.42, 0, 0.45); c.bezierCurveTo(0.14, 0.42, 0.3, 0.1, 0.26, -0.75); c.closePath(); c.fillStyle = down(c, -0.75, 0.45, lighter(wine, 0.35), wine); c.fill();
    c.beginPath(); c.moveTo(-0.23, -1.15); c.lineTo(-0.27, -0.7); c.lineTo(0.27, -0.7); c.lineTo(0.23, -1.15); c.closePath(); c.fillStyle = alpha("#ffffff", 0.16); c.fill();
    oval(c, 0, -0.75, 0.26, 0.05, lighter(wine, 0.6));
    stroke(c, line, 0.03, () => { c.moveTo(-0.23, -1.15); c.bezierCurveTo(-0.34, 0.1, -0.15, 0.44, 0, 0.46); c.bezierCurveTo(0.15, 0.44, 0.34, 0.1, 0.23, -1.15); c.moveTo(0, 0.46); c.lineTo(0, 1.25); c.moveTo(-0.27, 1.28); c.lineTo(0.27, 1.28); });
    for (const [bx, by, br] of [[-0.06, 0.1, 0.03], [0.08, -0.15, 0.025], [-0.1, -0.4, 0.028], [0.04, -0.55, 0.022], [0.1, 0.18, 0.02]]) disc(c, bx, by, br, alpha("#ffffff", 0.8));
  });
}

// ----------------------------------------------------------------- flowers and leaves
export function leaf(c: Ctx, x: number, y: number, len: number, turn: number, col: string, fat = 0.32) {
  at(c, x, y, turn, len, () => {
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(0.25, -fat, 0.7, -fat, 1, 0); c.bezierCurveTo(0.7, fat, 0.25, fat, 0, 0); c.fillStyle = col; c.fill();
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(0.25, fat, 0.7, fat, 1, 0); c.closePath(); c.fillStyle = "rgba(0,0,0,0.07)"; c.fill();
    stroke(c, alpha(lighter(col, 0.5), 0.6), 0.02, () => { c.moveTo(0.04, 0); c.lineTo(0.88, 0); });
  });
}
/** A curving stem with leaves on both sides. */
export function branch(c: Ctx, x: number, y: number, len: number, turn: number, cols: string[], o: { n?: number; leaf?: number; fat?: number; bend?: number; round?: boolean } = {}) {
  const n = o.n ?? 7; const bend = o.bend ?? 0.25; const L = o.leaf ?? 0.26;
  at(c, x, y, turn, len, () => {
    const p = (t: number) => [t, Math.sin(t * Math.PI * 0.9) * bend * 0.6 - t * bend * 0.3];
    stroke(c, darker(cols[0], 0.2), 0.012, () => { for (let t = 0; t <= 1.001; t += 0.05) { const [a, b] = p(t); t ? c.lineTo(a, b) : c.moveTo(a, b); } });
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 0.4); const [a, b] = p(t); const k = L * (1.05 - t * 0.45); const col = cols[i % cols.length];
      for (const d of [-1, 1]) if (o.round) { const ang = d * 1.0; oval(c, a + Math.cos(ang) * k * 0.55, b + Math.sin(ang) * k * 0.55, k * 0.5, k * 0.4, alpha(d > 0 ? darker(col, 0.05) : col, 0.94), ang); }
      else leaf(c, a, b, k, d * 0.75, d > 0 ? darker(col, 0.08) : col, o.fat ?? 0.3);
    }
    const [a, b] = p(1); leaf(c, a, b, L * 0.6, -0.1, cols[0], o.fat ?? 0.3);
  });
}
/** A rose seen from above: petals in a spiral, darker towards the middle. */
export function rose(c: Ctx, x: number, y: number, r: number, col: string, turn = 0) {
  at(c, x, y, turn, r, () => {
    const ring = (n: number, d: number, s: number, shade: string, off: number) => { for (let i = 0; i < n; i++) { const a = off + (i / n) * TAU; const px = Math.cos(a) * d; const py = Math.sin(a) * d; oval(c, px, py, s, s * 0.86, darker(shade, 0.1), a); oval(c, px * 1.02 - 0.015, py * 1.02 - 0.025, s * 0.95, s * 0.8, shade, a); } };
    ring(6, 0.58, 0.44, lighter(col, 0.38), 0); ring(5, 0.4, 0.38, lighter(col, 0.2), 0.5); ring(4, 0.24, 0.31, col, 0.2); disc(c, 0, 0, 0.27, darker(col, 0.1));
    stroke(c, darker(col, 0.3), 0.035, () => { for (let t = 0; t < 9; t += 0.2) { const q = 0.03 + t * 0.022; c.lineTo(Math.cos(t) * q, Math.sin(t) * q); } });
  });
}
export function daisy(c: Ctx, x: number, y: number, r: number, col: string, eye: string, n = 12, turn = 0) {
  at(c, x, y, turn, r, () => {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; oval(c, Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.4, 1.35 / n + 0.045, i % 2 ? col : darker(col, 0.05), a); }
    disc(c, 0, 0, 0.3, eye); disc(c, -0.06, -0.06, 0.18, lighter(eye, 0.25));
  });
}
export function blossom(c: Ctx, x: number, y: number, r: number, col: string, eye: string, turn = 0) {
  at(c, x, y, turn, r, () => {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; oval(c, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.5, 0.42, i % 2 ? col : lighter(col, 0.12), a); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; stroke(c, alpha(darker(col, 0.25), 0.5), 0.03, () => { c.moveTo(Math.cos(a) * 0.2, Math.sin(a) * 0.2); c.lineTo(Math.cos(a) * 0.55, Math.sin(a) * 0.55); }); }
    disc(c, 0, 0, 0.2, eye); for (let i = 0; i < 6; i++) disc(c, Math.cos(i) * 0.27, Math.sin(i) * 0.27, 0.045, darker(eye, 0.15));
  });
}
export function marigold(c: Ctx, x: number, y: number, r: number, col: string, turn = 0) {
  at(c, x, y, turn, r, () => {
    [[14, 0.78, 0.25, darker(col, 0.13)], [12, 0.58, 0.24, col], [9, 0.38, 0.21, lighter(col, 0.13)], [6, 0.19, 0.17, lighter(col, 0.28)]].forEach(([n, d, s, k], j) => { for (let i = 0; i < (n as number); i++) { const a = (i / (n as number)) * TAU + j * 0.35; disc(c, Math.cos(a) * (d as number), Math.sin(a) * (d as number), s as number, i % 2 ? (k as string) : darker(k as string, 0.055)); } });
    disc(c, 0, 0, 0.12, darker(col, 0.2));
  });
}
export function lotus(c: Ctx, x: number, y: number, s: number, col: string) {
  at(c, x, y, 0, s, () => {
    const petal = (turn: number, len: number, fat: number, shade: string) => at(c, 0, 0.12, turn, 1, () => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-fat, -len * 0.35, -fat * 0.8, -len * 0.75, 0, -len); c.bezierCurveTo(fat * 0.8, -len * 0.75, fat, -len * 0.35, 0, 0); c.fillStyle = down(c, -len, 0, shade, lighter(shade, 0.45)); c.fill(); stroke(c, alpha(darker(shade, 0.22), 0.35), 0.012, () => { c.moveTo(0, -len * 0.92); c.lineTo(0, -len * 0.3); }); });
    for (const d of [-1, 1]) { petal(d * 1.32, 0.98, 0.25, darker(col, 0.1)); petal(d * 0.98, 1.0, 0.29, darker(col, 0.03)); }
    for (const d of [-1, 1]) petal(d * 0.58, 1.03, 0.32, col);
    for (const d of [-1, 1]) petal(d * 0.26, 1.04, 0.3, lighter(col, 0.13)); petal(0, 1.06, 0.31, lighter(col, 0.24));
  });
}
/** A door garland: flowers on strings with mango leaves between them. */
export function toran(c: Ctx, W: number, y: number, cols: string[], leafCol: string, o: { drops?: number; len?: number; r?: number } = {}) {
  const n = o.drops ?? 9; const r = o.r ?? 25; const step = W / n;
  for (let i = 0; i <= n; i++) { const x = i * step; for (const d of [-0.33, 0, 0.33]) leaf(c, x + d * 14, y, 92 - Math.abs(d) * 45, Math.PI / 2 + d, d ? leafCol : lighter(leafCol, 0.1), 0.2); }
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * step; const k = Math.round((o.len ?? 4) * (i % 2 ? 0.62 : 1)); for (let j = 0; j < k; j++) marigold(c, x, y + 24 + j * r * 1.5, r * (1 - j * 0.03), cols[(i + j) % cols.length], j); disc(c, x, y + 24 + k * r * 1.5 - r * 0.25, r * 0.34, darker(cols[0], 0.3)); }
  for (let x = 0; x <= W + r; x += r * 1.55) marigold(c, x, y, r * 1.02, cols[Math.round(x / (r * 1.55)) % cols.length], x);
}
export function mapleLeaf(c: Ctx, x: number, y: number, s: number, turn: number, col: string) {
  at(c, x, y, turn, s, () => {
    const half = [[0, -1], [0.16, -0.62], [0.36, -0.72], [0.3, -0.28], [0.52, -0.46], [0.6, -0.3], [0.92, -0.32], [0.8, -0.08], [0.92, 0.06], [0.46, 0.36], [0.5, 0.52], [0.06, 0.44]];
    poly(c, [...half, ...half.slice(1).reverse().map(([a, b]) => [-a, b])], col); stroke(c, darker(col, 0.22), 0.035, () => { c.moveTo(0, 0.95); c.lineTo(0, -0.7); c.moveTo(0, 0.22); c.lineTo(0.58, -0.14); c.moveTo(0, 0.22); c.lineTo(-0.58, -0.14); });
  });
}

// ----------------------------------------------------------------- India
/** Rings of petals, for rangoli and wedding cards. */
export function mandala(c: Ctx, x: number, y: number, r: number, cols: string[], line?: string, n = 16) {
  at(c, x, y, 0, r, () => {
    const petals = (d0: number, d1: number, k: number, fat: number, col: string, off = 0) => { for (let i = 0; i < k; i++) at(c, 0, 0, ((i + off) / k) * TAU, 1, () => { const m = (d0 + d1) / 2; c.beginPath(); c.moveTo(d0, 0); c.quadraticCurveTo(m, -fat, d1, 0); c.quadraticCurveTo(m, fat, d0, 0); c.fillStyle = col; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 0.008; c.stroke(); } }); };
    const dots = (d: number, k: number, s: number, col: string) => { for (let i = 0; i < k; i++) disc(c, Math.cos((i / k) * TAU) * d, Math.sin((i / k) * TAU) * d, s, col); };
    const ring = (d: number, w: number, col: string) => stroke(c, col, w, () => c.arc(0, 0, d, 0, TAU));
    petals(0.66, 1, n, 0.2, cols[0]); petals(0.7, 0.93, n, 0.09, cols[1 % cols.length]); petals(0.6, 0.85, n, 0.13, cols[2 % cols.length], 0.5); dots(0.95, n, 0.02, cols[1 % cols.length]);
    disc(c, 0, 0, 0.64, cols[3 % cols.length]); ring(0.62, 0.02, cols[1 % cols.length]); dots(0.55, n * 2, 0.018, cols[0]); petals(0.24, 0.5, n / 2, 0.17, cols[1 % cols.length]); petals(0.28, 0.45, n / 2, 0.08, cols[0]); petals(0.2, 0.38, n / 2, 0.08, cols[2 % cols.length], 0.5);
    disc(c, 0, 0, 0.2, cols[0]); petals(0.02, 0.18, 8, 0.055, cols[1 % cols.length]); disc(c, 0, 0, 0.045, cols[2 % cols.length]);
  });
}
/** The same pattern as fine lines, for quiet backgrounds. */
export function lineMandala(c: Ctx, x: number, y: number, r: number, col: string, width = 2, n = 24) {
  at(c, x, y, 0, r, () => {
    const lw = width / r;
    const petals = (d0: number, d1: number, k: number, fat: number, off = 0) => { for (let i = 0; i < k; i++) at(c, 0, 0, ((i + off) / k) * TAU, 1, () => stroke(c, col, lw, () => { const m = d0 + (d1 - d0) * 0.45; c.moveTo(d0, 0); c.quadraticCurveTo(m, -fat, d1, 0); c.moveTo(d0, 0); c.quadraticCurveTo(m, fat, d1, 0); })); };
    for (const d of [0.24, 0.27, 0.52, 0.55, 0.79]) stroke(c, col, lw, () => c.arc(0, 0, d, 0, TAU));
    petals(0.79, 1, n, 0.14); petals(0.79, 0.93, n, 0.07); petals(0.55, 0.79, n, 0.12, 0.5); petals(0.55, 0.7, n, 0.05, 0.5); petals(0.27, 0.52, n / 2, 0.17); petals(0.27, 0.44, n / 2, 0.08); petals(0.04, 0.24, 12, 0.08);
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; disc(c, Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.012, col); }
  });
}
export function diya(c: Ctx, x: number, y: number, s: number, col: string, trim: string, lit = true) {
  if (lit) glow(c, x, y - s * 0.6, s * 2.3, "#ffb545", 0.42);
  at(c, x, y, 0, s, () => {
    c.beginPath(); c.moveTo(-1, -0.12); c.bezierCurveTo(-0.85, 0.52, -0.4, 0.62, 0, 0.62); c.bezierCurveTo(0.4, 0.62, 0.85, 0.52, 1, -0.12); c.closePath(); c.fillStyle = down(c, -0.1, 0.62, lighter(col, 0.12), darker(col, 0.28)); c.fill();
    oval(c, 0, -0.12, 1, 0.2, darker(col, 0.35)); oval(c, 0, -0.1, 0.86, 0.14, "#e79a3a");
    stroke(c, trim, 0.05, () => { c.moveTo(-0.86, 0.13); c.quadraticCurveTo(0, 0.42, 0.86, 0.13); }); for (let i = -3; i <= 3; i++) disc(c, i * 0.2, 0.42 - Math.abs(i) * 0.035, 0.045, trim);
    if (lit) { stroke(c, "#5b3318", 0.05, () => { c.moveTo(0, -0.1); c.lineTo(0, -0.3); }); flame(c, 0, -0.6, 0.4); }
  });
}
export function kite(c: Ctx, x: number, y: number, s: number, turn: number, a: string, b: string, tail: string) {
  at(c, x, y, turn, s, () => {
    stroke(c, alpha(darker(tail, 0.2), 0.7), 0.018, () => { c.moveTo(0, 0.95); c.bezierCurveTo(0.6, 1.6, -0.7, 2.1, 0.1, 3); }); for (const [tx, ty, r] of [[0.13, 1.35, 0.5], [-0.1, 1.85, -0.6], [-0.18, 2.35, 0.4]]) at(c, tx, ty, r, 1, () => poly(c, [[0, 0], [0.2, -0.1], [0.2, 0.1], [-0.2, -0.1], [-0.2, 0.1]], tail));
    poly(c, [[0, -1], [0.78, 0], [0, 0.95]], a); poly(c, [[0, -1], [-0.78, 0], [0, 0.95]], b); poly(c, [[0, 0.95], [0.18, 1.18], [-0.18, 1.18]], tail);
    disc(c, 0, -0.1, 0.24, alpha("#ffffff", 0.35)); stroke(c, alpha("#4a3420", 0.55), 0.022, () => { c.moveTo(0, -1); c.lineTo(0, 0.95); c.moveTo(-0.78, 0); c.quadraticCurveTo(0, -0.5, 0.78, 0); });
  });
}
export function rakhi(c: Ctx, x: number, y: number, r: number, cols: string[], gem: string, W: number) {
  const wave = (o: number, col: string, w: number) => stroke(c, col, w, () => { for (let i = -20; i <= W + 20; i += 10) { const py = y + Math.sin((i - x) / 90 + o) * 9 + ((i - x) / W) ** 2 * 60; i === -20 ? c.moveTo(i, py) : c.lineTo(i, py); } });
  wave(0, cols[0], 11); wave(2.1, cols[1], 8); wave(4.2, gem, 6);
  for (const d of [1.6, 2.15, 2.6]) for (const k of [-1, 1]) { disc(c, x + k * r * d, y + (d * r / W) ** 2 * 60, r * 0.17, gem); disc(c, x + k * r * d - r * 0.04, y + (d * r / W) ** 2 * 60 - r * 0.05, r * 0.06, "#ffffff"); }
  mandala(c, x, y, r * 1.25, [cols[0], gem, cols[1], darker(cols[0], 0.25)], undefined, 16); disc(c, x, y, r * 0.24, gem); disc(c, x - r * 0.06, y - r * 0.08, r * 0.1, lighter(gem, 0.65));
}

// ----------------------------------------------------------------- winter
export function pine(c: Ctx, x: number, base: number, h: number, col: string, snow = 0) {
  at(c, x, base, 0, h, () => {
    c.fillStyle = "#6e4a34"; c.fillRect(-0.04, -0.12, 0.08, 0.12);
    [[0.36, -0.08, 0.42], [0.29, -0.32, 0.38], [0.21, -0.56, 0.44]].forEach(([w, b, k], i) => {
      c.beginPath(); c.moveTo(0, b - k); c.quadraticCurveTo(w * 0.45, b - k * 0.3, w, b); c.quadraticCurveTo(w * 0.5, b + 0.05, 0, b + 0.03); c.quadraticCurveTo(-w * 0.5, b + 0.05, -w, b); c.quadraticCurveTo(-w * 0.45, b - k * 0.3, 0, b - k); c.fillStyle = lighter(col, i * 0.07); c.fill();
      c.beginPath(); c.moveTo(0, b - k); c.quadraticCurveTo(w * 0.45, b - k * 0.3, w, b); c.quadraticCurveTo(w * 0.5, b + 0.05, 0.02, b + 0.03); c.closePath(); c.fillStyle = "rgba(0,0,0,0.1)"; c.fill();
      if (snow) { c.beginPath(); c.moveTo(0, b - k); c.quadraticCurveTo(w * 0.3, b - k * 0.42, w * 0.52, b - k * 0.3); c.quadraticCurveTo(w * 0.2, b - k * 0.28, 0, b - k * 0.36); c.quadraticCurveTo(-w * 0.2, b - k * 0.26, -w * 0.52, b - k * 0.3); c.quadraticCurveTo(-w * 0.3, b - k * 0.42, 0, b - k); c.fillStyle = alpha("#ffffff", snow); c.fill(); }
    });
  });
}
export function snowflake(c: Ctx, x: number, y: number, r: number, col: string, width = 0.07) {
  at(c, x, y, 0, r, () => { for (let i = 0; i < 6; i++) at(c, 0, 0, (i / 6) * TAU, 1, () => stroke(c, col, width, () => { c.moveTo(0, 0); c.lineTo(1, 0); for (const d of [0.42, 0.68]) for (const k of [-1, 1]) { c.moveTo(d, 0); c.lineTo(d + 0.2, k * 0.2); } })); });
}
export function bauble(c: Ctx, x: number, y: number, r: number, col: string, trim: string, hang = 0) {
  if (hang) stroke(c, trim, 3, () => { c.moveTo(x, y - r); c.lineTo(x, y - r - hang); });
  disc(c, x, y, r, shine(c, x - r * 0.35, y - r * 0.4, r * 1.5, lighter(col, 0.5), darker(col, 0.15)));
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); stroke(c, alpha(trim, 0.85), r * 0.1, () => { c.moveTo(x - r, y - r * 0.12); c.quadraticCurveTo(x, y + r * 0.18, x + r, y - r * 0.12); c.moveTo(x - r, y + r * 0.22); c.quadraticCurveTo(x, y + r * 0.52, x + r, y + r * 0.22); }); c.restore();
  c.fillStyle = trim; c.fillRect(x - r * 0.18, y - r * 1.14, r * 0.36, r * 0.22);
}
/** Pine needles around a ring, with berries. */
export function wreath(c: Ctx, x: number, y: number, rx: number, ry: number, green: string, berry: string, r: Rng) {
  const n = Math.round((rx + ry) / 4.6);
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < n; i++) { const a = (i / n) * TAU + pass * 0.03; const k = 0.93 + pass * 0.06 + r() * 0.07; const L = 58 + r() * 38; at(c, x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k, Math.atan2(Math.cos(a) * ry, -Math.sin(a) * rx) + (r() - 0.5) * 1.7, L, () => { const col = mix(darker(green, 0.24), lighter(green, 0.2), r()); stroke(c, col, 0.04, () => { c.moveTo(0, 0); c.lineTo(1, 0); for (let q = 0.12; q < 1; q += 0.13) { c.moveTo(q, 0); c.lineTo(q + 0.2, 0.2); c.moveTo(q, 0); c.lineTo(q + 0.2, -0.2); } }); }); }
  for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU + 0.2; const px = x + Math.cos(a) * rx; const py = y + Math.sin(a) * ry; for (const [dx, dy] of i % 3 ? [[0, 0]] : [[0, 0], [22, 8], [8, 22]]) { disc(c, px + dx, py + dy, 13, berry); disc(c, px + dx - 4, py + dy - 4, 4, "rgba(255,255,255,0.65)"); } }
}
export function bow(c: Ctx, x: number, y: number, s: number, col: string) {
  at(c, x, y, 0, s, () => {
    for (const d of [-1, 1]) { poly(c, [[0, 0.05], [d * 0.62, 1.0], [d * 0.36, 0.92], [d * 0.2, 1.1]], darker(col, 0.14)); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(d * 0.45, -0.7, d * 1.15, -0.6, d * 1.0, 0); c.bezierCurveTo(d * 1.1, 0.45, d * 0.45, 0.45, 0, 0); c.fillStyle = col; c.fill(); c.beginPath(); c.moveTo(d * 0.18, -0.03); c.quadraticCurveTo(d * 0.6, -0.25, d * 0.85, -0.02); c.quadraticCurveTo(d * 0.6, 0.18, d * 0.18, -0.03); c.fillStyle = darker(col, 0.22); c.fill(); }
    roundRect(c, -0.17, -0.19, 0.34, 0.38, 0.1); c.fillStyle = lighter(col, 0.12); c.fill();
  });
}

// ----------------------------------------------------------------- sky, places, creatures
export function cloud(c: Ctx, x: number, y: number, s: number, col: string) {
  at(c, x, y, 0, s, () => { c.fillStyle = col; c.beginPath(); for (const [cx, cy, r] of [[-0.6, 0, 0.32], [-0.22, -0.2, 0.42], [0.25, -0.14, 0.38], [0.62, 0.03, 0.28]]) { c.moveTo(cx + r, cy); c.arc(cx, cy, r, 0, TAU); } c.fill(); roundRect(c, -0.9, -0.02, 1.8, 0.34, 0.17); c.fill(); });
}
export function crescent(c: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient, turn = -0.45) {
  at(c, x, y, turn, r, () => { c.beginPath(); c.arc(0, 0, 1, 0.62, TAU - 0.62, false); c.arc(0.43, 0, 0.7, TAU - 0.965, 0.965, true); c.closePath(); c.fillStyle = fill; c.fill(); });
}
export function starField(c: Ctx, W: number, H: number, n: number, r: Rng, col = "#ffffff", keep?: { x: number; y: number; w: number; h: number }) {
  for (let i = 0; i < n; i++) { const x = r() * W; const y = r() * H; const s = r(); if (keep && s > 0.4 && x > keep.x && x < keep.x + keep.w && y > keep.y && y < keep.y + keep.h) continue; if (s > 0.93) sparkle(c, x, y, 9 + r() * 9, alpha(col, 0.85)); else disc(c, x, y, 1 + s * 2.2, alpha(col, 0.3 + r() * 0.55)); }
}
export function fanous(c: Ctx, x: number, top: number, s: number, drop: number, metal: string, glass: string) {
  stroke(c, metal, 2.5, () => { c.moveTo(x, top); c.lineTo(x, top + drop); }); glow(c, x, top + drop + s * 1.1, s * 1.9, glass, 0.38);
  at(c, x, top + drop, 0, s, () => {
    disc(c, 0, 0.02, 0.09, metal); c.beginPath(); c.moveTo(-0.42, 0.55); c.quadraticCurveTo(-0.36, 0.2, 0, 0.08); c.quadraticCurveTo(0.36, 0.2, 0.42, 0.55); c.closePath(); c.fillStyle = metal; c.fill();
    poly(c, [[-0.38, 0.6], [0.38, 0.6], [0.5, 1.15], [0.3, 1.65], [-0.3, 1.65], [-0.5, 1.15]], glass); poly(c, [[-0.14, 0.6], [0.14, 0.6], [0.18, 1.15], [0.11, 1.65], [-0.11, 1.65], [-0.18, 1.15]], lighter(glass, 0.5));
    stroke(c, metal, 0.045, () => { c.moveTo(-0.38, 0.6); c.lineTo(-0.5, 1.15); c.lineTo(-0.3, 1.65); c.moveTo(0.38, 0.6); c.lineTo(0.5, 1.15); c.lineTo(0.3, 1.65); c.moveTo(-0.14, 0.6); c.lineTo(-0.18, 1.15); c.lineTo(-0.11, 1.65); c.moveTo(0.14, 0.6); c.lineTo(0.18, 1.15); c.lineTo(0.11, 1.65); c.moveTo(-0.5, 1.15); c.lineTo(0.5, 1.15); });
    c.fillStyle = metal; c.fillRect(-0.46, 0.52, 0.92, 0.1); c.fillRect(-0.36, 1.63, 0.72, 0.1); poly(c, [[-0.24, 1.73], [0.24, 1.73], [0, 1.98]], metal);
  });
}
export function mosque(c: Ctx, W: number, base: number, s: number, col: string) {
  c.fillStyle = col;
  const dome = (x: number, w: number, h: number) => { c.beginPath(); c.moveTo(x - w, base); c.lineTo(x - w, base - h); c.bezierCurveTo(x - w * 1.25, base - h - w * 0.75, x - w * 0.25, base - h - w * 1.05, x, base - h - w * 1.6); c.bezierCurveTo(x + w * 0.25, base - h - w * 1.05, x + w * 1.25, base - h - w * 0.75, x + w, base - h); c.lineTo(x + w, base); c.closePath(); c.fillStyle = col; c.fill(); };
  const minaret = (x: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(x - w / 2, base - h, w, h); c.fillRect(x - w * 0.85, base - h * 0.72, w * 1.7, w * 0.35); c.fillRect(x - w * 0.8, base - h, w * 1.6, w * 0.3); c.beginPath(); c.moveTo(x - w * 0.55, base - h); c.quadraticCurveTo(x - w * 0.4, base - h - w, x, base - h - w * 1.9); c.quadraticCurveTo(x + w * 0.4, base - h - w, x + w * 0.55, base - h); c.fill(); };
  const m = W / 2; dome(m, 105 * s, 95 * s); dome(m - 200 * s, 62 * s, 62 * s); dome(m + 200 * s, 62 * s, 62 * s); dome(m - 355 * s, 45 * s, 42 * s); dome(m + 355 * s, 45 * s, 42 * s); for (const d of [-1, 1]) { minaret(m + d * 285 * s, 26 * s, 235 * s); minaret(m + d * 435 * s, 22 * s, 180 * s); }
}
export function house(c: Ctx, x: number, base: number, s: number, wall: string, roof: string, door: string, glass: string) {
  at(c, x, base, 0, s, () => {
    c.fillStyle = darker(roof, 0.25); c.fillRect(0.38, -1.42, 0.17, 0.45); c.fillStyle = wall; c.fillRect(-0.78, -0.88, 1.56, 0.88); poly(c, [[-0.78, -0.86], [0, -1.5], [0.78, -0.86]], wall); c.fillStyle = "rgba(0,0,0,0.05)"; c.fillRect(0, -0.88, 0.78, 0.88);
    stroke(c, roof, 0.13, () => { c.moveTo(-0.95, -0.77); c.lineTo(0, -1.56); c.lineTo(0.95, -0.77); }); c.fillStyle = door; roundRect(c, -0.16, -0.54, 0.32, 0.54, 0.05); c.fill(); c.fillRect(-0.16, -0.3, 0.32, 0.3); disc(c, 0.09, -0.26, 0.022, "#f4d06f");
    for (const wx of [-0.62, 0.32]) { c.fillStyle = "#ffffff"; c.fillRect(wx - 0.02, -0.6, 0.34, 0.34); c.fillStyle = glass; c.fillRect(wx + 0.015, -0.565, 0.27, 0.27); stroke(c, "#ffffff", 0.025, () => { c.moveTo(wx + 0.15, -0.57); c.lineTo(wx + 0.15, -0.29); c.moveTo(wx + 0.02, -0.43); c.lineTo(wx + 0.28, -0.43); }); }
    disc(c, 0, -1.08, 0.13, "#ffffff"); disc(c, 0, -1.08, 0.1, glass); heart(c, 0, -0.42, 0.1, lighter(door, 0.65));
  });
}
export function teddy(c: Ctx, x: number, y: number, s: number, col: string, inner: string, hat?: string) {
  at(c, x, y, 0, s, () => {
    for (const d of [-1, 1]) { disc(c, d * 0.68, -0.68, 0.33, col); disc(c, d * 0.68, -0.68, 0.18, inner); }
    oval(c, 0, 0, 1, 0.92, col); oval(c, 0, 0.3, 0.45, 0.36, inner); for (const d of [-1, 1]) { disc(c, d * 0.38, -0.12, 0.085, "#3a2a24"); disc(c, d * 0.38 - 0.03, -0.15, 0.028, "#ffffff"); oval(c, d * 0.62, 0.2, 0.15, 0.1, alpha("#ff8f8f", 0.45)); }
    oval(c, 0, 0.16, 0.13, 0.09, "#3a2a24"); stroke(c, "#3a2a24", 0.04, () => { c.moveTo(0, 0.22); c.lineTo(0, 0.34); c.moveTo(-0.16, 0.36); c.quadraticCurveTo(-0.08, 0.46, 0, 0.34); c.quadraticCurveTo(0.08, 0.46, 0.16, 0.36); });
    if (hat) { poly(c, [[-0.36, -0.8], [0.36, -0.8], [0, -1.7]], hat); for (const [a, b] of [[-0.12, -1.0], [0.12, -1.05], [0, -1.32]]) disc(c, a, b, 0.055, "#ffffff"); disc(c, 0, -1.7, 0.12, lighter(hat, 0.5)); }
  });
}
export function rocket(c: Ctx, x: number, y: number, s: number, turn: number, body: string, trim: string, glass: string) {
  at(c, x, y, turn, s, () => {
    c.beginPath(); c.moveTo(-0.24, 0.72); c.quadraticCurveTo(-0.3, 1.2, 0, 1.6); c.quadraticCurveTo(0.3, 1.2, 0.24, 0.72); c.fillStyle = down(c, 0.7, 1.6, "#ffe27a", "#ff9d3b", "#f2563a"); c.fill();
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 0.36, 0.12); c.quadraticCurveTo(d * 0.82, 0.38, d * 0.74, 0.92); c.quadraticCurveTo(d * 0.52, 0.68, d * 0.28, 0.68); c.fillStyle = trim; c.fill(); }
    c.beginPath(); c.moveTo(0, -1.2); c.bezierCurveTo(0.55, -0.7, 0.55, 0.2, 0.3, 0.74); c.lineTo(-0.3, 0.74); c.bezierCurveTo(-0.55, 0.2, -0.55, -0.7, 0, -1.2); c.fillStyle = body; c.fill();
    c.save(); c.clip(); c.fillStyle = trim; c.fillRect(-1, -1.3, 2, 0.6); c.fillStyle = "rgba(0,0,0,0.07)"; c.fillRect(0.14, -1.3, 1, 2.2); c.restore(); disc(c, 0, -0.22, 0.24, trim); disc(c, 0, -0.22, 0.17, glass); disc(c, -0.05, -0.28, 0.05, "#ffffff"); c.fillStyle = darker(trim, 0.2); c.fillRect(-0.3, 0.68, 0.6, 0.1);
  });
}
export function planet(c: Ctx, x: number, y: number, r: number, col: string, ring?: string) {
  if (ring) stroke(c, ring, r * 0.13, () => c.ellipse(x, y, r * 1.7, r * 0.45, -0.35, Math.PI * 0.93, Math.PI * 2.07));
  disc(c, x, y, r, col); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); oval(c, x, y + r * 0.35, r * 1.2, r * 0.17, lighter(col, 0.22), -0.25); oval(c, x, y - r * 0.3, r * 1.2, r * 0.12, darker(col, 0.1), -0.25); disc(c, x + r * 0.55, y + r * 0.45, r * 1.05, "rgba(0,0,0,0.1)"); c.restore();
  if (ring) stroke(c, ring, r * 0.13, () => c.ellipse(x, y, r * 1.7, r * 0.45, -0.35, 0.07 * Math.PI, 0.93 * Math.PI));
}
export function rainbow(c: Ctx, x: number, y: number, r: number, cols: string[]) {
  cols.forEach((col, i) => stroke(c, col, r * 0.095, () => c.arc(x, y, r * (1 - i * 0.1), Math.PI, 0)));
}
export function sun(c: Ctx, x: number, y: number, r: number, col: string, face = false) {
  for (let i = 0; i < 14; i++) at(c, x, y, (i / 14) * TAU, r, () => poly(c, [[1.12, -0.14], [i % 2 ? 1.42 : 1.62, 0], [1.12, 0.14]], lighter(col, 0.12)));
  disc(c, x, y, r, shine(c, x - r * 0.3, y - r * 0.3, r * 1.5, lighter(col, 0.35), col));
  if (face) at(c, x, y, 0, r, () => { for (const d of [-1, 1]) { disc(c, d * 0.32, -0.1, 0.075, "#6b3d14"); oval(c, d * 0.52, 0.16, 0.14, 0.09, alpha("#ff7043", 0.45)); } stroke(c, "#6b3d14", 0.05, () => c.arc(0, 0.06, 0.32, 0.35, Math.PI - 0.35)); });
}
export function pumpkin(c: Ctx, x: number, y: number, s: number, col: string, face = true) {
  at(c, x, y, 0, s, () => {
    c.beginPath(); c.moveTo(-0.06, -0.62); c.quadraticCurveTo(-0.02, -0.95, 0.2, -1.02); c.lineTo(0.28, -0.9); c.quadraticCurveTo(0.12, -0.82, 0.12, -0.6); c.fillStyle = "#5d7a3a"; c.fill();
    for (const [dx, w, k] of [[-0.62, 0.42, 0.16], [0.62, 0.42, 0.16], [-0.34, 0.46, 0.07], [0.34, 0.46, 0.07], [0, 0.46, 0]]) oval(c, dx, 0, w, 0.68, darker(col, k));
    if (face) { const f = "#3b1c10"; poly(c, [[-0.5, -0.05], [-0.33, -0.34], [-0.15, -0.05]], f); poly(c, [[0.5, -0.05], [0.33, -0.34], [0.15, -0.05]], f); poly(c, [[-0.07, 0.1], [0, -0.03], [0.07, 0.1]], f); poly(c, [[-0.58, 0.15], [-0.38, 0.24], [-0.28, 0.15], [-0.14, 0.27], [0, 0.18], [0.14, 0.27], [0.28, 0.15], [0.38, 0.24], [0.58, 0.15], [0.38, 0.46], [0.24, 0.38], [0.1, 0.5], [-0.1, 0.42], [-0.26, 0.48], [-0.38, 0.4]], f); }
  });
}
export function bat(c: Ctx, x: number, y: number, s: number, col: string, turn = 0) {
  at(c, x, y, turn, s, () => { c.beginPath(); c.moveTo(0, -0.16); c.lineTo(0.09, -0.32); c.lineTo(0.15, -0.12); c.quadraticCurveTo(0.5, -0.52, 1.1, -0.42); c.quadraticCurveTo(0.92, -0.16, 0.95, 0.12); c.quadraticCurveTo(0.72, -0.06, 0.55, 0.18); c.quadraticCurveTo(0.35, 0.02, 0, 0.42); c.quadraticCurveTo(-0.35, 0.02, -0.55, 0.18); c.quadraticCurveTo(-0.72, -0.06, -0.95, 0.12); c.quadraticCurveTo(-0.92, -0.16, -1.1, -0.42); c.quadraticCurveTo(-0.5, -0.52, -0.15, -0.12); c.lineTo(-0.09, -0.32); c.closePath(); c.fillStyle = col; c.fill(); });
}
export function egg(c: Ctx, x: number, y: number, s: number, turn: number, col: string, a: string, b: string) {
  at(c, x, y, turn, s, () => {
    c.beginPath(); c.moveTo(0, -1); c.bezierCurveTo(0.5, -1, 0.76, -0.2, 0.76, 0.22); c.bezierCurveTo(0.76, 0.7, 0.42, 1, 0, 1); c.bezierCurveTo(-0.42, 1, -0.76, 0.7, -0.76, 0.22); c.bezierCurveTo(-0.76, -0.2, -0.5, -1, 0, -1); c.fillStyle = col; c.fill(); c.save(); c.clip();
    c.fillStyle = a; c.fillRect(-1, -0.42, 2, 0.17); c.fillRect(-1, 0.42, 2, 0.17); stroke(c, b, 0.09, () => { for (let i = -4; i <= 4; i++) c.lineTo(i * 0.2, i % 2 ? 0.0 : 0.2); }); for (let i = -3; i <= 3; i++) { disc(c, i * 0.25, -0.62, 0.05, b); disc(c, i * 0.25, 0.76, 0.05, b); } oval(c, 0.5, 0.2, 0.42, 1, "rgba(0,0,0,0.05)"); c.restore(); oval(c, -0.32, -0.45, 0.1, 0.22, "rgba(255,255,255,0.5)", 0.4);
  });
}
export function gradCap(c: Ctx, x: number, y: number, s: number, col: string, tassel: string, turn = -0.12) {
  at(c, x, y, turn, s, () => {
    c.beginPath(); c.moveTo(-0.52, 0.02); c.lineTo(-0.52, 0.42); c.quadraticCurveTo(0, 0.72, 0.52, 0.42); c.lineTo(0.52, 0.02); c.closePath(); c.fillStyle = darker(col, 0.25); c.fill(); poly(c, [[0, -0.48], [1.05, -0.06], [0, 0.36], [-1.05, -0.06]], col); poly(c, [[0, -0.48], [1.05, -0.06], [0, -0.06]], alpha("#ffffff", 0.08));
    stroke(c, tassel, 0.04, () => { c.moveTo(0, -0.06); c.quadraticCurveTo(0.5, -0.02, 0.78, 0.08); c.lineTo(0.78, 0.5); }); disc(c, 0, -0.06, 0.055, tassel); poly(c, [[0.72, 0.48], [0.84, 0.48], [0.89, 0.82], [0.67, 0.82]], tassel);
  });
}
export function paperLantern(c: Ctx, x: number, top: number, s: number, drop: number, col: string, trim: string) {
  stroke(c, trim, 3, () => { c.moveTo(x, top); c.lineTo(x, top + drop); }); glow(c, x, top + drop + s * 0.72, s * 1.7, "#ffb347", 0.35);
  at(c, x, top + drop, 0, s, () => { oval(c, 0, 0.72, 0.95, 0.68, shine(c, 0, 0.72, 1, lighter(col, 0.22), darker(col, 0.12))); for (const w of [0.3, 0.64]) stroke(c, alpha(trim, 0.55), 0.022, () => c.ellipse(0, 0.72, w, 0.68, 0, 0, TAU)); c.fillStyle = trim; roundRect(c, -0.36, -0.02, 0.72, 0.13, 0.04); c.fill(); roundRect(c, -0.36, 1.33, 0.72, 0.13, 0.04); c.fill(); for (let i = -3; i <= 3; i++) stroke(c, trim, 0.03, () => { c.moveTo(i * 0.075, 1.46); c.lineTo(i * 0.085, 1.98); }); });
}
export function menorah(c: Ctx, x: number, base: number, s: number, metal: string, wax: string) {
  at(c, x, base, 0, s, () => {
    for (const r of [0.28, 0.54, 0.8, 1.06]) stroke(c, metal, 0.06, () => c.arc(0, -1.1, r, 0, Math.PI)); stroke(c, metal, 0.08, () => { c.moveTo(0, 0); c.lineTo(0, -1.28); }); poly(c, [[-0.42, 0.06], [0.42, 0.06], [0.2, -0.12], [-0.2, -0.12]], metal);
    for (const cx of [-1.06, -0.8, -0.54, -0.28, 0, 0.28, 0.54, 0.8, 1.06]) { const t = cx ? -1.13 : -1.3; c.fillStyle = metal; c.fillRect(cx - 0.075, t - 0.03, 0.15, 0.08); c.fillStyle = wax; c.fillRect(cx - 0.04, t - 0.33, 0.08, 0.3); flame(c, cx, t - 0.42, 0.075); }
  });
}
/** Cloud of colour powder. */
export function powder(c: Ctx, x: number, y: number, r: number, col: string, q: Rng) {
  for (let i = 0; i < 34; i++) { const a = q() * TAU; const d = Math.sqrt(q()) * r * 0.62; const s = r * (0.16 + q() * 0.34); const px = x + Math.cos(a) * d; const py = y + Math.sin(a) * d; c.fillStyle = shine(c, px, py, s, alpha(mix(col, "#ffffff", q() * 0.22), 0.34), alpha(col, 0)); c.fillRect(px - s, py - s, s * 2, s * 2); }
  for (let i = 0; i < 80; i++) { const a = q() * TAU; const d = r * (0.35 + q() * 0.85); disc(c, x + Math.cos(a) * d, y + Math.sin(a) * d, 1.2 + q() * q() * 9, alpha(col, 0.35 + q() * 0.55)); }
}
/** Pale watercolour stain behind flowers. */
export function wash(c: Ctx, x: number, y: number, r: number, col: string, q: Rng, strength = 0.12) {
  for (let i = 0; i < 9; i++) { c.beginPath(); const ox = (q() - 0.5) * r * 0.5; const oy = (q() - 0.5) * r * 0.4; const n = 12; const R = Array.from({ length: n }, () => r * (0.6 + q() * 0.45)); const pt = (k: number) => { const a = (k / n) * TAU; return [x + ox + Math.cos(a) * R[k % n], y + oy + Math.sin(a) * R[k % n] * 0.8]; }; for (let k = 0; k <= n; k++) { const [a, b] = pt(k); const [d, e] = pt(k + 1); if (!k) c.moveTo((a + d) / 2, (b + e) / 2); else c.quadraticCurveTo(a, b, (a + d) / 2, (b + e) / 2); } c.fillStyle = alpha(col, strength); c.fill(); }
}
export function paper(c: Ctx, W: number, H: number, q: Rng, dark = false) {
  for (let i = 0; i < 1100; i++) { c.fillStyle = dark ? `rgba(255,255,255,${q() * 0.022})` : `rgba(90,70,50,${q() * 0.028})`; const s = 1 + q() * 3; c.fillRect(q() * W, q() * H, s * (1 + q() * 4), s * 0.7); }
}
export function basket(c: Ctx, x: number, base: number, s: number, col: string, cloth: string) {
  at(c, x, base, 0, s, () => {
    stroke(c, darker(col, 0.2), 0.09, () => c.ellipse(0, -0.62, 0.62, 0.72, 0, Math.PI, 0)); c.beginPath(); c.moveTo(-0.85, -0.66); c.lineTo(-0.68, 0); c.lineTo(0.68, 0); c.lineTo(0.85, -0.66); c.closePath(); c.fillStyle = col; c.fill(); c.save(); c.clip(); for (let r = 0; r < 5; r++) for (let k = -7; k < 7; k++) { c.fillStyle = (r + k) % 2 ? alpha("#ffffff", 0.14) : "rgba(60,30,0,0.12)"; c.fillRect(k * 0.14, -0.66 + r * 0.14, 0.14, 0.14); } c.restore();
    c.beginPath(); c.moveTo(-0.92, -0.7); c.quadraticCurveTo(0, -0.86, 0.92, -0.7); for (let i = 0; i <= 6; i++) c.lineTo(0.92 - (i * 1.84) / 6, i % 2 ? -0.32 : -0.5); c.closePath(); c.fillStyle = cloth; c.fill(); for (let i = -3; i <= 3; i++) disc(c, i * 0.26, -0.58, 0.045, "#ffffff");
  });
}

// ----------------------------------------------------------------- frames
export function frame(c: Ctx, x: number, y: number, w: number, h: number, col: string | CanvasGradient, width: number, r = 0) {
  roundRect(c, x, y, w, h, r); c.strokeStyle = col; c.lineWidth = width; c.stroke();
}
/** Stepped corners and fans, in the style of the 1920s. */
export function decoFrame(c: Ctx, W: number, H: number, col: string | CanvasGradient, m = 44) {
  c.strokeStyle = col; c.lineJoin = "miter"; c.lineCap = "butt";
  const path = (d: number, k: number) => { c.beginPath(); c.moveTo(d + k * 2, d); c.lineTo(W - d - k * 2, d); c.lineTo(W - d - k * 2, d + k); c.lineTo(W - d - k, d + k); c.lineTo(W - d - k, d + k * 2); c.lineTo(W - d, d + k * 2); c.lineTo(W - d, H - d - k * 2); c.lineTo(W - d - k, H - d - k * 2); c.lineTo(W - d - k, H - d - k); c.lineTo(W - d - k * 2, H - d - k); c.lineTo(W - d - k * 2, H - d); c.lineTo(d + k * 2, H - d); c.lineTo(d + k * 2, H - d - k); c.lineTo(d + k, H - d - k); c.lineTo(d + k, H - d - k * 2); c.lineTo(d, H - d - k * 2); c.lineTo(d, d + k * 2); c.lineTo(d + k, d + k * 2); c.lineTo(d + k, d + k); c.lineTo(d + k * 2, d + k); c.closePath(); c.stroke(); };
  c.lineWidth = 6; path(m, 34); c.lineWidth = 2.5; path(m + 18, 34);
}
export function fan(c: Ctx, x: number, y: number, r: number, col: string | CanvasGradient, from: number, to: number, n = 9) {
  c.strokeStyle = col; c.lineCap = "round"; for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; c.lineWidth = i % 2 ? 2 : 4; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.22, y + Math.sin(a) * r * 0.22); c.lineTo(x + Math.cos(a) * r * (i % 2 ? 0.82 : 1), y + Math.sin(a) * r * (i % 2 ? 0.82 : 1)); c.stroke(); }
  c.lineWidth = 3; for (const k of [0.22, 0.6]) { c.beginPath(); c.arc(x, y, r * k, from, to); c.stroke(); }
}
/** A pointed arch window, as on wedding cards. */
export function archPath(c: Ctx, x: number, y: number, w: number, h: number) {
  const m = x + w / 2; const s = Math.min(h * 0.3, w * 0.42);
  c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + s); c.bezierCurveTo(x, y + s * 0.42, x + w * 0.22, y + s * 0.36, x + w * 0.3, y + s * 0.3); c.bezierCurveTo(x + w * 0.4, y + s * 0.22, m - w * 0.02, y + s * 0.14, m, y);
  c.bezierCurveTo(m + w * 0.02, y + s * 0.14, x + w * 0.6, y + s * 0.22, x + w * 0.7, y + s * 0.3); c.bezierCurveTo(x + w * 0.78, y + s * 0.36, x + w, y + s * 0.42, x + w, y + s); c.lineTo(x + w, y + h); c.closePath();
}

// ----------------------------------------------------------------- stickers
export const STICKERS: { id: string; label: string; draw: (c: Ctx, s: number) => void }[] = [
  { id: "balloon", label: "Balloon", draw: (c, s) => balloon(c, 0, -s * 0.12, s * 0.36, "#ef5b6b", { string: 0.7 }) },
  { id: "cake", label: "Cake", draw: (c, s) => cake(c, 0, s * 0.42, s * 0.42, "#f29cb7", "#fff6ec", "#e4587c") },
  { id: "gift", label: "Gift", draw: (c, s) => gift(c, 0, s * 0.45, s * 0.55, "#4c9be8", "#ffd45c") },
  { id: "heart", label: "Heart", draw: (c, s) => heart(c, 0, s * 0.08, s * 0.68, "#e8475f") },
  { id: "star", label: "Star", draw: (c, s) => star(c, 0, 0, s * 0.46, "#ffc83d") },
  { id: "rose", label: "Rose", draw: (c, s) => { leaf(c, s * 0.1, s * 0.12, s * 0.42, 0.6, "#5f9468"); leaf(c, -s * 0.1, s * 0.12, s * 0.42, 2.6, "#4f8359"); rose(c, 0, 0, s * 0.36, "#d6576f"); } },
  { id: "daisy", label: "Daisy", draw: (c, s) => daisy(c, 0, 0, s * 0.45, "#ffffff", "#f7b733") },
  { id: "marigold", label: "Marigold", draw: (c, s) => marigold(c, 0, 0, s * 0.44, "#f59a23") },
  { id: "lotus", label: "Lotus", draw: (c, s) => lotus(c, 0, s * 0.25, s * 0.5, "#ea7fa5") },
  { id: "diya", label: "Diya", draw: (c, s) => diya(c, 0, s * 0.2, s * 0.42, "#b5532d", "#ffd45c") },
  { id: "rangoli", label: "Rangoli", draw: (c, s) => mandala(c, 0, 0, s * 0.48, ["#e63f7a", "#ffc93c", "#1fa6a0", "#6a3fa0"]) },
  { id: "kite", label: "Kite", draw: (c, s) => kite(c, 0, -s * 0.2, s * 0.28, 0.35, "#ef5b6b", "#ffc83d", "#3f8fd2") },
  { id: "moon", label: "Moon", draw: (c, s) => crescent(c, s * 0.05, 0, s * 0.42, "#f3c65b") },
  { id: "tree", label: "Tree", draw: (c, s) => pine(c, 0, s * 0.48, s * 0.95, "#2f7a55", 0.9) },
  { id: "snowflake", label: "Snowflake", draw: (c, s) => snowflake(c, 0, 0, s * 0.44, "#8fc7ea", 0.08) },
  { id: "teddy", label: "Teddy", draw: (c, s) => teddy(c, 0, s * 0.12, s * 0.36, "#c99468", "#f1d9bd", "#4c9be8") },
  { id: "rocket", label: "Rocket", draw: (c, s) => rocket(c, 0, -s * 0.05, s * 0.34, 0.45, "#f7f7fb", "#ef5b6b", "#7cc7f2") },
  { id: "rainbow", label: "Rainbow", draw: (c, s) => rainbow(c, 0, s * 0.2, s * 0.44, ["#ef5b6b", "#ff9d3b", "#ffd45c", "#6cc07a", "#5aa9e6"]) },
  { id: "sun", label: "Sun", draw: (c, s) => sun(c, 0, 0, s * 0.29, "#ffc22e", true) },
  { id: "pumpkin", label: "Pumpkin", draw: (c, s) => pumpkin(c, 0, s * 0.08, s * 0.42, "#ee7d23") },
  { id: "cheers", label: "Cheers", draw: (c, s) => { flute(c, -s * 0.17, 0, s * 0.34, 0.25, "#c79a3b", "#f2cf72"); flute(c, s * 0.17, 0, s * 0.34, -0.25, "#c79a3b", "#f2cf72"); } },
  { id: "gradcap", label: "Cap", draw: (c, s) => gradCap(c, 0, 0, s * 0.42, "#2f3e66", "#f2b632") },
  { id: "house", label: "House", draw: (c, s) => house(c, 0, s * 0.45, s * 0.52, "#fbeedd", "#d9634b", "#3f7f7a", "#9fd3e6") },
  { id: "bow", label: "Bow", draw: (c, s) => bow(c, 0, -s * 0.1, s * 0.42, "#d64550") },
];
