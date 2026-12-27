// Weddings, ceremonies and festivals from many traditions.
import * as A from "./art";
import * as B from "./art2";
import { fill, inset, isDark, L, P, rays, sheet, small, type Design } from "./designKit";
const { PI } = Math;

export const FESTIVAL: Design[] = [
  {
    id: "elephants", name: "Royal elephants", font: "classic", metal: true, look: L({ headSize: 90, headLine: 1.15 }), frame: "arch", safe: inset(170, 270, 450),
    palettes: [P("Maroon", "#7a1730", "#fff1da", "#f3ca7c", ["#e3b75e", "#c93a4a", "#f39a2b", "#8f2440"]), P("Ivory", "#fdf5e4", "#5b2430", "#a83a45", ["#cf9f45", "#c2304a", "#ee8f3a", "#f4e3c0"]), P("Teal", "#0f4f55", "#fdf3df", "#f0cb80", ["#e0b65c", "#d9486a", "#f39a3b", "#17626a"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); const g = A.gold(c, 0, 0, W, H, p.c[0]); A.lineMandala(c, W / 2, 0, 235 * k, A.alpha(p.c[0], 0.75), 2.6); A.lineMandala(c, W / 2, 0, 150 * k, A.alpha(p.c[0], 0.9), 2.6); A.frame(c, 30, 30, W - 60, H - 60, g, 6); A.frame(c, 46, 46, W - 92, H - 92, g, 2);
      A.toran(c, W, 52, [p.c[2], A.lighter(p.c[2], 0.25)], "#4f8a3f", { len: 2.2 * k, r: 20 * z, drops: 9 }); c.fillStyle = p.c[3]; c.fillRect(46, H - 118 * k, W - 92, 72 * k); for (let i = 0; i < 18; i++) A.lotus(c, 75 + i * 50, H - 62 * k, 21, p.c[0]); c.fillStyle = g; c.fillRect(46, H - 122 * k, W - 92, 5);
      B.royalElephant(c, 275, H - 122 * k, 158 * z, "#a9b0ba", p.c[1], "#f0c55e", -1); B.royalElephant(c, 725, H - 122 * k, 158 * z, "#a9b0ba", p.c[1], "#f0c55e"); A.lotus(c, W / 2, H - 130 * k, 60 * z, p.c[2]);
    },
  },
  {
    id: "peacock", name: "Peacocks", font: "classic", look: L({ headSize: 94, headLine: 1.14 }), frame: "arch", safe: inset(160, 210, 500),
    palettes: [P("Cream", "#fcf6e6", "#1f4552", "#a8762a", ["#c9a04a", "#1a8a92", "#e6cf9a", "#d9486a"]), P("Peacock", "#0c4452", "#fdf4de", "#f0cb80", ["#e0b65c", "#1a8a92", "#17606c", "#f0708a"]), P("Rose", "#fbe9e6", "#5a2b40", "#a8762a", ["#c9a04a", "#b8486a", "#f0ccc2", "#1a8a92"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); const g = A.gold(c, 0, 0, W, H, p.c[0]); A.archPath(c, 70, 60 * k, W - 140, H + 60); c.strokeStyle = g; c.lineWidth = 7; c.stroke(); A.archPath(c, 90, 85 * k, W - 180, H + 60); c.lineWidth = 2.4; c.stroke(); for (const f of [1, -1]) { c.save(); if (f < 0) { c.translate(W, 0); c.scale(-1, 1); } B.peacockFeather(c, 0, 0, 260 * z, 2.35); B.peacockFeather(c, 0, 0, 215 * z, 1.95); B.peacockFeather(c, 0, 0, 215 * z, 2.75); c.restore(); }
      A.lineMandala(c, W / 2, H + 10, 200 * z, A.alpha(p.c[0], 0.55), 2.4); B.peacock(c, 270, H - 60 * k, 172 * z, -1); B.peacock(c, 730, H - 60 * k, 172 * z); A.lotus(c, W / 2, H - 70 * k, 88 * z, p.c[3]); A.lotus(c, 150, H - 26 * k, 50 * z, p.c[3]); A.lotus(c, 850, H - 26 * k, 50 * z, p.c[3]);
    },
  },
  {
    id: "om", name: "Om & hibiscus", font: "classic", look: L({ headSize: 92, headLine: 1.14 }), frame: "circle", safe: inset(150, 440, 270),
    palettes: [P("Saffron", "#fff0d6", "#5a2414", "#c0391f", ["#d9481f", "#f59a1f", "#d2263a", "#4f8a3f"]), P("Red", "#9c1a24", "#fff2d8", "#ffd27a", ["#ffd27a", "#f59a1f", "#ff6a5a", "#5f9a4a"]), P("White", "#fffdf8", "#4a2a22", "#b8402a", ["#c8481f", "#f0a93a", "#d2263a", "#5a8f4a"])],
    paint(c, { W, H, p, k, r }) {
      const z = small(k); fill(c, W, H, A.shine(c, W / 2, 230 * k, H * 0.9, A.lighter(p.bg, 0.2), p.bg)); A.paper(c, W, H, r); const cy = 230 * k; rays(c, W / 2, cy, 238 * k, 36, A.alpha(p.c[1], 0.22)); A.disc(c, W / 2, cy, 168 * z, A.alpha(p.c[1], 0.22)); A.lineMandala(c, W / 2, cy, 190 * z, A.alpha(p.c[0], 0.7), 2.6); A.disc(c, W / 2, cy, 118 * z, A.lighter(p.bg, isDark(p.bg) ? 0.1 : 0.5)); c.font = `400 ${190 * z}px "FJ Tiro"`; c.textAlign = "center"; c.fillStyle = p.c[0]; c.fillText("ॐ", W / 2, cy + 62 * z);
      A.toran(c, W, 14, [p.c[1], A.lighter(p.c[1], 0.3)], p.c[3], { len: 1.6 * k, r: 19 * z, drops: 11 }); for (const f of [1, -1]) { const X = (x: number) => (f > 0 ? x : W - x); for (const [a, l] of [[-0.35, 170], [-0.9, 170], [-1.45, 150]]) A.leaf(c, X(95), H - 85 * k, l * z, f > 0 ? a : PI - a, p.c[3], 0.36); B.hibiscus(c, X(110), H - 105 * k, 96 * z, p.c[2], 0.3 * f); B.hibiscus(c, X(255), H - 62 * k, 62 * z, A.lighter(p.c[2], 0.12), 0.9); }
      const mod = (x: number, y: number, s: number) => A.at(c, x, y, 0, s, () => { c.beginPath(); c.moveTo(0, -1); c.bezierCurveTo(0.2, -0.5, 0.9, -0.3, 0.8, 0.25); c.quadraticCurveTo(0.6, 0.55, 0, 0.55); c.quadraticCurveTo(-0.6, 0.55, -0.8, 0.25); c.bezierCurveTo(-0.9, -0.3, -0.2, -0.5, 0, -1); c.closePath(); c.fillStyle = "#fff4e2"; c.fill(); for (const d of [-0.5, -0.25, 0, 0.25, 0.5]) A.stroke(c, "#e6cda8", 0.045, () => { c.moveTo(0, -0.9); c.quadraticCurveTo(d * 0.8, -0.3, d * 1.2, 0.42); }); }); A.oval(c, W / 2, H - 48 * k, 165 * z, 22 * k, A.gold(c, 330, 0, 670, 0, "#d9a441")); for (const [x, y] of [[-90, 78], [0, 78], [90, 78], [-45, 122], [45, 122], [0, 168]]) mod(W / 2 + x * z, H - y * k, 46 * z);
    },
  },
  {
    id: "kalash", name: "Kalash & banana leaf", font: "classic", look: L({ headSize: 92, headLine: 1.14 }), frame: "arch", safe: inset(200, 225, 455, 0, 25),
    palettes: [P("Cream", "#fef7e3", "#4a2a18", "#b03a22", ["#d9a441", "#b8322f", "#f59a1f", "#3f8a44", "#6fae58"]), P("Leaf", "#eaf3dc", "#23402a", "#a8461f", ["#d9a441", "#b8322f", "#f5a92f", "#2f7a3f", "#5fa055"]), P("Kumkum", "#8f1c2a", "#fff2da", "#ffd27a", ["#e6b858", "#ffd27a", "#f59a1f", "#4f9a4f", "#7fbf68"])],
    paint(c, { W, H, p, r, k }) {
      const z = small(k); fill(c, W, H, A.shine(c, W / 2, H * 0.55, H * 0.8, A.lighter(p.bg, 0.2), p.bg)); A.paper(c, W, H, r); const ban = (x: number, f: number) => { A.stroke(c, A.darker(p.c[4], 0.1), 46 * z, () => { c.moveTo(x, H + 10); c.lineTo(x, 330 * k); }); for (const [y, l, t] of [[330, 270, -1.12], [345, 205, -0.55], [372, 165, 0.15], [330, 300, -1.6], [560, 140, 0.75], [800, 130, -0.6]]) A.leaf(c, x, y * k, l * z, f > 0 ? t : PI - t, y % 20 ? p.c[4] : p.c[3], 0.2); }; ban(28, 1); ban(W - 28, -1);
      for (let i = 0; i < 15; i++) { const x = 30 + i * 67; A.leaf(c, x, 26 * k, 86 * z, PI / 2, i % 2 ? p.c[3] : p.c[4], 0.32); A.marigold(c, x + 33, 28 * k, 22 * z, p.c[2], i); } c.fillStyle = p.c[1]; c.fillRect(0, 14 * k, W, 12);
      for (let i = 0; i < 5; i++) A.oval(c, W / 2, H - 34 * k, (280 - i * 45) * z, (54 - i * 9) * k, [p.c[2], "#fff6e2", p.c[1] === "#ffd27a" ? "#c8322f" : p.c[1], p.c[2], "#fff6e2"][i]); B.kalash(c, W / 2, H - 48 * k, 172 * z, p.c[0], "#b8322f"); for (const d of [-1, 1]) A.diya(c, W / 2 + d * 215, H - 62 * k, 58 * z, "#b4502a", "#ffd45c");
    },
  },
  {
    id: "kolam", name: "Kolam", font: "classic", look: L({ headSize: 94, headLine: 1.14 }), frame: "circle", safe: inset(150, 430, 220),
    palettes: [P("Terracotta", "#a5482f", "#fff6ea", "#ffd9a0", ["#ffffff", "#ffd27a", "#8a3a26"]), P("Slate", "#33404a", "#fbf8f0", "#f2c47a", ["#ffffff", "#f2a24a", "#28333c"]), P("Rice white", "#fdf9ef", "#5a2f22", "#b0432a", ["#c0492c", "#e2952f", "#f6e8cd"])],
    paint(c, { W, H, p, k }) {
      fill(c, W, H, p.bg); const kol = (cx: number, cy: number, g: number, n: number, w: number) => { for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.abs(i) + Math.abs(j) <= n) { const x = cx + (i - j) * g; const y = cy + (i + j) * g; A.disc(c, x, y, w * 1.35, p.c[1]); if ((i + j) % 2 === 0) A.stroke(c, p.c[0], w, () => { for (let t = 0; t <= 48; t++) { const a = (t / 48) * PI * 2; const R = g * (1.02 + 0.36 * Math.cos(4 * a)); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } }); } for (let q = 0; q < 4; q++) A.at(c, cx, cy, (q * PI) / 2, 1, () => { const e = g * (2 * n + 1.1); A.stroke(c, p.c[0], w, () => { c.moveTo(0, -e + g * 0.7); c.bezierCurveTo(g * 0.9, -e - g * 0.2, g * 0.35, -e - g * 1.1, 0, -e - g * 1.5); c.bezierCurveTo(-g * 0.35, -e - g * 1.1, -g * 0.9, -e - g * 0.2, 0, -e + g * 0.7); }); }); };
      kol(W / 2, 226 * k, 30 * k, 2, 4.5); for (const x of [120, W - 120]) kol(x, 175 * k, 22 * k, 1, 4); for (const x of [150, 385, 615, 850]) kol(x, H - 118 * k, 24 * k, 1, 4); A.frame(c, 34, 34, W - 68, H - 68, p.c[0], 4); for (let x = 60; x < W - 40; x += 40) { A.disc(c, x, 50, 4, p.c[1]); A.disc(c, x, H - 50, 4, p.c[1]); }
    },
  },
  {
    id: "pookalam", name: "Pookalam", font: "classic", look: L({ headSize: 98, headLine: 1.14 }), frame: "circle", safe: inset(150, 160, 490),
    palettes: [P("Kasavu", "#fffaf0", "#4a2f1a", "#b8541f", ["#f5b52a", "#e8571f", "#d2264a", "#6a3aa0", "#3f9a4f", "#c9a04a"]), P("Leaf", "#eef5df", "#27432a", "#b8481f", ["#f7c23a", "#ee6a2a", "#d2264a", "#7a4ab0", "#4fa55a", "#c9a04a"]), P("Golden", "#f6c445", "#4a2410", "#9a2a1f", ["#fff6d8", "#e8571f", "#c21f3a", "#6a3aa0", "#2f8a4a", "#8a5a1a"])],
    paint(c, { W, H, p, k }) {
      fill(c, W, H, p.bg); const y = H + 40 * k; const R = 480 * k; const ring = (r0: number, r1: number, col: string, n: number, wave: number) => { const q = A.rng(Math.round(r0 * 10)); A.disc(c, W / 2, y, r0 * R, col); for (let i = 0; i < n; i++) { const a = PI + (i / n) * PI; const d = (r1 + (r0 - r1) * q()) * R; A.disc(c, W / 2 + Math.cos(a) * d, y + Math.sin(a) * d, 7 + q() * 6, q() > 0.5 ? A.lighter(col, 0.18) : A.darker(col, 0.1)); } if (wave) for (let i = 0; i < wave; i++) { const a = PI + ((i + 0.5) / wave) * PI; A.at(c, W / 2 + Math.cos(a) * r1 * R, y + Math.sin(a) * r1 * R, a + PI / 2, 1, () => A.oval(c, 0, -((r0 - r1) * R) / 2, (r1 * R * PI) / wave / 2.4, ((r0 - r1) * R) / 2, A.lighter(col, 0.3))); } };
      ring(1, 0.86, p.c[4], 150, 0); ring(0.86, 0.68, p.c[0], 170, 18); ring(0.68, 0.53, p.c[2], 130, 0); ring(0.53, 0.36, p.c[1], 100, 12); ring(0.36, 0.23, "#fffaf0", 60, 0); ring(0.23, 0, p.c[3], 40, 0); const g = A.gold(c, 0, 0, W, 0, p.c[5]); c.fillStyle = g; c.fillRect(0, 46 * k, W, 24 * k); c.fillRect(0, 80 * k, W, 6); c.fillRect(0, 30 * k, W, 6); for (const x of [165, 835]) { A.oval(c, x - (x > 500 ? 75 : -75) * 0, H - 30 * k, 0, 0, g); }
      const lamp = (x: number) => A.at(c, x, H - 30 * k, 0, 150 * (0.5 + 0.5 * k), () => { const m = A.gold(c, -0.4, -2, 0.4, 0, "#d9a441"); c.fillStyle = m; for (const [yy, w, h] of [[-0.12, 0.42, 0.12], [-0.22, 0.28, 0.1], [-1.5, 0.07, 1.3]]) c.fillRect(-w, yy, w * 2, h); A.oval(c, 0, -1.5, 0.46, 0.13, m); A.poly(c, [[-0.08, -1.55], [0, -2.0], [0.08, -1.55]], m); for (const d of [-0.36, 0, 0.36]) A.flame(c, d, -1.56, 0.2); }); lamp(85); lamp(W - 85);
    },
  },
  {
    id: "backwaters", name: "Backwaters", font: "script", look: L({ headSize: 130, headLine: 1.05, kickerSpacing: 4 }), frame: "circle", safe: inset(150, 190, 450, 0, 25),
    palettes: [P("Morning", "#fdebc8", "#4a3420", "#b0502a", ["#f59a4a", "#5fa8a0", "#3f8a5a", "#7a3f26"], undefined, "#8f3f24"), P("Sunset", "#f7a26a", "#4a1d2a", "#7a1f2f", ["#ffd98a", "#b8566a", "#5a2f4a", "#3f1a26"], undefined, "#5a1626"), P("Monsoon", "#dcebe6", "#24474a", "#a8582f", ["#f2c27a", "#7fb0ae", "#2f7a5c", "#5a3422"], undefined, "#1f5f60")],
    paint(c, { W, H, p, k }) {
      const z = small(k); const wy = H - 235 * k; fill(c, W, H, A.down(c, 0, wy, p.bg, A.lighter(p.bg, 0.25), A.mix(p.bg, p.c[0], 0.55))); A.disc(c, W / 2, wy - 20 * k, 135 * z, A.mix(p.c[0], "#ffffff", 0.25)); c.fillStyle = A.down(c, wy, H, A.mix(p.c[1], "#ffffff", 0.35), p.c[1]); c.fillRect(0, wy, W, H - wy); for (let i = 0; i < 12; i++) A.oval(c, W / 2 + Math.sin(i * 2.1) * 40, wy + (12 + i * 17) * k, (120 - i * 4) * z, 4 * k, A.alpha("#ffffff", 0.35));
      for (const [x, h, l] of [[-15, 330, 0.12], [62, 235, 0.08], [150, 165, 0.05]]) { B.palm(c, x, wy + 12 * k, h * z, l, A.darker(p.c[3], 0.05), p.c[2]); B.palm(c, W - x, wy + 12 * k, h * z, -l, A.darker(p.c[3], 0.05), p.c[2]); } for (const f of [1, -1]) { c.beginPath(); c.ellipse(f > 0 ? 60 : W - 60, wy + 16 * k, 215, 32 * k, 0, 0, PI * 2); c.fillStyle = p.c[2]; c.fill(); } B.snakeBoat(c, W / 2, H - 82 * k, 262 * z, p.c[3]); for (const y of [40, 20]) A.stroke(c, "rgba(255,255,255,0.4)", 4, () => { c.moveTo(250, H - y * k); c.quadraticCurveTo(500, H - (y + 14) * k, 750, H - y * k); });
    },
  },
  {
    id: "trishul", name: "Durga & Shiva", font: "classic", metal: true, look: L({ headSize: 94, headLine: 1.14 }), frame: "circle", safe: inset(155, 165, 480, 0, 20),
    palettes: [P("Sindoor", "#a3141f", "#fff2dc", "#ffd27a", ["#f0c05a", "#ff7a3a", "#ffffff", "#7a0f18"]), P("Himalaya", "#1f3558", "#f3f7ff", "#f2cf86", ["#e6c06a", "#5f86c0", "#ffffff", "#14253f"]), P("Marigold", "#fff1d2", "#5a1f1a", "#b0281f", ["#cf9a35", "#e8571f", "#c8322f", "#f7dca0"])],
    paint(c, { W, H, p, k, r }) {
      const z = small(k); fill(c, W, H, A.shine(c, W / 2, H - 300 * k, H * 0.9, A.lighter(p.bg, 0.16), p.bg)); const cy = H - 235 * k; rays(c, W / 2, cy, 700, 40, A.alpha(p.c[0], 0.1)); if (p.name === "Himalaya") { A.starField(c, W, H * 0.5, 90, r); A.poly(c, [[0, H], [0, H - 200 * k], [190, H - 330 * k], [350, H - 210 * k], [520, H - 380 * k], [690, H - 220 * k], [850, H - 320 * k], [W, H - 190 * k], [W, H]], A.lighter(p.bg, 0.12)); }
      A.lineMandala(c, W / 2, cy, 215 * z, A.alpha(p.c[0], 0.65), 2.6); A.disc(c, W / 2, cy, 118 * z, A.alpha(p.c[1], 0.35)); B.trident(c, W / 2, H - 26 * k, 430 * z, A.gold(c, 420, H - 450 * k, 580, H, p.c[0])); A.stroke(c, p.c[1], 7, () => { c.moveTo(W / 2 - 4, H - 285 * k); c.quadraticCurveTo(W / 2 + 60 * z, H - 260 * k, W / 2 + 48 * z, H - 195 * k); }); A.at(c, W / 2, H - 268 * k, 0, z, () => { A.poly(c, [[-34, -26], [0, 0], [-34, 26]], "#c8322f"); A.poly(c, [[34, -26], [0, 0], [34, 26]], "#c8322f"); });
      B.conch(c, 230, H - 135 * k, 92 * z, -0.15); B.conch(c, 770, H - 135 * k, 92 * z, PI + 0.15); for (const [x, s] of [[130, 62], [330, 58], [670, 58], [870, 62], [500, 76]]) A.lotus(c, x, H - 40 * k, s * z, p.name === "Himalaya" ? "#dce8ff" : p.c[1]); A.frame(c, 32, 32, W - 64, H - 64, A.gold(c, 0, 0, W, H, p.c[0]), 4, 8);
    },
  },
  {
    id: "krishna", name: "Flute & feather", font: "script", look: L({ headSize: 132, headLine: 1.05, kickerSpacing: 4 }), frame: "circle", safe: inset(150, 220, 460, 25, 30),
    palettes: [P("Butter", "#fff5d8", "#23406b", "#b0621f", ["#f0b43a", "#1f5fa8", "#c9713a", "#ffffff"], undefined, "#1f4f92"), P("Midnight", "#14264d", "#f8f3e2", "#f2cc7a", ["#f0c05a", "#3f7fd0", "#c9713a", "#ffffff"], undefined, "#ffe2a0"), P("Sky", "#e3f0fa", "#1f3a63", "#a85a1f", ["#f0b43a", "#2f6fb8", "#c9713a", "#ffffff"], undefined, "#1d4f96")],
    paint(c, { W, H, p, k, r, box }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[1], 0.18))); if (isDark(p.bg)) { A.starField(c, W, H * 0.7, 120, r, "#ffffff", box); } A.stroke(c, "#8a6a3a", 7, () => { c.moveTo(0, 60 * k); c.quadraticCurveTo(W / 2, 130 * k, W, 60 * k); }); for (let i = 0; i < 21; i++) { const x = 20 + i * 48; const y = (60 + 35 * Math.sin((x / W) * PI) + 6) * k; A.marigold(c, x, y, 22 * z, i % 2 ? p.c[0] : "#ee7a2a", i); if (i % 3 === 1) for (let j = 1; j < 4; j++) A.marigold(c, x, y + j * 32 * z, 17 * z, j % 2 ? "#ffffff" : p.c[0], j); }
      A.lineMandala(c, W / 2, H - 200 * k, 250 * z, A.alpha(p.c[0], 0.5), 2.4); B.peacockFeather(c, 560, H - 120 * k, 345 * z, 0.5); B.peacockFeather(c, 540, H - 120 * k, 300 * z, 0.86); B.clayPot(c, 350, H - 52 * k, 205 * z, p.c[2], "#fff0cf", "#fffdf6"); B.flute(c, 640, H - 105 * k, 215 * z, -0.16); for (const [x, s] of [[110, 50], [890, 50], [180, 34], [830, 34]]) A.lotus(c, x, H - 45 * k, s * z, "#f0809a");
    },
  },
  {
    id: "moonrise", name: "Moonrise", font: "script", metal: true, look: L({ headSize: 130, headLine: 1.05, kickerSpacing: 4 }), frame: "circle", safe: inset(150, 470, 230),
    palettes: [P("Red", "#6a1026", "#fff0dc", "#f7cf86", ["#f0c870", "#c8283f", "#4a0a1a"]), P("Blue", "#172450", "#f5f1e4", "#f2cf8a", ["#ecc97a", "#4a66b0", "#0f1838"]), P("Plum", "#451a4a", "#fbeef5", "#f4cf90", ["#ecc97a", "#a8488a", "#300f36"])],
    paint(c, { W, H, p, k, r, box }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.c[2], p.bg)); A.starField(c, W, H, 150, r, "#ffffff", box); const cy = 235 * k; A.glow(c, W / 2, cy, 400, p.c[0], 0.42); A.disc(c, W / 2, cy, 165 * z, A.shine(c, W / 2 - 50, cy - 50, 300 * z, "#fffdf0", "#f3dc9e")); for (const [x, y, s] of [[-50, -40, 32], [48, 28, 42], [-30, 70, 24], [70, -65, 20], [-90, 30, 18]]) A.disc(c, W / 2 + x * z, cy + y * z, s * z, "rgba(200,170,100,0.2)");
      const g = A.gold(c, 0, 0, W, H, p.c[0]); A.stroke(c, g, 8, () => c.arc(W / 2, cy, 198 * z, 0, PI * 2)); for (let i = 0; i < 28; i++) A.disc(c, W / 2 + Math.cos((i / 28) * PI * 2) * 215 * z, cy + Math.sin((i / 28) * PI * 2) * 215 * z, 6, g); A.cloud(c, 230, 330 * k, 78 * z, A.alpha("#ffffff", 0.16)); A.cloud(c, 800, 150 * k, 70 * z, A.alpha("#ffffff", 0.14));
      A.lineMandala(c, W / 2, H + 20 * k, 200 * z, A.alpha(p.c[0], 0.6), 2.4); for (const d of [-1, 1]) { A.diya(c, W / 2 + d * 200, H - 66 * k, 58 * z, "#b4502a", "#ffd45c"); A.lotus(c, W / 2 + d * 350, H - 50 * k, 56 * z, p.c[1]); } A.diya(c, W / 2, H - 80 * k, 70 * z, "#b4502a", "#ffd45c");
    },
  },
  {
    id: "bonfire", name: "Bonfire night", font: "brush", look: L({ headSize: 108, headLine: 1.2 }), frame: "circle", safe: inset(150, 160, 500),
    palettes: [P("Night", "#231a3f", "#fff1dc", "#ffbf5c", ["#ff8a3c", "#ffd05c", "#3a2a5f", "#120d26"]), P("Ember", "#4a1a1a", "#fff0da", "#ffc66a", ["#ff8a3c", "#ffd05c", "#6a2a22", "#260c0e"]), P("Teal", "#10363c", "#f7f5e4", "#ffc66a", ["#ff8a3c", "#ffd05c", "#1f4f54", "#081f24"])],
    paint(c, { W, H, p, r, k, box }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, A.darker(p.bg, 0.3), p.bg, A.mix(p.bg, p.c[0], 0.35))); A.starField(c, W, H * 0.6, 120, r, "#ffffff", box); B.hill(c, W, H, H - 145 * k, 50 * k, p.c[2]); for (const [x, l] of [[70, 0.12], [930, -0.12]]) B.sugarcane(c, x, H - 40 * k, 330 * z, l); B.hill(c, W, H, H - 75 * k, 25 * k, p.c[3]); B.campfire(c, W / 2, H - 62 * k, 200 * z); for (let i = 0; i < 40; i++) { const x = W / 2 + (r() - 0.5) * 420; const y = H - (150 + r() * 330) * k; A.disc(c, x, y, 2 + r() * 4, r() > 0.5 ? p.c[1] : p.c[0]); }
      B.dhol(c, 245, H - 95 * k, 74 * z, -0.12, "#b8322f", "#ffd05c"); A.at(c, 765, H - 62 * k, 0, z, () => { A.poly(c, [[-85, -40], [85, -40], [60, 10], [-60, 10]], "#c98a45"); for (let i = 0; i < 24; i++) A.disc(c, -72 + ((i * 41) % 146), -44 - ((i * 17) % 34), 12, ["#fff0c4", "#f2c46a", "#c97a3a"][i % 3]); });
    },
  },
  {
    id: "pongal", name: "Pongal pot", font: "classic", look: L({ headSize: 96, headLine: 1.14 }), frame: "circle", safe: inset(185, 170, 490, 0, 45),
    palettes: [P("Sun", "#fff0c4", "#5a2a14", "#c0411f", ["#f7a823", "#c96a34", "#5f9a45", "#ffffff"]), P("Green", "#e9f3d5", "#2a4424", "#b8481f", ["#f7b52f", "#c96a34", "#4f8f3f", "#ffffff"]), P("Red", "#a5281f", "#fff4dc", "#ffd77a", ["#ffc23f", "#d98a4a", "#6faa50", "#ffffff"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); rays(c, W / 2, H - 260 * k, H, 24, A.alpha(p.c[0], 0.14)); A.sun(c, W / 2, H - 265 * k, 158 * z, p.c[0]); for (const [x, l] of [[45, 0.07], [955, -0.07]]) B.sugarcane(c, x - (x > 500 ? 30 : 0), H - 30 * k, 520 * k, l); c.fillStyle = A.mix(p.c[1], "#ffffff", 0.35); c.fillRect(0, H - 70 * k, W, 70 * k); for (let i = 0; i < 13; i++) A.stroke(c, "#ffffff", 4.5, () => { const x = 38 + i * 77; c.moveTo(x, H - 60 * k); c.quadraticCurveTo(x + 30, H - 35 * k, x, H - 10 * k); c.quadraticCurveTo(x - 30, H - 35 * k, x, H - 60 * k); });
      B.clayPot(c, W / 2, H - 58 * k, 238 * z, p.c[1], "#fff4dc", "#ffffff"); for (const d of [-1, 1]) for (const a of [-0.9, -0.5, -0.1]) A.leaf(c, W / 2 + d * 130 * z, H - 250 * k, 90 * z, d > 0 ? a : PI - a, p.c[2], 0.2); for (const x of [265, 735]) { A.leaf(c, x, H - 60 * k, 120 * z, x < 500 ? PI + 0.4 : -0.4, p.c[2]); B.apple(c, x, H - 82 * k, 34 * z, "#e8a22f"); B.apple(c, x + (x < 500 ? 52 : -52), H - 76 * k, 30 * z, "#d9702f"); }
    },
  },
  {
    id: "dhol", name: "Dhol & wheat", font: "brush", look: L({ headSize: 108, headLine: 1.2 }), frame: "circle", safe: inset(145, 170, 470, 10, 50),
    palettes: [P("Harvest", "#fff2cf", "#54301a", "#c4461f", ["#e0a02f", "#c8322f", "#2f7f86", "#f7c84a"]), P("Phulkari", "#b8264a", "#fff3dc", "#ffd55c", ["#f7c23a", "#ff8a3c", "#2fa59a", "#ffe07a"]), P("Sky", "#dff0f7", "#27425f", "#c0481f", ["#dca03a", "#c8322f", "#e8782f", "#f7c84a"])],
    paint(c, { W, H, p, r, k }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[0], 0.3))); const ph = (x: number, y: number, s: number) => { for (let i = 0; i < 4; i++) A.at(c, x, y, (i * PI) / 2, s, () => { A.poly(c, [[0, -0.08], [0.32, -0.45], [0, -0.95], [-0.32, -0.45]], p.c[i % 2 ? 1 : 3]); A.poly(c, [[0, -0.28], [0.13, -0.47], [0, -0.7], [-0.13, -0.47]], p.c[2]); }); }; for (let i = 0; i < 9; i++) { ph(56 + i * 111, 68 * k, 54 * z); } for (let i = 0; i < 34; i++) { c.fillStyle = p.c[i % 3]; c.fillRect(i * 30 + 3, 134 * k, 22, 7); }
      for (let i = 0; i < 46; i++) B.wheat(c, r() * W, H + 10, (210 + r() * 190) * z, (r() - 0.5) * 0.3, p.c[0]); B.dhol(c, W / 2, H - 165 * k, 165 * z, -0.12, "#a8322a", "#ffd76a"); A.stroke(c, "#8a4a26", 13 * z, () => { c.moveTo(270, H - 60 * k); c.lineTo(395, H - 175 * k); c.moveTo(735, H - 55 * k); c.quadraticCurveTo(690, H - 180 * k, 640, H - 165 * k); }); for (let i = 0; i < 16; i++) B.wheat(c, r() * W, H + 10, (110 + r() * 60) * z, (r() - 0.5) * 0.4, A.lighter(p.c[0], 0.15));
    },
  },
  {
    id: "golden", name: "Golden dome", font: "classic", metal: true, look: L({ headSize: 94, headLine: 1.14 }), frame: "circle", safe: inset(150, 165, 510),
    palettes: [P("Night", "#142550", "#fdf4e0", "#f3cb74", ["#e9b949", "#0e1a3c", "#2a4a8a"]), P("Dawn", "#fde6cf", "#4a2f4a", "#a8581f", ["#dca035", "#e79a8a", "#f0b8a0"]), P("Blue", "#1f5f95", "#fff8e6", "#ffd77a", ["#f0bf4a", "#164a78", "#3a86c0"])],
    paint(c, { W, H, p, r, k, box }) {
      const z = small(k); const wy = H - 165 * k; fill(c, W, H, A.down(c, 0, wy, p.bg, A.lighter(p.bg, 0.12))); if (isDark(p.bg)) A.starField(c, W, H * 0.65, 130, r, "#ffffff", box); A.glow(c, W / 2, wy - 120 * k, 480, p.c[0], 0.38); c.fillStyle = A.down(c, wy, H, p.c[2], p.c[1]); c.fillRect(0, wy, W, H - wy); const g = A.gold(c, 330, wy - 380 * k, 670, wy, p.c[0]); const s = 190 * z; c.save(); c.beginPath(); c.rect(0, wy, W, H - wy); c.clip(); c.globalAlpha = 0.32; c.translate(0, wy * 2); c.scale(1, -1); B.dome(c, W / 2, wy, s, g); c.restore(); c.fillStyle = "#fff6e2"; c.fillRect(0, wy - 9 * k, W, 12 * k); B.dome(c, W / 2, wy - 6 * k, s, g); for (let i = 0; i < 26; i++) A.oval(c, r() * W, wy + 14 + r() * 145 * k, 30 + r() * 60, 2.4, "rgba(255,255,255,0.28)"); for (let i = 0; i < 9; i++) A.diya(c, 70 + i * 107, H - (24 + (i % 2) * 34) * k, 27 * z, "#b4502a", "#ffd45c");
    },
  },
  {
    id: "bodhi", name: "Bodhi leaves", font: "classic", look: L({ headSize: 94, headLine: 1.14 }), frame: "circle", safe: inset(165, 300, 350),
    palettes: [P("Calm", "#f6f4e8", "#33452f", "#8a6a2a", ["#7fa06a", "#5f8a55", "#c9b45a", "#f3b8c0"]), P("Saffron", "#fdebc8", "#5a3416", "#b0531f", ["#c98f3a", "#a86f2a", "#e0b04a", "#f39a5a"]), P("Night", "#1c3338", "#f4f2e4", "#e6cd8a", ["#5f9a86", "#437a6c", "#d6bd6a", "#f0a5b4"])],
    paint(c, { W, H, p, k, r }) {
      const z = small(k); fill(c, W, H, p.bg); A.glow(c, W / 2, H - 170 * k, 520, isDark(p.bg) ? "#cfe0b0" : "#ffffff", 0.35); A.stroke(c, "#7a5a3a", 9, () => { c.moveTo(-10, 40 * k); c.bezierCurveTo(250, 110 * k, 420, 20 * k, 640, 70 * k); c.moveTo(W + 10, 20 * k); c.bezierCurveTo(850, 100 * k, 760, 40 * k, 640, 70 * k); }); for (const [x, y, s, t, n] of [[80, 80, 76, 0.3, 0], [190, 95, 88, -0.15, 1], [315, 75, 70, 0.2, 2], [430, 62, 80, -0.1, 0], [560, 66, 66, 0.2, 1], [690, 78, 84, -0.2, 0], [810, 72, 72, 0.15, 2], [925, 62, 84, -0.25, 1]]) B.bodhiLeaf(c, x, y * k + 55 * z, s * z, t, p.c[n]);
      c.fillStyle = A.down(c, H - 130 * k, H, A.alpha(p.c[0], 0.25), A.alpha(p.c[1], 0.6)); c.fillRect(0, H - 130 * k, W, 130 * k); for (let i = 0; i < 16; i++) A.oval(c, r() * W, H - r() * 120 * k, 40 + r() * 60, 2.2, "rgba(255,255,255,0.35)"); A.lineMandala(c, W / 2, H - 170 * k, 150 * z, A.alpha(p.c[2], 0.6), 2.4); A.lotus(c, W / 2, H - 80 * k, 172 * z, p.c[3]); for (const [x, s] of [[205, 88], [795, 88]]) A.lotus(c, x, H - 55 * k, s * z, A.lighter(p.c[3], 0.3)); B.bodhiLeaf(c, 335, H - 195 * k, 34 * z, 1.1, p.c[2]); B.bodhiLeaf(c, 680, H - 230 * k, 30 * z, -0.9, p.c[2]);
    },
  },
  {
    id: "dove", name: "Doves & olive", font: "script", look: L({ headSize: 130, headLine: 1.05, kickerSpacing: 4 }), frame: "circle", safe: inset(150, 340, 250),
    palettes: [P("Blue", "#eaf2f9", "#33475c", "#5f86a8", ["#ffffff", "#8fae93", "#a9c4dc", "#cdb077"], undefined, "#3f6a92"), P("White", "#fdfcf8", "#45443f", "#94804f", ["#f1ede2", "#8fa98a", "#dcd6c4", "#c9a85a"], undefined, "#7a6636"), P("Pink", "#fbeef0", "#553a44", "#b0667a", ["#ffffff", "#93ad92", "#f0c5cd", "#cdb077"], undefined, "#a04f68")],
    paint(c, { W, H, p, k, r }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, A.lighter(p.bg, 0.6))); for (const [x, y, s] of [[120, 60, 200], [880, 90, 210], [500, 30, 210]]) A.wash(c, x, y * k, s, p.c[2], r, 0.06); A.glow(c, W / 2, 190 * k, 330, "#fff3cf", 0.6); const g = A.gold(c, 400, 60 * k, 600, 320 * k, p.c[3]); B.cross(c, W / 2, 170 * k, 175 * z, g); c.save(); c.shadowColor = "rgba(60,80,100,0.3)"; c.shadowBlur = 14 * (c.getTransform().a || 1); B.dove(c, 235, 195 * k, 122 * z, p.c[0], p.c[1], -1); B.dove(c, 765, 195 * k, 122 * z, p.c[0], p.c[1]); c.restore();
      for (const f of [1, -1]) { c.save(); c.translate(W / 2, H - 105 * k); c.scale(f * z, z); A.branch(c, 0, 0, 380, -0.08, [p.c[1], A.lighter(p.c[1], 0.25)], { n: 10, leaf: 0.2, bend: -0.16, fat: 0.24 }); A.branch(c, 0, 12, 260, 0.22, [A.lighter(p.c[1], 0.25), p.c[1]], { n: 7, leaf: 0.2, fat: 0.24 }); c.restore(); } for (const [x, y, s] of [[0, 0, 46], [-62, 12, 32], [62, 12, 32]]) A.blossom(c, W / 2 + x * z, H - 105 * k + y * z, s * z, A.lighter(p.c[2], 0.4), p.c[3], x); A.frame(c, 38, 38, W - 76, H - 76, A.alpha(p.c[3], 0.8), 2.6, 16);
    },
  },
  {
    id: "clover", name: "Lucky clover", font: "brush", look: L({ headSize: 106, headLine: 1.2 }), frame: "circle", safe: inset(150, 230, 420),
    palettes: [P("Mint", "#eef8ea", "#1f4a2f", "#b8761f", ["#4fa55a", "#2f8a48", "#8fc98a", "#f2bd3a"]), P("Emerald", "#14543a", "#f6fbe9", "#ffd56a", ["#3f9a5f", "#5fb878", "#2a7a4e", "#f7c84a"])],
    paint(c, { W, H, p, k, r }) {
      const z = small(k); fill(c, W, H, p.bg); for (const [x, y, s, t, n] of [[80, 80, 92, 0.3, 0], [235, 60, 60, -0.4, 1], [390, 90, 48, 0.8, 2], [610, 70, 54, -0.2, 0], [760, 95, 62, 0.5, 2], [915, 75, 94, -0.3, 1], [55, 270, 48, 1, 2], [950, 290, 50, 0.2, 0]]) B.clover(c, x, y * k, s * z, t, p.c[n], x === 80 ? 4 : 3); B.hill(c, W, H, H - 85 * k, 55 * k, p.c[1]); for (let i = 0; i < 26; i++) B.clover(c, r() * W, H - r() * 85 * k, (22 + r() * 20) * z, r() * 6, p.c[i % 3]);
      A.rainbow(c, W / 2, H - 95 * k, 0.1, p.c); A.at(c, W / 2, H - 70 * k, 0, 150 * z, () => { for (let i = 0; i < 30; i++) A.disc(c, -0.62 + ((i * 37) % 125) / 100, -1.12 - Math.sin((((i * 37) % 125) / 125) * PI) * 0.32 * ((i % 4) / 3), 0.12, i % 2 ? p.c[3] : A.lighter(p.c[3], 0.3)); c.beginPath(); c.moveTo(-0.72, -1.05); c.bezierCurveTo(-1.2, -0.5, -0.9, 0, -0.4, 0); c.lineTo(0.4, 0); c.bezierCurveTo(0.9, 0, 1.2, -0.5, 0.72, -1.05); c.closePath(); c.fillStyle = "#2b2f33"; c.fill(); A.roundRect(c, -0.86, -1.14, 1.72, 0.17, 0.08); c.fillStyle = "#3d4349"; c.fill(); B.clover(c, 0, -0.45, 0.32, 0, p.c[2], 4); }); for (const [x, y] of [[300, 82], [345, 66], [690, 80], [655, 62], [730, 60]]) { A.disc(c, x, H - y * k, 20 * z, A.darker(p.c[3], 0.15)); A.disc(c, x, H - y * k - 3, 18 * z, p.c[3]); }
    },
  },
  {
    id: "garba", name: "Garba & dandiya", font: "brush", look: L({ headSize: 110, headLine: 1.2 }), frame: "circle", safe: inset(150, 400, 230),
    palettes: [P("Pink", "#a8145c", "#fff3e4", "#ffd75c", ["#ffd23a", "#2fc4b8", "#ff7a3c", "#7a2fb0", "#ffffff"]), P("Indigo", "#25206a", "#fff4e4", "#ffd05c", ["#ffc23a", "#ff5a8a", "#36c2b4", "#ff8a3c", "#ffffff"]), P("Yellow", "#ffd34a", "#5a1440", "#b01450", ["#d2264f", "#1f9a94", "#f0702a", "#6a2fa8", "#ffffff"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); const mirror = (x: number, y: number, s: number, col: string) => { for (let i = 0; i < 12; i++) A.disc(c, x + Math.cos((i * PI) / 6) * s * 0.86, y + Math.sin((i * PI) / 6) * s * 0.86, s * 0.2, col); A.disc(c, x, y, s * 0.68, A.shine(c, x - s * 0.2, y - s * 0.25, s, "#ffffff", "#a9c4d4")); }; const band = (y: number) => { c.fillStyle = p.c[3]; c.fillRect(0, y - 38 * k, W, 76 * k); for (let i = 0; i < 26; i++) for (const d of [-1, 1]) A.poly(c, [[i * 40, y + d * 38 * k], [i * 40 + 20, y + d * 60 * k], [i * 40 + 40, y + d * 38 * k]], p.c[i % 3]); for (let i = 0; i < 10; i++) mirror(50 + i * 100, y, 28 * k, p.c[i % 3]); }; band(58 * k); band(H - 72 * k);
      const cy = 262 * k; const st = (t: number, a: string, b: string) => A.at(c, W / 2, cy, t, z, () => { A.roundRect(c, -17, -178, 34, 356, 17); c.fillStyle = a; c.fill(); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? b : p.c[4]; c.fillRect(-17, -140 + i * 38, 34, 12); } for (const d of [-1, 1]) for (const q of [-12, 0, 12]) { A.stroke(c, b, 4, () => { c.moveTo(0, d * 175); c.lineTo(q * 2, d * 212); }); A.disc(c, q * 2, d * 214, 8, a); } }); st(1.05, p.c[0], p.c[2]); st(-1.05, p.c[1], p.c[0]); for (const [x, n] of [[140, 0], [860, 1]]) { A.mandala(c, x, cy, 88 * z, [p.c[n], p.c[2], p.c[4], p.c[3]]); }
    },
  },
  {
    id: "candlelight", name: "Candlelight", font: "classic", look: L({ headSize: 90, headLine: 1.16, kickerSpacing: 6 }), frame: "circle", safe: inset(165, 160, 495),
    palettes: [P("Warm white", "#fbf6ec", "#433a30", "#7f5c2a", ["#fff6e2", "#c9a86a", "#9fb09a", "#e9dcc2"]), P("Dusk", "#2c2f42", "#f6f0e4", "#e6c890", ["#fff2d8", "#c9a86a", "#7f927f", "#3c4058"]), P("Lily", "#eef2ee", "#35443c", "#6f8a72", ["#fffdf6", "#b9a876", "#93ad95", "#dbe4da"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, A.shine(c, W / 2, H - 250 * k, H, isDark(p.bg) ? A.lighter(p.bg, 0.05) : "#ffffff", p.bg)); c.fillStyle = p.c[3]; c.fillRect(0, H - 80 * k, W, 80 * k); for (const [x, h, w] of [[380, 165, 74], [500, 235, 82], [618, 130, 74]]) B.candle(c, x, H - 72 * k, w * z, h * z, p.c[0], 0.3); for (const f of [1, -1]) { c.save(); c.translate(f > 0 ? 250 : W - 250, H - 78 * k); c.scale(-f * z, z); for (const [a, l] of [[-0.12, 210], [-0.5, 190], [-0.95, 170]]) A.branch(c, 0, 0, l, a, [p.c[2], A.lighter(p.c[2], 0.25)], { n: 6, leaf: 0.26 }); for (const [x, y, s] of [[20, -20, 52], [-46, -4, 40], [90, -10, 38]]) A.blossom(c, x, y, s, isDark(p.bg) ? "#f1e9da" : "#ffffff", p.c[1], x); c.restore(); } A.frame(c, 40, 40, W - 80, H - 80, A.alpha(p.c[1], 0.8), 2.6);
    },
  },
  {
    id: "tulips", name: "Spring tulips", font: "brush", look: L({ headSize: 106, headLine: 1.2 }), frame: "arch", safe: inset(145, 150, 450),
    palettes: [P("Garden", "#fdf8ec", "#4a3f4a", "#d2506a", ["#ef5f73", "#ffb63f", "#a88be0", "#ffffff", "#5fa565"]), P("Pink", "#fdeef1", "#5a2f45", "#c8446f", ["#e9608a", "#f8b0c0", "#ffd0a0", "#ffffff", "#6fae78"]), P("Sky", "#e5f2fa", "#2c4560", "#d2543f", ["#ee6a4f", "#ffcb4a", "#f59ab5", "#ffffff", "#5a9f6a"])],
    paint(c, { W, H, p, k, r }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[4], 0.22))); const tu = (x: number, h: number, s: number, col: string, l: number) => { const y = H - h * k; A.stroke(c, A.darker(p.c[4], 0.1), 8 * z, () => { c.moveTo(x, H + 10); c.quadraticCurveTo(x + l, H - h * k * 0.5, x + l * 0.6, y); }); for (const d of [-1, 1]) A.leaf(c, x + l * 0.2, H + 8, h * k * 0.72, -PI / 2 + d * 0.27, d > 0 ? p.c[4] : A.lighter(p.c[4], 0.12), 0.13); A.at(c, x + l * 0.6, y, l * 0.004, s * z, () => { A.oval(c, 0, -0.35, 0.36, 0.62, A.darker(col, 0.12)); for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, 0.35); c.bezierCurveTo(d * 0.75, 0.32, d * 0.72, -0.35, d * 0.55, -1.0); c.bezierCurveTo(d * 0.2, -0.75, 0, -0.3, 0, 0.35); c.closePath(); c.fillStyle = d > 0 ? col : A.lighter(col, 0.12); c.fill(); } c.beginPath(); c.moveTo(0, 0.36); c.bezierCurveTo(-0.42, 0.2, -0.36, -0.45, 0, -0.78); c.bezierCurveTo(0.36, -0.45, 0.42, 0.2, 0, 0.36); c.closePath(); c.fillStyle = A.lighter(col, 0.24); c.fill(); }); };
      for (let i = 0; i < 9; i++) tu(70 + i * 108, 250 + ((i * 47) % 110), 66, p.c[(i * 2) % 3], ((i * 31) % 40) - 20); for (let i = 0; i < 10; i++) tu(20 + i * 106, 120 + ((i * 61) % 70), 58, p.c[(i + 1) % 4], ((i * 23) % 40) - 20); B.butterfly(c, 130, 120 * k, 48 * z, 0.4, p.c[1], p.c[0]); B.butterfly(c, 870, 165 * k, 40 * z, -0.4, p.c[2], p.c[1]); void r;
    },
  },
  {
    id: "jumper", name: "Christmas jumper", font: "round", look: L({ headSize: 100 }), frame: "rounded", behind: (p) => p.c[1], safe: inset(170, 350, 395),
    palettes: [P("Red", "#b3262e", "#7a1a22", "#2f7a4a", ["#ffffff", "#fff8ec", "#2f7a4a"]), P("Green", "#23654a", "#1d4f3a", "#b3262e", ["#ffffff", "#fbf8ea", "#c8353c"]), P("Navy", "#22355f", "#22355f", "#b3262e", ["#ffffff", "#f6f8fc", "#c8353c"])],
    paint(c, { W, H, p, k, box }) {
      fill(c, W, H, p.bg); const s = 20; const knit = (rows: string[], y: number, col: (j: number) => string) => rows.forEach((row, j) => { for (let i = 0; i < W / s; i++) if (row[i % row.length] === "#") { c.fillStyle = col(j); c.beginPath(); const x = i * s; const v = y + j * s * k; const h = s * k; c.moveTo(x, v); c.lineTo(x + s / 2, v + h * 0.5); c.lineTo(x + s, v); c.lineTo(x + s, v + h * 0.6); c.lineTo(x + s / 2, v + h * 1.1); c.lineTo(x, v + h * 0.6); c.closePath(); c.fill(); } }); c.globalAlpha = 0.12; knit(Array(Math.ceil(H / (s * k))).fill("#"), 0, () => "#000000"); c.globalAlpha = 1; const zig = ["#...", "##.#", ".###", "..#."]; const half = ["#...#...#.", ".#.#.#.#..", "..#.#.#...", ".#..#..#.."]; const flake = [...half, "####.####.", ...[...half].reverse()]; const deer = [".#.#......", "..##......", ".###....#.", "##.#####..", "...#####..", "...#...#..", "...#...#.."];
      const w = () => p.c[0]; knit(zig, 12 * k, w); knit(deer, 104 * k, w); const b = H - 12 * k; knit(zig, b - 4 * s * k, w); knit(flake, b - 14.4 * s * k, w);  sheet(c, box, p.c[1], 72, 24, p.c[2], k);
    },
  },
  {
    id: "snowman", name: "Snowman", font: "brush", look: L({ headSize: 108, headLine: 1.2 }), frame: "circle", safe: inset(150, 165, 505, 0, 25),
    palettes: [P("Winter blue", "#cfe6f5", "#23446a", "#b8303a", ["#d2363f", "#2f7a5c", "#ffffff"]), P("Night", "#1c2f57", "#f4f9ff", "#ffd27a", ["#e2505a", "#4a9a80", "#ffffff"]), P("Pink", "#fbe3e8", "#5a3148", "#b8304f", ["#d2466a", "#4f8f7f", "#ffffff"])],
    paint(c, { W, H, p, r, k, box }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, A.lighter(p.bg, isDark(p.bg) ? 0.2 : 0.45))); for (let i = 0; i < 90; i++) { const x = r() * W; const y = r() * H; const s = 3 + r() * 9; if (x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h) continue; if (s > 9) A.snowflake(c, x, y, s * 2.4, "#ffffff"); else A.disc(c, x, y, s, "rgba(255,255,255,0.9)"); } for (const [x, h] of [[70, 370], [190, 270], [830, 290], [945, 390]]) A.pine(c, x, H - 90 * k, h * z, p.c[1], 1); B.hill(c, W, H, H - 105 * k, 70 * k, "#ffffff"); B.hill(c, W, H, H - 45 * k, 30 * k, "#eaf3fa");
      A.at(c, W / 2, H - 45 * k, 0, 128 * z, () => { const s = "#ffffff"; const e = "#d9e8f3"; A.disc(c, 0, -0.75, 0.9, A.shine(c, -0.3, -1, 1.3, s, e)); A.disc(c, 0, -1.95, 0.6, A.shine(c, -0.2, -2.1, 0.9, s, e)); for (const d of [-1, 1]) A.stroke(c, "#7a5236", 0.07, () => { c.moveTo(d * 0.75, -1.1); c.lineTo(d * 1.45, -1.6); c.moveTo(d * 1.2, -1.42); c.lineTo(d * 1.28, -1.7); }); A.roundRect(c, -0.6, -1.6, 1.2, 0.26, 0.12); c.fillStyle = p.c[0]; c.fill(); A.poly(c, [[0.25, -1.45], [0.55, -1.45], [0.62, -0.75], [0.32, -0.75]], A.darker(p.c[0], 0.1)); for (const d of [-0.2, 0.2]) A.disc(c, d, -2.08, 0.065, "#2b2a2e"); A.poly(c, [[0, -1.98], [0.42, -1.86], [0, -1.82]], "#f08a2c"); for (let i = 0; i < 5; i++) A.disc(c, -0.24 + i * 0.12, -1.72 + Math.abs(i - 2) * -0.045, 0.034, "#2b2a2e"); for (const y of [-1.1, -0.8, -0.5]) A.disc(c, 0, y, 0.07, "#2b2a2e"); c.fillStyle = "#2b2f3f"; c.fillRect(-0.62, -2.46, 1.24, 0.12); c.fillRect(-0.4, -3.02, 0.8, 0.58); c.fillStyle = p.c[0]; c.fillRect(-0.4, -2.6, 0.8, 0.14); });
    },
  },
  {
    id: "ghosts", name: "Friendly ghosts", font: "brush", look: L({ headSize: 108, headLine: 1.2 }), frame: "circle", safe: inset(150, 245, 440),
    palettes: [P("Purple", "#3b2462", "#fff4e2", "#ffb04a", ["#ff8a2c", "#ffd98a", "#2a1848", "#8a63c8"]), P("Orange", "#f58a34", "#3a1a40", "#5a1a4a", ["#7a3a96", "#fff0c4", "#4a2050", "#ffb466"]), P("Pastel", "#f3e9fb", "#4a3368", "#d2622a", ["#f39a4a", "#fff3cf", "#8a6fc0", "#cdb8ec"])],
    paint(c, { W, H, p, r, k }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[3], 0.5))); A.disc(c, W / 2, 120 * k, 82 * z, p.c[1]); for (const [x, y, s, t] of [[150, 110, 58, -0.15], [300, 185, 36, 0.2], [860, 120, 62, 0.15], [715, 190, 36, -0.2]]) A.bat(c, x, y * k, s * z, p.c[2], t); const web = (f: number) => { c.save(); if (f < 0) { c.translate(W, 0); c.scale(-1, 1); } for (let i = 0; i < 5; i++) { const a = (i / 4) * (PI / 2); A.stroke(c, A.alpha(p.c[2], 0.5), 3, () => { c.moveTo(0, 0); c.lineTo(Math.cos(a) * 190 * k, Math.sin(a) * 190 * k); }); } for (const R of [60, 110, 160]) A.stroke(c, A.alpha(p.c[2], 0.5), 3, () => { for (let i = 0; i < 5; i++) { const a = (i / 4) * (PI / 2); const x = Math.cos(a) * R * k; const y = Math.sin(a) * R * k; if (!i) c.moveTo(x, y); else { const b = a - PI / 8; c.quadraticCurveTo(Math.cos(b) * R * 0.82 * k, Math.sin(b) * R * 0.82 * k, x, y); } } }); c.restore(); }; web(1); web(-1);
      B.hill(c, W, H, H - 95 * k, 60 * k, p.c[2]); const gh = (x: number, y: number, s: number, t: number, o: boolean) => A.at(c, x, y, t, s, () => { c.beginPath(); c.moveTo(-0.8, 0.95); c.lineTo(-0.8, -0.25); c.arc(0, -0.25, 0.8, PI, 0); c.lineTo(0.8, 0.95); for (let i = 0; i < 4; i++) c.quadraticCurveTo(0.6 - i * 0.4, i % 2 ? 1.2 : 0.62, 0.4 - i * 0.4, 0.95); c.closePath(); c.fillStyle = "#fffdf8"; c.fill(); for (const d of [-1, 1]) { A.oval(c, d * 0.27, -0.25, 0.1, 0.15, "#33283f"); A.disc(c, d * 0.48, 0.02, 0.11, "rgba(255,130,130,0.4)"); } if (o) A.oval(c, 0, 0.12, 0.13, 0.17, "#33283f"); else A.stroke(c, "#33283f", 0.06, () => c.arc(0, 0, 0.17, 0.3, PI - 0.3)); }); gh(240, H - 245 * k, 92 * z, -0.1, false); gh(W / 2, H - 275 * k, 118 * z, 0.05, true); gh(765, H - 240 * k, 90 * z, 0.12, false); for (const [x, s] of [[105, 78], [370, 56], [640, 60], [890, 82]]) A.pumpkin(c, x, H - 62 * k, s * z, "#f08a2c"); void r;
    },
  },
  {
    id: "postcard", name: "Postcard", font: "brush", look: L({ headSize: 112, headLine: 1.2, across: "left" }), frame: "polaroid", safe: inset(110, 380, 110),
    palettes: [P("Airmail", "#fbf5e6", "#2f3a56", "#c2392f", ["#d2453a", "#2f5fa5", "#7fb8c4", "#f0b84a"]), P("Sage", "#f1f2e4", "#34463a", "#b85a2f", ["#cf6a3a", "#4f8a70", "#a3c2a4", "#f0c05a"]), P("Dusk", "#2b3352", "#f8f1e2", "#ffb27a", ["#ff8a6a", "#6f9ae0", "#5a6a9a", "#ffd07a"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); const m = 26; c.save(); c.beginPath(); c.rect(0, 0, W, H); c.rect(m, m, W - m * 2, H - m * 2); c.clip("evenodd"); for (let i = -40; i < (W + H) / 46; i++) A.poly(c, [[i * 46 - H * 0, -10], [i * 46 + 23, -10], [i * 46 + 23 - H - 20, H + 10], [i * 46 - H - 20, H + 10]].map(([x, y]) => [x + H * 0.5, y]), i % 2 ? p.c[0] : p.c[1]); c.restore();
      A.at(c, 795, 190 * k, 0.06, z, () => { const w = 230; const h = 270; c.fillStyle = "#ffffff"; c.fillRect(-w / 2, -h / 2, w, h); for (let i = 0; i <= 11; i++) for (const d of [-1, 1]) A.disc(c, -w / 2 + i * (w / 11), (d * h) / 2, 8, p.bg); for (let i = 0; i <= 13; i++) for (const d of [-1, 1]) A.disc(c, (d * w) / 2, -h / 2 + i * (h / 13), 8, p.bg); c.save(); c.beginPath(); c.rect(-92, -112, 184, 224); c.clip(); c.fillStyle = p.c[2]; c.fillRect(-92, -112, 184, 224); A.disc(c, 30, -40, 40, p.c[3]); A.poly(c, [[-110, 112], [-40, -10], [10, 60], [55, 0], [130, 112]], p.c[1]); A.poly(c, [[-62, 28], [-40, -10], [-18, 24], [-38, 16]], "#ffffff"); c.fillStyle = A.darker(p.c[1], 0.2); c.fillRect(-92, 78, 184, 40); c.restore(); });
      A.at(c, 600, 205 * k, -0.2, z, () => { const l = A.alpha(p.ink, 0.45); A.stroke(c, l, 5, () => c.arc(0, 0, 78, 0, PI * 2)); A.stroke(c, l, 3, () => c.arc(0, 0, 58, 0, PI * 2)); for (let i = 0; i < 4; i++) A.stroke(c, l, 5, () => { const y = -36 + i * 24; c.moveTo(82, y); c.bezierCurveTo(120, y - 18, 150, y + 18, 190, y); }); A.star(c, 0, 0, 28, l); }); c.setLineDash([5, 15]); A.stroke(c, A.alpha(p.ink, 0.4), 5, () => { c.moveTo(75, 320 * k); c.bezierCurveTo(120, 180 * k, 210, 260 * k, 245, 195 * k); }); c.setLineDash([]); B.plane(c, 325, 148 * k, 88 * z, -0.45, p.c[0], "#ffffff");
    },
  },
  {
    id: "trophy", name: "Winner's cup", font: "caps", look: L({ headSize: 84, headLine: 1.14 }), frame: "circle", safe: inset(155, 170, 480),
    palettes: [P("Navy", "#17264f", "#fdf5e2", "#f3cb74", ["#e8b93f", "#24386c", "#ff7a5a", "#7fc4f0"]), P("Cream", "#fdf3dc", "#4a3420", "#b0641f", ["#e0a82f", "#f6e2b4", "#d2503a", "#3f8ab0"]), P("Green", "#134a3a", "#f7f6e4", "#f2cc78", ["#e8b93f", "#1d5f4a", "#ff9a5a", "#9fe0c0"])],
    paint(c, { W, H, p, k, r, box }) {
      const z = small(k); fill(c, W, H, p.bg); rays(c, W / 2, H - 215 * k, H * 1.2, 22, p.c[1]); A.glow(c, W / 2, H - 230 * k, 380, "#fff0c0", 0.4); A.confetti(c, W, H * 0.92, [p.c[0], p.c[2], p.c[3]], 120, r, { x: box.x - 30, y: box.y - 10, w: box.w + 60, h: box.h + 20 }); for (const f of [-1, 1]) for (let i = 0; i < 9; i++) { const a = PI / 2 + f * (0.25 + i * 0.25); const R = 225 * z; A.leaf(c, W / 2 + Math.cos(a) * R, H - 235 * k + Math.sin(a) * R, 70 * z, a - (f * PI) / 2 + f * PI + f * 0.5, p.c[0], 0.36); } B.trophy(c, W / 2, H - 60 * k, 208 * z, p.c[0]);
      for (const [x, y, s] of [[110, 110, 46], [890, 110, 46], [250, 70, 26], [750, 70, 26]]) A.star(c, x, y * k, s * z, p.c[0]);
    },
  },
];
