// Looks that suit almost anything: line art, colour blocks, watercolour, rustic, vintage and more.
import * as A from "./art";
import * as B from "./art2";
import { fill, inset, isDark, L, P, scallop, sheet, small, type Design } from "./designKit";
const { PI } = Math;

export const STYLE: Design[] = [
  {
    id: "lineart", name: "Line flowers", font: "classic", look: L({ headSize: 92, headLine: 1.14, kickerSpacing: 7 }), frame: "arch", safe: inset(150, 150, 440),
    palettes: [P("Cream", "#faf6ef", "#3a352f", "#a3745a", ["#8a6f5c", "#ecd8c6"]), P("Sage", "#eef1e9", "#2f3a31", "#5f7d64", ["#5f7d64", "#d3dfcc"]), P("Blush", "#fbefec", "#4a3035", "#b0606a", ["#b0606a", "#f3d3ce"]), P("Black", "#1c1c1f", "#f6f2ea", "#d9bf94", ["#e9dcc4", "#33312f"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); for (const [x, y, s, q] of [[290, 190, 150, 3], [640, 215, 175, 8], [840, 120, 100, 5]]) B.blob(c, x, H - y * k, s * z, p.c[1], A.rng(q)); const w = 3.4; for (const [x, h, l] of [[150, 250, -0.12], [275, 370, 0.06], [400, 280, -0.05], [520, 400, 0.05], [650, 310, 0.1], [770, 380, -0.04], [880, 250, 0.12]]) B.lineFlower(c, x, H + 6, h * k, l, p.c[0], w);
      A.stroke(c, p.c[0], 2.4, () => { c.moveTo(W / 2, 40 * k); c.lineTo(W / 2, 105 * k); }); A.disc(c, W / 2, 118 * k, 6, p.c[0]);
    },
  },
  {
    id: "blocks", name: "Colour blocks", font: "clean", look: L({ headSize: 112, headLine: 1.04, across: "left" }), frame: "rounded", safe: inset(90, 480, 80),
    palettes: [P("Bauhaus", "#f7f1e3", "#22222a", "#d2402f", ["#d9432f", "#f2b632", "#2a5fa8", "#22222a"]), P("Soft", "#fbf4ee", "#4a3a48", "#b8607a", ["#eaa6a0", "#f3d08a", "#8fb3b0", "#6f6a8f"]), P("Green", "#eef3e4", "#1f3a30", "#c8602f", ["#2f7a5c", "#f0b84a", "#e8825a", "#1f3a30"]), P("Night", "#1d1e2a", "#fbf7ee", "#ffb84a", ["#ff6b5a", "#ffb84a", "#4aa3c8", "#e9e4f5"])],
    paint(c, { W, H, p, k }) {
      fill(c, W, H, p.bg); const s = 200; const h = 200 * k; const n = 2; const q = (x: number, y: number, kind: number, a: string, b: string) => { c.save(); c.beginPath(); c.rect(x, y, s + 0.5, h + 0.5); c.clip(); c.fillStyle = a; c.fillRect(x, y, s + 1, h + 1); c.translate(x, y); c.scale(1, h / s); c.fillStyle = b; c.beginPath(); if (kind === 0) c.arc(0, s, s, -PI / 2, 0), c.lineTo(0, s); if (kind === 1) c.arc(s / 2, s / 2, s * 0.36, 0, PI * 2); if (kind === 2) { c.moveTo(0, 0); c.lineTo(s, s); c.lineTo(0, s); } if (kind === 3) c.arc(s / 2, 0, s / 2, 0, PI); if (kind === 4) c.arc(s, 0, s, PI / 2, PI), c.lineTo(s, 0); if (kind === 5) { for (let i = 0; i < 4; i++) c.rect(0, i * 50 + 12, s, 25); } c.closePath(); c.fill(); c.restore(); };
      const [r, y, b, d] = p.c; const tiles: [number, string, string][] = [[0, y, r], [1, b, p.bg], [4, r, d], [3, p.bg, y], [2, d, b], [5, p.bg, b], [4, d, y], [3, r, p.bg], [0, b, y], [1, y, r]]; tiles.forEach(([t, a, f], i) => q((i % 5) * s, Math.floor(i / 5) * h, t, a, f)); void n;
    },
  },
  {
    id: "bold", name: "Big & bold", font: "clean", look: L({ headSize: 168, headUpper: true, headLine: 0.98, headSpacing: -3, across: "left", align: "bottom" }), frame: "rounded", safe: inset(75, 230, 75),
    palettes: [P("Tomato", "#d63a24", "#fff6e6", "#ffd84a", ["#ffd84a", "#b52d1a"]), P("Cobalt", "#2446d8", "#ffffff", "#ffe14a", ["#ffe14a", "#1a33a8"]), P("Lime", "#cdf24a", "#17261b", "#1f7a3f", ["#17261b", "#b2d82f"]), P("Pink", "#ffb3d1", "#5a0f34", "#c2185b", ["#c2185b", "#ff97c0"]), P("Black", "#131316", "#ffffff", "#ff7a45", ["#ff7a45", "#26262c"])],
    paint(c, { W, H, p, k }) {
      fill(c, W, H, p.bg); A.disc(c, W - 130, 120 * k, 250 * k, p.c[1]); A.stroke(c, p.c[0], 16, () => { c.moveTo(78, 88 * k); c.lineTo(78 + 150, 88 * k); }); c.save(); c.translate(W - 165, 160 * k); c.rotate(0.2); A.star(c, 0, 0, 108 * k, p.c[0], 16, 0.8); A.star(c, 0, 0, 40 * k, p.bg, 4, 0.36); c.restore();
    },
  },
  {
    id: "watercolour", name: "Watercolour", font: "script", look: L({ headSize: 134, headLine: 1.05, kickerSpacing: 4 }), frame: "circle", safe: inset(150, 260, 270),
    palettes: [P("Sea", "#fcfdfd", "#2f4652", "#4f8296", ["#7fb8cc", "#a8d3d6", "#8fa9dc", "#c9a96a"], undefined, "#2f6478"), P("Sunset", "#fffdfa", "#553a42", "#c0686a", ["#f3a58c", "#f8c98f", "#e58fae", "#c9a05a"], undefined, "#a94f5c"), P("Lavender", "#fdfcfe", "#443b56", "#7f66a8", ["#b7a2e0", "#d8b7e2", "#9fb7ea", "#c4a56a"], undefined, "#64489a"), P("Moss", "#fdfdf9", "#38442f", "#6f8a4f", ["#a5c08a", "#cfd99a", "#8fbfa6", "#c0a25a"], undefined, "#4f6a34")],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, p.bg); for (const [x, y, s, n] of [[80, 40, 260, 0], [330, 0, 220, 1], [560, 40, 200, 2], [800, 10, 240, 0], [970, 130, 200, 1], [930, H / k - 40, 270, 0], [680, H / k, 230, 2], [430, H / k - 30, 200, 1], [200, H / k - 10, 240, 0], [20, H / k - 150, 190, 2]]) A.wash(c, x, y * k, s, p.c[n], r, 0.075);
      const g = A.gold(c, 0, 0, W, H, p.c[3]); for (let i = 0; i < 90; i++) { const t = Math.pow(r(), 1.6) * 230 * k; A.disc(c, r() * W, r() > 0.5 ? t : H - t, 1.5 + r() * 5, g); } A.frame(c, 58, 58, W - 116, H - 116, g, 2.6);
    },
  },
  {
    id: "boho", name: "Boho arch", font: "classic", look: L({ headSize: 88, headLine: 1.14, kickerSpacing: 6 }), frame: "arch", behind: (p) => p.c[0], safe: inset(225, 330, 200),
    palettes: [P("Terracotta", "#f3e4d3", "#5a3526", "#a8512f", ["#fdf6ec", "#c9714a", "#dca57a", "#c9a57a", "#8f9a78"]), P("Rose", "#f1dcd5", "#53333a", "#a4505f", ["#fff7f3", "#c47a7a", "#e0a79c", "#cbab94", "#93a08a"]), P("Olive", "#e6e3cd", "#3f3f26", "#8a6a2f", ["#fbf9ee", "#8f8f56", "#c4b57a", "#c0a97a", "#76855a"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); A.disc(c, 770, 215 * k, 150 * z, p.c[2]); A.archPath(c, 105, 95 * k, W - 210, H - 95 * k + 20); c.fillStyle = p.c[1]; c.fill(); A.archPath(c, 140, 135 * k, W - 280, H - 135 * k + 20); c.fillStyle = p.c[2]; c.fill(); A.archPath(c, 172, 172 * k, W - 344, H - 172 * k + 20); c.fillStyle = p.c[0]; c.fill(); c.save(); c.beginPath(); c.rect(0, 0, W, 285 * k); c.clip(); A.sun(c, W / 2, 262 * k, 52 * z, p.c[1]); c.restore();
      const q = A.rng(11); for (const [x, h, l] of [[70, 620, 0.02], [130, 500, 0.12], [30, 440, -0.05], [185, 380, 0.2]]) { B.pampas(c, x, H + 10, h * k, l, p.c[3], q); B.pampas(c, W - x, H + 10, h * k * 0.95, -l, p.c[3], q); } for (const f of [1, -1]) for (const [a, l] of [[-1.2, 270], [-0.75, 230], [-0.35, 230]]) A.branch(c, f > 0 ? 0 : W, H, l * z, f > 0 ? a : PI - a, [p.c[4], A.lighter(p.c[4], 0.2)], { n: 7, leaf: 0.22 });
    },
  },
  {
    id: "rustic", name: "Rustic wood", font: "script", look: L({ headSize: 126, headLine: 1.05, kickerSpacing: 4 }), frame: "rounded", behind: (p) => p.c[0], safe: inset(195, 300, 300),
    palettes: [P("Oak", "#8a6242", "#4a3526", "#9a5a34", ["#fdf6e9", "#7f9a78", "#a9bd9c", "#ffd58a", "#f3d9d0"]), P("White wash", "#d8d2c6", "#43413c", "#7a6a4a", ["#fffdf8", "#8aa08a", "#b3c4ad", "#ffd58a", "#efe0dc"]), P("Walnut", "#4f3728", "#4a3526", "#96562f", ["#f9efdd", "#75906e", "#9db592", "#ffcf7a", "#f0d2c8"])],
    paint(c, { W, H, p, k, box, r }) {
      const z = small(k); B.wood(c, W, H, p.bg, r); for (const [a, b, s] of [[38, 95, 62], [85, 30, 48]]) B.bulbs(c, -20, a * k, W + 20, b * k, s * k, 11, "#33261c", p.c[3]); sheet(c, box, p.c[0], 66, 14, A.alpha("#9a7a52", 0.6), k);
      const spray = (x: number, y: number, f: number) => { c.save(); c.translate(x, y); c.scale(f * z, z); for (const [a, l] of [[0.02, 290], [0.32, 240], [-0.22, 210], [2.75, 170], [-2.2, 130]]) A.branch(c, 0, 0, l, a, [p.c[1], p.c[2]], { n: 7, leaf: 0.23, round: a > 0 }); A.rose(c, 0, 0, 56, p.c[4]); A.rose(c, 72, -14, 40, A.darker(p.c[4], 0.06)); A.blossom(c, -46, 26, 28, "#ffffff", "#e8c06a"); A.blossom(c, 44, 40, 24, "#ffffff", "#e8c06a", 1); c.restore(); }; spray(150, H - 160 * k, 1); spray(850, H - 160 * k, -1);
    },
  },
  {
    id: "kraft", name: "Brown paper", font: "brush", look: L({ headSize: 104, headLine: 1.2 }), frame: "polaroid", safe: inset(160, 300, 210),
    palettes: [P("Kraft", "#cfa878", "#3a2616", "#8f2a22", ["#b8322a", "#fff6e4", "#5f7f4f"], "#5a4028"), P("White", "#f3efe6", "#33302b", "#b8322a", ["#b8322a", "#ffffff", "#5f7f4f"]), P("Slate", "#3a4046", "#fbf7ee", "#f2b8a0", ["#d9604a", "#fbf7ee", "#8fb08a"])],
    paint(c, { W, H, p, k, r }) {
      const z = small(k); fill(c, W, H, p.bg); A.paper(c, W, H, r, isDark(p.bg)); for (let i = 0; i < 260; i++) { const x = r() * W; const y = r() * H; A.stroke(c, r() > 0.5 ? "rgba(60,30,0,0.10)" : "rgba(255,255,255,0.14)", 1.6, () => { c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 22, y + (r() - 0.5) * 12); }); }
      const tw = (y: number) => { for (let x = 0; x < W; x += 22) { A.stroke(c, x % 44 ? p.c[0] : p.c[1], 9, () => { c.moveTo(x, y + 3); c.lineTo(x + 17, y - 3); }); } }; tw(185 * k); A.stroke(c, p.c[0], 7, () => { for (const d of [-1, 1]) { c.moveTo(W / 2, 185 * k); c.bezierCurveTo(W / 2 + d * 60 * z, 85 * k, W / 2 + d * 165 * z, 115 * k, W / 2 + d * 150 * z, 180 * k); c.bezierCurveTo(W / 2 + d * 135 * z, 215 * k, W / 2 + d * 50 * z, 200 * k, W / 2, 185 * k); c.moveTo(W / 2, 185 * k); c.quadraticCurveTo(W / 2 + d * 30, 235 * k, W / 2 + d * 75 * z, 262 * k); } }); A.disc(c, W / 2, 185 * k, 13, p.c[0]); A.leaf(c, W / 2 + 8, 178 * k, 95 * z, -0.95, p.c[2]); A.leaf(c, W / 2 - 8, 178 * k, 95 * z, PI + 0.95, p.c[2]);
      c.setLineDash([16, 13]); A.stroke(c, A.alpha(p.c[1], 0.95), 4, () => { c.rect(42, 42, W - 84, H - 84); }); c.setLineDash([]); for (const [x, n] of [[380, 1], [500, 0], [620, 1]]) A.heart(c, x, H - 128 * k, 48 * z, p.c[n]);
    },
  },
  {
    id: "vintage", name: "Vintage", font: "caps", look: L({ headSize: 80, headLine: 1.18, headSpacing: 2, kickerSpacing: 7 }), frame: "circle", safe: inset(185, 270, 260),
    palettes: [P("Sepia", "#f1e4c8", "#46311f", "#8a4a26", ["#7a5a3a", "#b0885a"]), P("Teal", "#e6e9dc", "#22423f", "#9a5a2a", ["#2f6a66", "#8fa89a"]), P("Wine", "#f3e3dc", "#4a1a26", "#8a2a3a", ["#7a2636", "#c08a86"]), P("Ink", "#22252e", "#efe6d0", "#cdb079", ["#cdb079", "#7f7358"])],
    paint(c, { W, H, p, r, k }) {
      const z = small(k); fill(c, W, H, A.shine(c, W / 2, H / 2, H * 0.72, A.lighter(p.bg, 0.12), A.darker(p.bg, 0.08))); A.paper(c, W, H, r, isDark(p.bg)); const l = p.c[0]; A.frame(c, 40, 40, W - 80, H - 80, l, 12); A.frame(c, 62, 62, W - 124, H - 124, l, 2.5); A.frame(c, 104, 104, W - 208, H - 208, p.c[1], 2.5);
      const curl = (f: number) => { A.stroke(c, l, 5, () => { c.moveTo(0, 0); c.bezierCurveTo(f * 60, -70, f * 190, -60, f * 190, 10); c.bezierCurveTo(f * 190, 60, f * 118, 60, f * 122, 16); c.bezierCurveTo(f * 126, -10, f * 160, -4, f * 156, 18); }); A.stroke(c, l, 4, () => { c.moveTo(f * 20, 6); c.bezierCurveTo(f * 60, 50, f * 100, 70, f * 150, 62); c.moveTo(f * 185, -20); c.bezierCurveTo(f * 230, -50, f * 280, -30, f * 268, 6); c.bezierCurveTo(f * 260, 30, f * 232, 22, f * 238, 2); }); for (const [x, y, t] of [[62, -46, -0.7], [118, -52, -0.3], [92, 48, 0.8], [205, -30, -0.6]]) A.leaf(c, f * x, y, 36, f > 0 ? t : PI - t, l, 0.36); };
      for (const [y, t] of [[185 * k, 0], [H - 180 * k, PI]]) A.at(c, W / 2, y, t, z, () => { curl(1); curl(-1); A.at(c, 0, -6, PI / 4, 1, () => { c.fillStyle = l; c.fillRect(-13, -13, 26, 26); }); A.disc(c, 0, -52, 9, l); A.disc(c, 0, -76, 6, l); });
      for (const [x, y, t] of [[104, 104, 0], [W - 104, 104, PI / 2], [W - 104, H - 104, PI], [104, H - 104, -PI / 2]]) A.at(c, x, y, t, 1, () => { A.disc(c, 0, 0, 30, p.bg); A.stroke(c, l, 5, () => { c.moveTo(-28, 74); c.bezierCurveTo(-34, 14, 14, -34, 74, -28); c.moveTo(6, 6); c.bezierCurveTo(40, 6, 46, 40, 24, 42); c.bezierCurveTo(8, 42, 8, 26, 20, 26); }); });
    },
  },
  {
    id: "marble", name: "Marble & gold", font: "classic", metal: true, look: L({ headSize: 92, headLine: 1.14, kickerSpacing: 7 }), frame: "rounded", safe: inset(170, 215, 205),
    palettes: [P("White", "#f7f6f4", "#33323a", "#94763f", ["#b9bac0", "#c9a052"]), P("Rose", "#f9ecea", "#4a3238", "#a8705a", ["#e0b8b4", "#cf9a78"]), P("Green", "#1f3f38", "#f3efe2", "#dcbc72", ["#5f8a7c", "#dcbc72"]), P("Black", "#19191c", "#f4f0e6", "#dcbc72", ["#6a6a72", "#dcbc72"])],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, p.bg); for (let i = 0; i < 16; i++) A.wash(c, r() * W, r() * H, 200 + r() * 180, p.c[0], r, 0.018); for (let i = 0; i < 15; i++) { let x = r() * W * 1.2 - 200; let y = r() * H; const a = 0.5 + r() * 0.5; const w = 1 + r() * 4; for (let j = 0; j < 14; j++) { const nx = x + 45 + r() * 45; const ny = y + a * 60 * (r() * 1.6 - 0.15); A.stroke(c, A.alpha(p.c[0], 0.2 + r() * 0.3), w * (1 - j / 18), () => { c.moveTo(x, y); c.quadraticCurveTo(x + 20, y + r() * 30, nx, ny); }); if (r() > 0.7) A.stroke(c, A.alpha(p.c[0], 0.22), 1.4, () => { c.moveTo(nx, ny); c.lineTo(nx + 60 * r(), ny - 70 * r()); }); x = nx; y = ny; } }
      const g = A.gold(c, 0, 0, W, H, p.c[1]); A.frame(c, 92, 92 * k + 12, W - 184, H - 184 * k - 24, g, 6); A.frame(c, 110, 110 * k + 12, W - 220, H - 220 * k - 24, g, 2); const chunk = (pts: number[][]) => { A.poly(c, pts, g); }; chunk([[0, 0], [310, 0], [235, 60 * k], [150, 72 * k], [88, 165 * k], [0, 235 * k]]); chunk([[W, H], [W - 330, H], [W - 240, H - 55 * k], [W - 160, H - 86 * k], [W - 80, H - 170 * k], [W, H - 250 * k]]);
    },
  },
  {
    id: "terrazzo", name: "Terrazzo", font: "round", look: L({ headSize: 104 }), frame: "circle", behind: () => "#ffffff", safe: inset(190, 220, 215),
    palettes: [P("Candy", "#fdf1ea", "#4a3850", "#d2587a", ["#ee8a9a", "#f7c45a", "#6fbab0", "#8a86cf", "#e0714a"]), P("Sage", "#eef2e8", "#33463a", "#b8683a", ["#8fae8a", "#d99a5a", "#c7cfa8", "#5f8a78", "#e8c07a"]), P("Night", "#2b2d42", "#33344f", "#c24a6a", ["#ef8a9a", "#f7c45a", "#6fc4ba", "#9a9ae0", "#ff9a6a"])],
    paint(c, { W, H, p, r, k, box }) {
      fill(c, W, H, p.bg); for (let i = 0; i < 230; i++) { const x = r() * W; const y = r() * H; const s = 12 + r() * 32; const n = 4 + Math.floor(r() * 3); const t = r() * 6; const pts: number[][] = []; for (let j = 0; j < n; j++) { const a = t + (j / n) * PI * 2; const d = s * (0.55 + r() * 0.6); pts.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); } A.poly(c, pts, p.c[i % 5]); } sheet(c, box, "#ffffff", 72, 46, undefined, k);
    },
  },
  {
    id: "monogram", name: "Monogram wreath", font: "classic", look: L({ headSize: 88, headLine: 1.14, kickerSpacing: 6 }), frame: "circle", safe: inset(155, 520, 130),
    palettes: [P("Green", "#fdfcf8", "#34423a", "#8a7340", ["#8fae93", "#6f9478", "#b9cdb6", "#c4a25c"]), P("Navy", "#1d2a48", "#f5efe0", "#dcbf80", ["#7f9ac4", "#5f7cac", "#a9bede", "#dcbf80"]), P("Blush", "#fdf5f2", "#4c353a", "#a8646a", ["#e0a5a2", "#c98288", "#efcac4", "#c4a066"]), P("Black & white", "#ffffff", "#1f1f23", "#5a5a62", ["#44444c", "#6a6a72", "#a9a9b2", "#2f2f36"])],
    paint(c, { W, H, p, k, r, initials }) {
      const z = small(k); fill(c, W, H, p.bg); A.paper(c, W, H, r, isDark(p.bg)); const cx = W / 2; const cy = 275 * k; const R = 178 * z; for (let i = 0; i < 40; i++) { const a = (i / 40) * PI * 2; const x = cx + Math.cos(a) * R; const y = cy + Math.sin(a) * R; A.leaf(c, x, y, 62 * z, a + PI / 2 + 0.55, p.c[i % 3], 0.34); A.leaf(c, x, y, 54 * z, a + PI / 2 - 0.6, p.c[(i + 1) % 3], 0.32); } for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2 + 0.2; A.disc(c, cx + Math.cos(a) * R * 1.12, cy + Math.sin(a) * R * 1.12, 7 * z, p.c[3]); }
      const g = A.gold(c, cx - R, cy - R, cx + R, cy + R, p.c[3]); c.fillStyle = p.name === "Black & white" ? p.ink : g; c.textAlign = "center"; const two = initials.length > 1; const deva = initials.some((s) => /[\u0900-\u097F]/.test(s)); const f = (s: number) => `400 ${s}px ${deva ? '"FJ Tiro"' : '"FJ Playfair"'}`; if (two) { c.font = f(128 * z); c.fillText(initials[0], cx - 72 * z, cy + 44 * z); c.fillText(initials[1], cx + 72 * z, cy + 44 * z); c.font = `400 ${84 * z}px "FJ Vibes"`; c.fillText("&", cx, cy + 34 * z); } else if (initials[0]) { c.font = f(186 * z); c.fillText(initials[0], cx, cy + 64 * z); } else A.heart(c, cx, cy + 8, 120 * z, g);
      A.frame(c, 40, 40, W - 80, H - 80, p.c[3], 2.5);
    },
  },
  {
    id: "geometric", name: "Geometric gold", font: "classic", metal: true, look: L({ headSize: 88, headLine: 1.15, kickerSpacing: 6 }), frame: "rounded", safe: inset(205, 300, 270),
    palettes: [P("White", "#fbfaf7", "#38403c", "#8f7238", ["#c9a052", "#86a58b", "#a9c2a8", "#f3cfc8"]), P("Navy", "#1c2a45", "#f4eede", "#dcbc72", ["#dcbc72", "#6f9180", "#94b3a0", "#e8b6ae"]), P("Dusty blue", "#e3ebf0", "#2f404e", "#86692f", ["#c4994a", "#7f9d92", "#a8c0b4", "#f6e2dc"])],
    paint(c, { W, H, p, k, r }) {
      const z = small(k); fill(c, W, H, p.bg); A.paper(c, W, H, r, isDark(p.bg)); const g = A.gold(c, 0, 0, W, H, p.c[0]); const a = 130 * k; const pl = (pts: number[][], w: number) => A.stroke(c, g, w, () => { pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }); pl([[W / 2, a], [W - 120, a + 190 * k], [W - 95, H - a - 210 * k], [W / 2, H - a], [95, H - a - 210 * k], [120, a + 190 * k]], 6); pl([[W / 2 - 60, a + 45 * k], [W - 170, a + 130 * k], [W - 130, H / 2], [W - 175, H - a - 130 * k], [W / 2 + 50, H - a - 40 * k], [160, H - a - 150 * k], [122, H / 2], [165, a + 150 * k]], 2.6); for (const [x, y, q, w] of [[W / 2, a, W / 2 - 60, a + 45 * k], [W - 120, a + 190 * k, W - 170, a + 130 * k], [120, a + 190 * k, 165, a + 150 * k], [W / 2, H - a, W / 2 + 50, H - a - 40 * k]]) A.stroke(c, g, 2.6, () => { c.moveTo(x, y); c.lineTo(q, w); });
      const sp = (x: number, y: number, f: number, d: number) => { c.save(); c.translate(x, y); c.scale(f * z, d * z); for (const [t, l] of [[0.1, 330], [0.5, 290], [1.05, 280], [1.45, 330]]) A.branch(c, 0, 0, l, t, [p.c[1], p.c[2]], { n: 7, leaf: 0.23, bend: t < 0.8 ? 0.15 : -0.15 }); A.rose(c, 82, 78, 72, p.c[3]); A.rose(c, 172, 60, 46, A.darker(p.c[3], 0.06)); A.rose(c, 62, 172, 46, A.lighter(p.c[3], 0.25)); A.blossom(c, 146, 134, 28, "#ffffff", p.c[0]); c.restore(); }; sp(0, 0, 1, 1); sp(W, H, -1, -1);
    },
  },
  {
    id: "starry", name: "Starry night", font: "script", metal: true, look: L({ headSize: 134, headLine: 1.05, kickerSpacing: 5 }), frame: "circle", safe: inset(150, 260, 330),
    palettes: [P("Navy", "#121c3c", "#f4f1e6", "#e9cf94", ["#e9cf94", "#23305c", "#0c1329", "#5f78b8"]), P("Violet", "#241a47", "#f7f0fb", "#edcf9a", ["#edcf9a", "#3b2b6b", "#170f33", "#9a78c8"]), P("Teal", "#0c2f3a", "#eef7f4", "#e6cf94", ["#e6cf94", "#174858", "#071f28", "#5fa8a8"])],
    paint(c, { W, H, p, r, k, box }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, A.darker(p.bg, 0.3), p.bg, A.mix(p.bg, p.c[3], 0.35))); for (let i = 0; i < 9; i++) A.wash(c, 100 + i * 110, (120 + i * 95) * (H / 1400), 210, p.c[3], r, 0.022); A.starField(c, W, H * 0.85, 260, r, "#ffffff", box); A.glow(c, W / 2, 135 * k, 230, p.c[0], 0.3); A.crescent(c, W / 2, 135 * k, 68 * z, A.gold(c, W / 2 - 70, 60 * k, W / 2 + 70, 210 * k, p.c[0]));
      const con = (pts: number[][]) => { A.stroke(c, A.alpha(p.c[0], 0.5), 2, () => pts.forEach(([x, y], i) => (i ? c.lineTo(x, y * k) : c.moveTo(x, y * k)))); for (const [x, y] of pts) A.sparkle(c, x, y * k, 13, p.c[0]); }; con([[70, 95], [150, 150], [235, 130], [290, 205]]); con([[930, 100], [860, 165], [770, 120], [705, 190], [795, 245], [860, 165]]);
      const mt = (y: number, col: string, q: number) => { const t = A.rng(q); c.beginPath(); c.moveTo(0, H); c.lineTo(0, H - y * k); let x = 0; let up = true; while (x < W) { x += 60 + t() * 90; c.lineTo(x, H - (y + (up ? 60 + t() * 80 : -t() * 40)) * k); up = !up; } c.lineTo(W, H); c.closePath(); c.fillStyle = col; c.fill(); }; mt(170, p.c[1], 3); mt(90, A.mix(p.c[1], p.c[2], 0.6), 6); for (let i = 0; i < 22; i++) A.pine(c, i * 48, H + 6, (70 + ((i * 37) % 60)) * z, p.c[2]);
    },
  },
  {
    id: "beach", name: "Seaside", font: "script", look: L({ headSize: 132, headLine: 1.05, kickerSpacing: 4 }), frame: "circle", safe: inset(150, 350, 260),
    palettes: [P("Shore", "#fbf0dc", "#2f4a58", "#c0634a", ["#7fc8d4", "#4fa8bf", "#f0b8a5", "#e5cfa5"], undefined, "#2a6a80"), P("Blush sand", "#fdeee6", "#55404a", "#b8566a", ["#a3d5d8", "#6fb5bd", "#f3a99a", "#ecd2bd"], undefined, "#a4506a"), P("Evening", "#2a4a66", "#fff6e8", "#ffc79a", ["#4f86a8", "#336a90", "#f3a98f", "#3d6480"])],
    paint(c, { W, H, p, k, r }) {
      const z = small(k); fill(c, W, H, p.bg); for (let i = 0; i < 700; i++) { c.fillStyle = A.alpha(isDark(p.bg) ? "#ffffff" : "#a07a4a", 0.12); c.fillRect(r() * W, r() * H, 2.6, 2.6); } const sea = (y: number, col: string, s: number) => { c.save(); c.translate(0, H); c.scale(1, -1); B.waves(c, W, H, H - y, 20 * k, 330, col, s); c.restore(); }; sea(258 * k, "#ffffff", 20); sea(240 * k, A.lighter(p.c[0], 0.45), 40); sea(195 * k, p.c[0], 90); sea(125 * k, A.mix(p.c[0], p.c[1], 0.5), 150); sea(60 * k, p.c[1], 30);
      B.shell(c, 150, H - 125 * k, 86 * z, p.c[2], -0.3); B.shell(c, 860, H - 130 * k, 78 * z, A.lighter(p.c[2], 0.35), 0.3); A.star(c, 310, H - 95 * k, 74 * z, A.darker(p.c[2], 0.06), 5, 0.48, 0.2); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) A.disc(c, 310 + Math.cos(0.2 + (i * PI * 2) / 5) * (j * 16 + 6) * z, H - 95 * k + Math.sin(0.2 + (i * PI * 2) / 5) * (j * 16 + 6) * z, 3.4, "rgba(255,255,255,0.7)"); B.conch(c, 660, H - 92 * k, 78 * z, 0.15); for (const [x, y, s] of [[420, 70, 11], [455, 100, 8], [490, 62, 13], [545, 95, 9], [760, 60, 10], [235, 55, 9]]) A.disc(c, x, H - y * k, s, A.shine(c, x - 3, H - y * k - 3, s * 1.4, "#ffffff", "#dcd0c8"));
    },
  },
  {
    id: "stripes", name: "Striped border", font: "classic", look: L({ headSize: 92, headLine: 1.14, kickerSpacing: 6 }), frame: "circle", behind: () => "#fffdf8", safe: inset(190, 215, 205),
    palettes: [P("Navy", "#26396b", "#26304f", "#b8433f", ["#ffffff", "#c9a052"]), P("Blush", "#f0a9ad", "#5a333c", "#b8566a", ["#ffffff", "#c9a052"]), P("Green", "#3f7f62", "#24402f", "#a8693a", ["#ffffff", "#c9a052"]), P("Black", "#222226", "#26262b", "#9a7a3a", ["#ffffff", "#c9a052"]), P("Yellow", "#f7c948", "#4a3a1a", "#c0602a", ["#ffffff", "#c9a052"])],
    paint(c, { W, H, p, k, box }) {
      fill(c, W, H, p.c[0]); c.fillStyle = p.bg; for (let i = 0; i < 18; i += 2) c.fillRect((i * W) / 17, 0, W / 17, H); const pad = 92; const y0 = box.y - 105 * k; const h = box.h + 205 * k; c.save(); c.shadowColor = "rgba(0,0,0,0.25)"; c.shadowBlur = 20 * (c.getTransform().a || 1); A.roundRect(c, box.x - pad, y0, box.w + pad * 2, h, 20); c.fillStyle = "#fffdf8"; c.fill(); c.restore(); A.frame(c, box.x - pad + 18, y0 + 18, box.w + pad * 2 - 36, h - 36, p.c[1], 3, 10);
      A.bow(c, W / 2, y0 + 4, 92 * small(k), p.bg);
    },
  },
  {
    id: "gingham", name: "Gingham & lace", font: "brush", look: L({ headSize: 104, headLine: 1.2 }), frame: "circle", behind: () => "#ffffff", safe: inset(150, 300, 295),
    palettes: [P("Pink", "#f39ab0", "#5a2f42", "#cf4b7d", ["#ffffff", "#e9668f", "#8fb58a"]), P("Blue", "#8db8e6", "#2f4668", "#3f7ab8", ["#ffffff", "#4f86c8", "#8fb58a"]), P("Yellow", "#f6cf5f", "#54402a", "#c8691f", ["#ffffff", "#ee9a3a", "#8fb58a"]), P("Sage", "#a3bf9a", "#33462f", "#b8603f", ["#ffffff", "#e08a6a", "#6f9468"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, "#ffffff"); const band = (y: number, h: number) => { c.save(); c.beginPath(); c.rect(0, y, W, h); c.clip(); const s = 40; c.fillStyle = "#ffffff"; c.fillRect(0, y, W, h); c.fillStyle = A.alpha(p.bg, 0.55); for (let x = 0; x < W; x += s * 2) c.fillRect(x, y, s, h); for (let v = y; v < y + h; v += s * 2) c.fillRect(0, v, W, s); c.restore(); }; band(0, 185 * k); band(H - 185 * k, 185 * k); scallop(c, W, 185 * k, 16, p.bg); scallop(c, W, H - 185 * k, 16, p.bg, true); for (let i = 0; i < 16; i++) for (const y of [195 * k, H - 195 * k]) A.disc(c, ((i + 0.5) * W) / 16, y, 7, "#ffffff");
      for (const y of [100 * k, H - 98 * k]) { for (const d of [-1, 1]) for (const [a, l] of [[-0.12, 210], [0.3, 160]]) A.branch(c, W / 2, y, l * z, d > 0 ? a : PI - a, [p.c[2], A.lighter(p.c[2], 0.25)], { n: 6, leaf: 0.25 }); for (const [x, s] of [[0, 62], [-88, 46], [88, 46]]) A.daisy(c, W / 2 + x * z, y, s * z, "#ffffff", "#f5b32b", 14, x); }
    },
  },
];
