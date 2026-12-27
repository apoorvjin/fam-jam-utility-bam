// Card designs. Each one paints around a clear area for the words, adapts to every card shape,
// and comes in a few colour schemes.
import * as A from "./art";
import type { Ctx, Rng } from "./art";
import type { Box, Look } from "./layout";
import type { FontId, FrameShape } from "./model";

/** bg: paper; ink: main text; soft: quieter text; accent: small headings; c: colours for the drawings. */
export type Palette = { name: string; bg: string; ink: string; soft: string; accent: string; head?: string; c: string[] };
export type Scene = { W: number; H: number; p: Palette; r: Rng; box: Box; /** 1 on a card, smaller on a square one. */ k: number };
export type Design = {
  id: string;
  name: string;
  font: Exclude<FontId, "design">;
  look: Look;
  frame: Exclude<FrameShape, "design">;
  palettes: Palette[];
  /** Metallic main line. */
  metal?: boolean;
  safe: (W: number, H: number, k: number) => Box;
  paint: (c: Ctx, s: Scene) => void;
};

const P = (name: string, bg: string, ink: string, accent: string, c: string[], soft = A.mix(ink, bg, 0.25), head?: string): Palette => ({ name, bg, ink, accent, c, soft, head });
const L = (o: Partial<Look> = {}): Look => ({ headSize: 100, headLine: 1.12, headUpper: false, headSpacing: 0, kickerUpper: true, kickerSpacing: 5, align: "middle", ...o });
const SCRIPT = L({ headSize: 128, headLine: 1.05 });
/** Clear area for the words. Drawings shrink less than a square card does, so some designs need extra room there. */
const inset = (x: number, top: number, bottom: number, sqTop = 0, sqBottom = 0) => (W: number, H: number, k: number): Box => { const a = top * k + (k < 1 ? sqTop : 0); const b = bottom * k + (k < 1 ? sqBottom : 0); return { x, y: a, w: W - x * 2, h: H - a - b }; };
const fill = (c: Ctx, W: number, H: number, f: string | CanvasGradient) => { c.fillStyle = f; c.fillRect(0, 0, W, H); };
const { PI } = Math;

export const DESIGNS: Design[] = [
  {
    id: "balloons", name: "Balloons", font: "round", look: L({ headSize: 108 }), frame: "circle", safe: inset(130, 385, 95),
    palettes: [
      P("Party", "#fff8ee", "#3b3355", "#e4576b", ["#ef5b6b", "#ffb93c", "#4aa8e0", "#66bf8a", "#a97bd6"]),
      P("Blue sky", "#eaf5fd", "#1f3f63", "#2b7fc4", ["#2f86d1", "#7cc1ee", "#ffcf4d", "#f5f9ff", "#4d6fc1"]),
      P("Blush", "#fff1f2", "#6a2f49", "#d64d7c", ["#f28cab", "#ffc6d3", "#e75f8b", "#ffdfb8", "#c78bd3"]),
      P("Midnight", "#1f2447", "#fff6e3", "#ffc95e", ["#ffc95e", "#f47c8d", "#7fb8f2", "#c6a5f0", "#7ed6ae"]),
    ],
    paint(c, { W, H, p, r, box, k }) {
      fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[1], 0.16)));
      A.confetti(c, W, H, p.c, 90, r, { x: box.x - 40, y: box.y - 10, w: box.w + 80, h: box.h + 20 });
      const b: [number, number, number, number, number][] = [[95, 150, 92, 0, -0.12], [905, 165, 95, 2, 0.12], [262, 92, 82, 1, -0.06], [742, 88, 84, 4, 0.07], [180, 285, 70, 3, -0.1], [832, 300, 68, 1, 0.1], [430, 135, 74, 2, 0], [592, 150, 78, 0, 0.04]];
      for (const [x, y, s, i, t] of b) A.balloon(c, x, y * k + 10, s * (0.6 + 0.4 * k), p.c[i], { string: 1.5, turn: t });
    },
  },
  {
    id: "confetti", name: "Confetti", font: "clean", look: L({ headSize: 104, headLine: 1.08 }), frame: "circle", safe: inset(140, 245, 245),
    palettes: [
      P("Bright", "#ffffff", "#25263a", "#ec4e6e", ["#ec4e6e", "#ffb52e", "#29a5de", "#5ec28c", "#8c62d3"]),
      P("Gold on navy", "#16213f", "#fdf6e4", "#f0c263", ["#f0c263", "#fff0c4", "#d99b3a", "#8ea7dd", "#ffffff"]),
      P("Peach", "#fff0e6", "#51303a", "#dd6547", ["#f28a63", "#ffc58a", "#e7587a", "#f7dcb4", "#b05d78"]),
      P("Mint", "#edfaf4", "#1c4a41", "#1c9474", ["#38b48f", "#a5e0c8", "#ffca5f", "#ff8f7a", "#5bb4c9"]),
    ],
    paint(c, { W, H, p, r, k, box }) {
      fill(c, W, H, p.bg);
      const colours = p.c;
      for (const top of [true, false]) for (let i = 0; i < 330; i++) {
        const d = Math.pow(r(), 1.9) * 300 * k; const x = r() * W; const y = top ? d : H - d; const s = (9 + r() * 15) * (1 - d / 620); const col = colours[Math.floor(r() * colours.length)]; const q = r(); const turn = r() * 6.3;
        if (x > box.x - 20 && x < box.x + box.w + 20 && y > box.y - 14 && y < box.y + box.h + 14) continue;
        A.at(c, x, y, turn, s, () => { if (q < 0.45) { c.fillStyle = col; c.fillRect(-0.8, -0.32, 1.6, 0.64); } else if (q < 0.75) A.disc(c, 0, 0, 0.5, col); else if (q < 0.9) A.star(c, 0, 0, 0.85, col); else A.stroke(c, col, 0.24, () => { c.moveTo(-1.2, 0); c.bezierCurveTo(-0.5, -1.2, 0.2, 1.2, 1.2, 0); }); });
      }
    },
  },
  {
    id: "cake", name: "Birthday cake", font: "brush", look: L({ headSize: 104, headLine: 1.2, align: "middle" }), frame: "circle", safe: inset(135, 215, 395, 0, 55),
    palettes: [
      P("Strawberry", "#fff3f1", "#6b2f3f", "#e2557a", ["#f39db5", "#fffaf2", "#e2557a", "#ffc857", "#7cc6b8"]),
      P("Chocolate", "#fdf2e4", "#54301f", "#c56a34", ["#8a5236", "#fff3df", "#e8893f", "#f6c561", "#d9574f"]),
      P("Blueberry", "#eff3fd", "#2f3768", "#5a6bd0", ["#8b9be8", "#ffffff", "#5a6bd0", "#ffcf6b", "#ef8aa8"]),
    ],
    paint(c, { W, H, p, r, box, k }) {
      fill(c, W, H, p.bg);
      for (let y = 40; y < H; y += 74) for (let x = (Math.round(y / 74) % 2) * 37 + 20; x < W; x += 74) A.disc(c, x, y, 5, A.alpha(p.c[0], 0.18));
      A.bunting(c, -10, 30 * k, W + 10, 30 * k, 80 * k, [p.c[2], p.c[3], p.c[4], p.c[0]], 12);
      const s = 205 * (0.45 + 0.55 * k); const base = H - 42 * k; c.fillStyle = A.mix(p.bg, p.c[0], 0.3); c.fillRect(0, base - 8, W, H - base + 8);
      A.cake(c, W / 2, base - 8, s, p.c[0], p.c[1], p.c[2]);
      A.gift(c, 150, base, 105 * (0.5 + 0.5 * k), p.c[4], p.c[3]); A.gift(c, 855, base, 118 * (0.5 + 0.5 * k), p.c[3], p.c[2]); A.gift(c, 262, base, 66 * (0.5 + 0.5 * k), p.c[2], p.c[1]);
      A.confetti(c, W, H * 0.8, [p.c[2], p.c[3], p.c[4]], 50, r, { x: box.x - 60, y: box.y - 20, w: box.w + 120, h: box.h + 60 }, 0.8);
    },
  },
  {
    id: "space", name: "Outer space", font: "round", look: L({ headSize: 104 }), frame: "circle", safe: inset(150, 330, 205),
    palettes: [
      P("Galaxy", "#1a1b46", "#ffffff", "#ffd45c", ["#ef5b6b", "#ffd45c", "#5fc3e8", "#a884ee", "#ff9b52"]),
      P("Teal", "#0d3b4a", "#f4fffb", "#ffcf6b", ["#ff8a5c", "#ffcf6b", "#7fe0cf", "#f3a5bd", "#8bbdf2"]),
      P("Plum", "#3a1648", "#fff4fb", "#ffc35e", ["#ff6f91", "#ffc35e", "#7fd1ee", "#d79bf2", "#ff9671"]),
    ],
    paint(c, { W, H, p, r, k, box }) {
      fill(c, W, H, A.down(c, 0, H, A.darker(p.bg, 0.25), p.bg, A.lighter(p.bg, 0.14)));
      A.starField(c, W, H, 190, r, "#ffffff", box);
      const z = 0.55 + 0.45 * k;
      A.planet(c, 165, 180 * k, 88 * z, p.c[3], p.c[1]); A.rocket(c, 770, 185 * k, 112 * z, 0.55, "#f8f8ff", p.c[0], p.c[2]); A.planet(c, 455, 112 * k, 36 * z, p.c[4]);
      c.beginPath(); c.ellipse(W / 2, H + 330 * k, 900, 490 * k, 0, 0, PI * 2); c.fillStyle = A.lighter(p.bg, 0.3); c.fill();
      for (const [x, y, s] of [[180, 72, 34], [430, 105, 22], [640, 60, 40], [860, 82, 26], [320, 40, 16]]) { A.oval(c, x, H - y * k, s * 1.5, s * 0.55 * k, A.lighter(p.bg, 0.16)); }
      A.planet(c, 905, H - 260 * k, 44 * z, p.c[2]); A.star(c, 75, H - 290 * k, 24, p.c[1]); A.star(c, 930, 440 * k, 17, p.c[1]); A.star(c, 62, 470 * k, 14, p.c[0]);
    },
  },
  {
    id: "rainbow", name: "Rainbow", font: "round", look: L({ headSize: 102 }), frame: "circle", safe: inset(145, 440, 175),
    palettes: [
      P("Pastel", "#f4fafe", "#4a4a6e", "#e0708e", ["#f59aa8", "#ffc79a", "#ffe6a0", "#a9dcb6", "#9fcdf0", "#c9b3ea"]),
      P("Boho", "#fbf3ea", "#5d4037", "#b9643f", ["#b9643f", "#d99a6c", "#e8c39e", "#c8a78b", "#93a58c", "#6f8a7d"]),
      P("Bright", "#e6f6ff", "#28406b", "#e5484d", ["#ee4d5a", "#ff9838", "#ffd23f", "#5fbf6a", "#3da5e0", "#8b62cf"]),
    ],
    paint(c, { W, H, p, k }) {
      fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[4], 0.22)));
      A.rainbow(c, W / 2, 395 * k, 345 * (0.35 + 0.65 * k), p.c);
      const w = "#ffffff"; const rr = 345 * (0.35 + 0.65 * k) * 0.76;
      A.cloud(c, W / 2 - rr, 395 * k, 125 * k + 20, w); A.cloud(c, W / 2 + rr, 395 * k, 125 * k + 20, w); A.cloud(c, 85, 150 * k, 80, A.alpha(w, 0.85)); A.cloud(c, 930, 110 * k, 90, A.alpha(w, 0.85));
      for (const [x, y, s] of [[120, 300, 16], [880, 260, 18], [500, 25, 14], [250, 60, 11], [745, 50, 12]]) A.star(c, x, y * k + 6, s, p.c[2]);
      for (const [x, y, s] of [[70, 40, 150], [300, 20, 170], [560, 34, 160], [800, 16, 180], [985, 46, 140]]) A.cloud(c, x, H - y * k, s * (0.6 + 0.4 * k), w);
    },
  },
  {
    id: "teddy", name: "Teddy", font: "round", look: L({ headSize: 96 }), frame: "circle", safe: inset(150, 215, 410),
    palettes: [
      P("Honey", "#fdf5e9", "#5a4032", "#d67b45", ["#c8946a", "#f3dfc6", "#6fb3c9", "#f2a93b", "#e88b7d"]),
      P("Sky", "#ecf6fb", "#2f4d66", "#3a8fbe", ["#b98b68", "#f3dfc6", "#3a8fbe", "#ffd06a", "#8ec9e6"]),
      P("Rose", "#fdf0f1", "#6b3b4b", "#d8638a", ["#caa07c", "#f8e6d4", "#e77fa1", "#ffd28a", "#f3b1c3"]),
    ],
    paint(c, { W, H, p, k }) {
      fill(c, W, H, p.bg); const z = 0.45 + 0.55 * k;
      A.bunting(c, -10, 28 * k, W + 10, 28 * k, 78 * k, [p.c[2], p.c[3], p.c[4]], 11);
      A.oval(c, W / 2, H + 40 * k, 760, 175 * k, A.mix(p.bg, p.c[2], 0.28));
      A.balloon(c, 215, H - 330 * k, 62 * z, p.c[4], { string: 3, turn: -0.08 }); A.balloon(c, 130, H - 268 * k, 52 * z, p.c[3], { string: 2.6, turn: -0.12 }); A.balloon(c, 800, H - 332 * k, 60 * z, p.c[2], { string: 3, turn: 0.07 }); A.balloon(c, 885, H - 262 * k, 52 * z, p.c[4], { string: 2.6, turn: 0.1 });
      A.teddy(c, W / 2, H - 128 * k, 146 * z, p.c[0], p.c[1], p.c[2]);
      for (const [x, y, s] of [[62, 330, 13], [940, 300, 15], [80, 640, 12], [930, 660, 12]]) A.heart(c, x, y * k, s * 2, A.alpha(p.c[4], 0.7), x < 500 ? -0.2 : 0.2);
    },
  },
  {
    id: "gatsby", name: "Golden evening", font: "caps", metal: true, look: L({ headSize: 82, headLine: 1.18, headUpper: true, headSpacing: 3, kickerSpacing: 7 }), frame: "rounded", safe: inset(175, 245, 225),
    palettes: [
      P("Black & gold", "#14130f", "#f3e9d2", "#d9b45f", ["#d9b45f"]),
      P("Emerald", "#0f3a33", "#f2ecd9", "#dcbc6c", ["#dcbc6c"]),
      P("Navy", "#131f40", "#f1ead8", "#d8b566", ["#d8b566"]),
      P("Burgundy", "#4a1220", "#f7ead9", "#e0b86c", ["#e0b86c"]),
    ],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, A.shine(c, W / 2, H / 2, H * 0.75, A.lighter(p.bg, 0.09), A.darker(p.bg, 0.25))); A.paper(c, W, H, r, true);
      const g = A.gold(c, 0, 0, W, H, p.c[0]); A.decoFrame(c, W, H, g);
      A.fan(c, W / 2, 66, 135 * k + 10, g, 0.16, PI - 0.16, 12); A.fan(c, W / 2, H - 66, 135 * k + 10, g, PI + 0.16, 2 * PI - 0.16, 12);
      for (const x of [150, W - 150]) for (const y of [150, H - 150]) { A.at(c, x, y, PI / 4, 1, () => { c.fillStyle = g; c.fillRect(-7, -7, 14, 14); }); }
    },
  },
  {
    id: "roses", name: "Rose garden", font: "script", look: { ...SCRIPT, kickerSpacing: 3, ends: 0.74 }, frame: "arch", safe: inset(180, 300, 285),
    palettes: [
      P("Blush", "#fffaf6", "#4c3b3b", "#b4636c", ["#dd8a94", "#eab6b1", "#c4616f", "#8ea58c", "#6f8b74"], undefined, "#a94e5a"),
      P("Peach", "#fffaf2", "#4f4034", "#c06f42", ["#f0a482", "#f7cfae", "#d9775a", "#9aa97f", "#7a9170"], undefined, "#b9603a"),
      P("Lilac", "#fbf8fd", "#443b54", "#7d5fa3", ["#b596d6", "#d9c3ea", "#8d69b8", "#8fa89a", "#6d8b7e"], undefined, "#6f4f98"),
      P("Red", "#fffaf5", "#42292a", "#a11f31", ["#c62f42", "#e0687a", "#9c1a2c", "#5c7b5b", "#446447"], undefined, "#9c1a2c"),
    ],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, p.bg); A.paper(c, W, H, r); const z = 0.6 + 0.4 * k;
      const corner = (x: number, y: number, fx: number, fy: number) => { c.save(); c.translate(x, y); c.scale(fx * z, fy * z);
        A.wash(c, 120, 110, 230, p.c[1], r, 0.05);
        for (const [a, l] of [[0.05, 420], [0.32, 330], [1.25, 340], [1.52, 430], [0.8, 290]]) A.branch(c, 60, 60, l, a, [p.c[3], p.c[4]], { n: 7, leaf: 0.23, bend: a < 0.8 ? 0.2 : -0.2 });
        A.rose(c, 262, 62, 52, p.c[1], 0.4); A.rose(c, 60, 268, 54, p.c[1], 1.2); A.blossom(c, 340, 38, 28, A.lighter(p.c[0], 0.4), "#f2c879"); A.blossom(c, 40, 352, 30, A.lighter(p.c[0], 0.4), "#f2c879", 1);
        A.rose(c, 98, 98, 100, p.c[0]); A.rose(c, 196, 158, 62, p.c[2], 0.8); A.blossom(c, 132, 222, 36, A.lighter(p.c[0], 0.5), "#f2c879", 0.5); c.restore(); };
      corner(0, 0, 1, 1); corner(W, H, -1, -1);
      const small = (x: number, y: number, fx: number, fy: number) => { c.save(); c.translate(x, y); c.scale(fx * z, fy * z); A.branch(c, 18, 18, 230, 0.25, [p.c[3], p.c[4]], { n: 6, leaf: 0.24, bend: 0.2 }); A.branch(c, 18, 18, 230, 1.32, [p.c[4], p.c[3]], { n: 6, leaf: 0.24, bend: -0.2 }); A.rose(c, 52, 52, 50, p.c[1]); A.blossom(c, 118, 42, 24, A.lighter(p.c[0], 0.45), "#f2c879"); c.restore(); };
      small(W, 0, -1, 1); small(0, H, 1, -1);
    },
  },
  {
    id: "eucalyptus", name: "Eucalyptus", font: "classic", look: L({ headSize: 92, headLine: 1.14 }), frame: "arch", safe: inset(160, 330, 200),
    palettes: [
      P("Sage", "#fbfbf7", "#37423b", "#6d8a72", ["#9db59f", "#7f9d86", "#b9cbb8", "#c9a96a"]),
      P("Olive", "#fbf8ef", "#43412c", "#87804a", ["#a9a66e", "#8b8a55", "#c6c396", "#c08a55"]),
      P("Dusty blue", "#f7fafb", "#33434e", "#5f7f92", ["#9bb4c2", "#7c9aab", "#bfd0d8", "#c5a572"]),
      P("Forest", "#1f332b", "#f3efe2", "#cdb67a", ["#6f957d", "#547b64", "#8fb09a", "#d6bd7e"]),
    ],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, p.bg); A.paper(c, W, H, r, p.bg < "#7"); const z = 0.62 + 0.38 * k; const g = A.gold(c, 0, 0, W, H, p.c[3]);
      A.frame(c, 62, 62 * k + 18, W - 124, H - 124 * k - 36, g, 3);
      const side = (f: number) => { c.save(); c.translate(W / 2, 92 * k); c.scale(f * z, z);
        A.wash(c, 190, 30, 190, p.c[2], r, 0.045);
        A.branch(c, 0, 0, 470, 0.06, [p.c[0], p.c[1], p.c[2]], { n: 8, leaf: 0.21, round: true, bend: 0.16 }); A.branch(c, 20, 10, 400, 0.4, [p.c[1], p.c[0]], { n: 8, leaf: 0.2, fat: 0.24, bend: 0.2 }); A.branch(c, 10, -6, 360, -0.24, [p.c[2], p.c[0]], { n: 7, leaf: 0.2, round: true, bend: -0.12 }); A.branch(c, 0, 14, 250, 0.82, [p.c[0], p.c[2]], { n: 6, leaf: 0.23, fat: 0.26 }); c.restore(); };
      side(1); side(-1);
      const blooms = A.lighter(p.c[2], 0.62); for (const [x, y, s] of [[0, 8, 50], [-70, 26, 32], [70, 28, 34], [-24, 62, 26], [32, 66, 24]]) A.blossom(c, W / 2 + x * z, 92 * k + y * z, s * z, blooms, p.c[3], x);
      for (const f of [1, -1]) { c.save(); c.translate(W / 2, H - 72 * k); c.scale(f * z, z); A.branch(c, 0, 0, 300, -0.05, [p.c[1], p.c[0], p.c[2]], { n: 7, leaf: 0.21, round: true, bend: -0.1 }); c.restore(); } A.blossom(c, W / 2, H - 72 * k, 30 * z, blooms, p.c[3]);
    },
  },
  {
    id: "bloom", name: "Wildflowers", font: "brush", look: L({ headSize: 102, headLine: 1.22 }), frame: "circle", safe: inset(130, 150, 400),
    palettes: [
      P("Meadow", "#fffbf0", "#3d4a3b", "#d8613f", ["#ee6f57", "#ffc145", "#ffffff", "#7d9bd6", "#6e9b62", "#4f7f52"]),
      P("Pink", "#fff4f5", "#59344a", "#cf4b7d", ["#e9668f", "#f8b8c8", "#ffffff", "#a277c7", "#80a878", "#5e8a63"]),
      P("Dusk", "#2b2f4f", "#fff5e4", "#ffc074", ["#ff8b73", "#ffc863", "#f6e9ff", "#9fb5f5", "#6fa88b", "#4d8570"]),
    ],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[1], 0.14))); const z = 0.5 + 0.5 * k;
      const stem = (x: number, top: number, bend: number) => A.stroke(c, p.c[5], 5, () => { c.moveTo(x + bend, H + 10); c.quadraticCurveTo(x - bend * 0.4, H - (H - top) * 0.45, x, top); });
      for (let i = 0; i < 46; i++) { const x = r() * W; A.leaf(c, x, H + 12, (90 + r() * 170) * z, -PI / 2 + (r() - 0.5) * 0.7, r() > 0.5 ? p.c[4] : p.c[5], 0.09); }
      const f: [number, number, number, number][] = [[70, 330, 58, 0], [168, 215, 48, 1], [262, 290, 50, 3], [350, 175, 44, 2], [440, 235, 40, 0], [540, 165, 46, 1], [632, 250, 46, 3], [725, 185, 48, 2], [820, 300, 56, 0], [915, 215, 50, 1], [955, 355, 40, 3], [30, 180, 40, 3], [118, 120, 36, 2], [300, 95, 34, 0], [480, 85, 34, 3], [672, 95, 34, 0], [868, 105, 38, 2]];
      for (const [x, y] of f) stem(x, H - y * k, (x % 7) * 8 - 24);
      for (const [x, y, s, t] of f) { const Y = H - y * k; const R = s * z; if (t === 0) { A.blossom(c, x, Y, R * 1.12, p.c[0], "#4b2a2a", x); } else if (t === 1) A.daisy(c, x, Y, R, p.c[1], "#8a5a2b", 13, x); else if (t === 2) A.daisy(c, x, Y, R, p.c[2], "#f2b632", 14, x); else A.blossom(c, x, Y, R * 0.95, p.c[3], "#fff1b8", x); }
      for (const [x, y, t] of [[150, 90, 0.4], [850, 115, -0.5]]) A.at(c, x, y * k, t, 34 * z, () => { for (const d of [-1, 1]) { A.oval(c, d * 0.52, -0.28, 0.52, 0.4, p.c[d > 0 ? 0 : 3], d * -0.5); A.oval(c, d * 0.4, 0.32, 0.36, 0.3, A.lighter(p.c[d > 0 ? 0 : 3], 0.25), d * 0.5); } A.oval(c, 0, 0, 0.09, 0.5, "#4b3a3a"); });
    },
  },
  {
    id: "shaadi", name: "Royal arch", font: "classic", metal: true, look: L({ headSize: 88, headLine: 1.16 }), frame: "arch", safe: inset(210, 330, 205),
    palettes: [
      P("Maroon", "#6d1426", "#fff1d9", "#f1c878", ["#7f1b30", "#e2b355", "#b8323f", "#f39a2b"]),
      P("Peacock", "#0c4a55", "#fdf3df", "#f0c97a", ["#0f5c68", "#e0b65c", "#1f8a86", "#e8567c"]),
      P("Ivory", "#8c2b3a", "#5b2430", "#a83a45", ["#fff7e8", "#cf9f45", "#d8893f", "#d9566b"], "#7d4a52"),
      P("Royal blue", "#1d2a63", "#fff3da", "#f2cc7d", ["#26367a", "#e3b75e", "#7a4fa8", "#f0835c"]),
    ],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, p.bg); const g = A.gold(c, 0, 0, W, H, p.c[1]);
      for (let y = 0; y < H + 60; y += 66) for (let x = (Math.round(y / 66) % 2) * 33; x < W + 60; x += 66) { A.star(c, x, y, 11, A.alpha(p.c[1], 0.2), 4, 0.36); A.disc(c, x + 33, y, 2.4, A.alpha(p.c[1], 0.3)); }
      A.archPath(c, 92, 118 * k, W - 184, H - 205 * k); c.fillStyle = p.c[0]; c.fill(); c.save(); c.clip();
      A.lineMandala(c, W / 2, H * 0.55, 390, A.alpha(p.c[1], 0.15), 2); A.lineMandala(c, W / 2, H - 82 * k, 135 * k, A.alpha(p.c[1], 0.5), 2); c.restore();
      A.archPath(c, 92, 118 * k, W - 184, H - 205 * k); c.strokeStyle = g; c.lineWidth = 9; c.stroke(); A.archPath(c, 112, 145 * k, W - 224, H - 252 * k); c.lineWidth = 2.5; c.stroke();
      A.frame(c, 26, 26, W - 52, H - 52, g, 5);
      const z = 0.6 + 0.4 * k; for (const f of [1, -1]) { const x0 = f > 0 ? 62 : W - 62; for (let j = 0; j < 9; j++) A.marigold(c, x0, 60 * k + j * 41 * z, 25 * z * (1 - j * 0.035), [p.c[3], A.lighter(p.c[3], 0.25), p.c[2]][j % 3], j); A.lotus(c, f > 0 ? 142 : W - 142, H - 82 * k, 70 * z, p.c[3]); }
      A.lotus(c, W / 2, 222 * k + 12, 62 * z, A.lighter(p.c[3], 0.12)); void r;
    },
  },
  {
    id: "marigold", name: "Marigold toran", font: "classic", look: L({ headSize: 92, headLine: 1.14 }), frame: "arch", safe: inset(150, 355, 245),
    palettes: [
      P("Haldi", "#fff6df", "#5a2a16", "#c2461f", ["#f59a1f", "#f7c02f", "#e8661b", "#4f8a3f", "#a42a2a"]),
      P("Festive red", "#9c1f2e", "#fff3da", "#ffd374", ["#ffa52b", "#ffcf4a", "#ff7e33", "#5e9c4a", "#ffd374"]),
      P("Leaf", "#f3f8ea", "#29442c", "#b9511e", ["#f59a1f", "#f9c63a", "#ffffff", "#3f7d3c", "#2f6a4a"]),
    ],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, A.shine(c, W / 2, H * 0.5, H * 0.75, A.lighter(p.bg, 0.12), p.bg)); A.paper(c, W, H, r); const z = 0.6 + 0.4 * k;
      A.lineMandala(c, W / 2, H + 40 * k, 270 * z, A.alpha(p.c[4], 0.32), 3);
      A.toran(c, W, 34, [p.c[0], p.c[1], p.c[2]], p.c[3], { len: 5 * k + 0.5, r: 27 * z, drops: 9 });
      for (const x of [118, W - 118]) { A.leaf(c, x, H - 90 * k, 92 * z, -0.4, p.c[3]); A.leaf(c, x, H - 90 * k, 92 * z, PI + 0.4, p.c[3]); A.leaf(c, x, H - 90 * k, 92 * z, -PI / 2, A.darker(p.c[3], 0.1)); A.marigold(c, x - 38 * z, H - 66 * k, 42 * z, p.c[1]); A.marigold(c, x + 40 * z, H - 64 * k, 44 * z, p.c[2]); A.marigold(c, x, H - 104 * k, 47 * z, p.c[0]); }
      A.diya(c, W / 2, H - 92 * k, 62 * z, "#b4502a", "#ffd45c"); for (const d of [-1, 1]) A.diya(c, W / 2 + d * 145, H - 70 * k, 42 * z, "#b4502a", "#ffd45c");
    },
  },
  {
    id: "lotus", name: "Lotus pond", font: "classic", look: L({ headSize: 90 }), frame: "circle", safe: inset(150, 205, 380),
    palettes: [
      P("Dawn", "#fff5f1", "#5a3347", "#c5587f", ["#ec86a8", "#f8c0c9", "#6fae9e", "#4d8f83", "#d9a441"]),
      P("Lagoon", "#e9f6f4", "#1d4a4c", "#c4557c", ["#e87ba0", "#f7bccb", "#3f9a8d", "#2b7a72", "#c99b3f"]),
      P("Night", "#1c2f4d", "#fdf1e6", "#f5bfa0", ["#f394b1", "#f8c7d4", "#3f7f86", "#2f6370", "#e9c477"]),
    ],
    paint(c, { W, H, p, r, k }) {
      const z = 0.5 + 0.5 * k; fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[1], 0.3), A.mix(p.bg, p.c[2], 0.35)));
      A.lineMandala(c, W / 2, 10, 270 * z, A.alpha(p.c[4], 0.42), 2.4);
      A.glow(c, W / 2, H - 330 * k, 420, "#fff1d0", 0.35); const water = H - 190 * k; c.fillStyle = A.down(c, water, H, A.alpha(p.c[2], 0.5), p.c[3]); c.fillRect(0, water, W, H - water);
      for (let i = 0; i < 26; i++) { const y = water + 14 + r() * (H - water); A.oval(c, r() * W, y, 40 + r() * 80, 2.2, "rgba(255,255,255,0.22)"); }
      const pad = (x: number, y: number, s: number) => { c.beginPath(); c.moveTo(x, y); c.ellipse(x, y, s, s * 0.32, 0, 0.35, PI * 2 - 0.1); c.closePath(); c.fillStyle = A.darker(p.c[2], 0.08); c.fill(); A.oval(c, x - s * 0.1, y - s * 0.03, s * 0.72, s * 0.2, A.alpha("#ffffff", 0.12)); };
      for (const [x, y, s] of [[140, 90, 110], [500, 60, 160], [860, 95, 120], [320, 135, 80], [690, 130, 84]]) pad(x, H - y * k, s);
      A.lotus(c, W / 2, H - 100 * k, 168 * z, p.c[0]); A.lotus(c, 175, H - 118 * k, 96 * z, p.c[1]); A.lotus(c, 835, H - 122 * k, 102 * z, p.c[1]); A.lotus(c, 325, H - 62 * k, 58 * z, p.c[0]); A.lotus(c, 680, H - 58 * k, 60 * z, A.lighter(p.c[0], 0.2));
    },
  },
  {
    id: "diyas", name: "Festival of lights", font: "script", metal: true, look: L({ headSize: 136, headLine: 1.05 }), frame: "circle", safe: inset(150, 260, 400),
    palettes: [
      P("Midnight", "#1c1440", "#fff1d6", "#ffc861", ["#ffc861", "#c2512d", "#e63f7a", "#7a4fd0"]),
      P("Maroon", "#4a0f22", "#fff0d8", "#ffcb6b", ["#ffcb6b", "#c8562c", "#f0843a", "#a8324f"]),
      P("Teal", "#073b40", "#fdf2dc", "#ffd06b", ["#ffd06b", "#c4552f", "#1f9a92", "#e2557a"]),
    ],
    paint(c, { W, H, p, r, k }) {
      const z = 0.5 + 0.5 * k; fill(c, W, H, A.down(c, 0, H, A.darker(p.bg, 0.35), p.bg, A.mix(p.bg, p.c[1], 0.45)));
      A.lineMandala(c, W / 2, H * 0.42, 470, A.alpha(p.c[0], 0.13), 2);
      for (let i = 0; i < 46; i++) { const x = r() * W; const y = H * (0.45 + r() * 0.5); const s = 8 + r() * 30; A.disc(c, x, y, s, A.alpha(p.c[0], 0.04 + r() * 0.08)); }
      const g = A.gold(c, 0, 0, W, H, p.c[0]);
      for (const [i, x] of [60, 155, 250, 345, 440, 560, 655, 750, 845, 940].entries()) { const len = [235, 165, 115, 80, 55, 55, 80, 115, 165, 235][i] * k; A.stroke(c, A.alpha(p.c[0], 0.6), 2, () => { c.moveTo(x, 0); c.lineTo(x, len); }); if (i % 2 === 0 || i === 9) A.star(c, x, len + 14, 17, g, 8, 0.6); else { A.glow(c, x, len + 10, 44, p.c[0], 0.6); A.disc(c, x, len + 10, 9, "#fff3c9"); } }
      A.oval(c, W / 2, H - 20 * k, 640, 130 * k, A.alpha("#000000", 0.18));
      c.save(); c.translate(W / 2, H - 66 * k); c.scale(1, 0.36); A.mandala(c, 0, 0, 400 * z, [p.c[2], p.c[0], p.c[3], A.darker(p.c[2], 0.3)]); c.restore();
      A.diya(c, W / 2, H - 122 * k, 116 * z, p.c[1], p.c[0]); for (const d of [-1, 1]) { A.diya(c, W / 2 + d * 232, H - 88 * k, 72 * z, p.c[1], p.c[0]); A.diya(c, W / 2 + d * 390, H - 122 * k, 54 * z, p.c[1], p.c[0]); }
    },
  },
  {
    id: "rangoli", name: "Rangoli", font: "round", look: L({ headSize: 100 }), frame: "circle", safe: inset(150, 320, 270),
    palettes: [
      P("Vivid", "#fff8ea", "#4a1f4f", "#d6336c", ["#e6336f", "#ffbf2e", "#12a39a", "#6d3fa8", "#ff7a2f"]),
      P("Purple night", "#331145", "#fff3dd", "#ffc93c", ["#ff4d8a", "#ffc93c", "#27c0b3", "#8d5bd0", "#ff8a3c"]),
      P("Marigold", "#ffb62e", "#5b1033", "#a3123f", ["#d11a55", "#fff3d6", "#0f8a83", "#7a1f6b", "#e8541f"]),
    ],
    paint(c, { W, H, p, r, k }) {
      const z = 0.62 + 0.38 * k; fill(c, W, H, p.bg);
      const col = [p.c[0], p.c[1], p.c[2], p.c[3]]; const alt = [p.c[2], p.c[1], p.c[4], p.c[0]];
      A.mandala(c, W / 2, -30, 320 * z, col); A.mandala(c, W / 2, H + 60 * k, 320 * z, col); for (const x of [0, W]) { A.mandala(c, x, 20, 175 * z, alt); A.mandala(c, x, H - 20, 175 * z, alt); }
      for (let i = 0; i < 16; i++) { const t = (i + 0.5) / 16; const y = 215 * k + (H - 430 * k) * t; for (const x of [36, W - 36]) { A.disc(c, x, y, i % 2 ? 11 : 6, p.c[i % 5]); if (i % 2) A.disc(c, x, y, 4.5, p.bg); } }
      A.confetti(c, W, H, [p.c[1], p.c[0], p.c[2]], 40, r, { x: 70, y: 0, w: W - 140, h: H }, 0.5);
    },
  },
  {
    id: "holi", name: "Colour splash", font: "brush", look: L({ headSize: 126, headLine: 1.15 }), frame: "circle", safe: inset(180, 305, 285),
    palettes: [
      P("Gulal", "#ffffff", "#3a2352", "#d81b72", ["#ec2a83", "#ffc21c", "#1fb8c9", "#7ac943", "#7d3fc0", "#ff7a2a"]),
      P("Dark", "#211a33", "#ffffff", "#ffc21c", ["#ff3d94", "#ffc21c", "#26cbdc", "#8ddc4b", "#a067f0", "#ff8a3c"]),
      P("Sunset", "#fff6ea", "#542138", "#d8432b", ["#f5475b", "#ffb01f", "#ff7f45", "#e84a9b", "#ffcf5c", "#c63a8f"]),
    ],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, p.bg);
      const s: [number, number, number, number][] = [[80, 70, 300, 0], [450, 10, 260, 1], [850, 60, 320, 2], [985, 380, 210, 4], [15, 420, 200, 5], [120, 1330, 320, 4], [480, 1410, 280, 3], [840, 1340, 320, 0], [990, 1010, 200, 1], [10, 1010, 200, 2], [650, 60, 190, 5], [290, 1370, 210, 1]];
      for (const [x, y, R, i] of s) A.powder(c, x, (y / 1400) * H, R * (0.55 + 0.45 * k), p.c[i], r);
    },
  },
  {
    id: "rakhi", name: "Rakhi", font: "script", look: SCRIPT, frame: "circle", safe: inset(150, 485, 180),
    palettes: [
      P("Saffron", "#fff5e4", "#552a1c", "#c43c2c", ["#d8322f", "#f7a51e", "#2f8f83"], undefined, "#b3261f"),
      P("Rose", "#fff0f3", "#53223c", "#c02f66", ["#cf2f6e", "#f3b53a", "#4a6fc4"], undefined, "#b0265f"),
      P("Royal", "#23235a", "#fff2da", "#ffcf6e", ["#d93a5e", "#ffcf6e", "#36a59b"]),
    ],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, A.shine(c, W / 2, 270 * k, H * 0.9, A.lighter(p.bg, 0.2), p.bg)); A.paper(c, W, H, r);
      A.lineMandala(c, W / 2, 265 * k, 420 * k, A.alpha(p.c[1], 0.3), 2); A.rakhi(c, W / 2, 265 * k, 118 * (0.4 + 0.6 * k), [p.c[0], p.c[1]], p.c[2], W);
      for (let i = 0; i < 13; i++) A.marigold(c, i * 84, H - 12, 46, [p.c[1], p.c[0], A.lighter(p.c[1], 0.25)][i % 3], i); A.frame(c, 40, 40, W - 80, H - 80, A.alpha(p.c[1], 0.65), 3, 26);
    },
  },
  {
    id: "crescent", name: "Crescent & lanterns", font: "script", metal: true, look: L({ headSize: 140, headLine: 1.05 }), frame: "circle", safe: inset(165, 450, 300),
    palettes: [
      P("Night blue", "#12284c", "#f7f1df", "#e9c46a", ["#e9c46a", "#ffb04a", "#0b1a35"]),
      P("Emerald", "#0d4238", "#f8f2df", "#e8c56f", ["#e8c56f", "#ffbf5c", "#072a24"]),
      P("Plum", "#3b1d4d", "#fbf0e2", "#edc778", ["#edc778", "#ffae63", "#261033"]),
      P("Sand", "#f8ecd8", "#4f3a22", "#a6762c", ["#b98a3a", "#e79a3c", "#d9bd8f"]),
    ],
    paint(c, { W, H, p, r, k, box }) {
      const z = 0.52 + 0.48 * k; const dark = p.bg < "#7"; fill(c, W, H, A.down(c, 0, H, A.darker(p.bg, dark ? 0.35 : 0), p.bg, A.mix(p.bg, p.c[1], dark ? 0.2 : 0.3)));
      if (dark) A.starField(c, W, H * 0.8, 130, r, "#fff4d2", box); const g = A.gold(c, 0, 0, W, H, p.c[0]);
      A.lineMandala(c, W / 2, 235 * k, 330 * z, A.alpha(p.c[0], 0.16), 2); A.glow(c, W / 2, 235 * k, 300 * z, p.c[0], 0.25); A.crescent(c, W / 2 - 10, 235 * k, 142 * z, A.gold(c, W / 2 - 150, 90 * k, W / 2 + 150, 380 * k, p.c[0])); A.star(c, W / 2 + 62 * z, 215 * k, 36 * z, g);
      A.fanous(c, 120, 0, 84 * z, 130 * k, p.c[0], p.c[1]); A.fanous(c, 880, 0, 84 * z, 130 * k, p.c[0], p.c[1]); A.fanous(c, 262, 0, 58 * z, 50 * k, p.c[0], p.c[1]); A.fanous(c, 738, 0, 58 * z, 50 * k, p.c[0], p.c[1]);
      A.mosque(c, W, H + 4, 0.86 * z, A.alpha(p.c[2], dark ? 0.6 : 0.55)); c.fillStyle = p.c[2]; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H - 42 * k); c.quadraticCurveTo(W / 2, H - 78 * k, W, H - 42 * k); c.lineTo(W, H); c.fill();
    },
  },
  {
    id: "wreath", name: "Pine wreath", font: "script", look: { ...SCRIPT, headSize: 112, kickerSpacing: 3, ends: 0.72 }, frame: "circle", safe: (W, H, k) => { const m = k < 1 ? 235 : 230; const v = k < 1 ? 235 : H * 0.215; return { x: m, y: v, w: W - m * 2, h: H - v * 2 }; },
    palettes: [
      P("Classic", "#fffaf2", "#33403a", "#b3262f", ["#3c7350", "#c62f38", "#c62f38"], undefined, "#a4222b"),
      P("Forest", "#17382c", "#fff7e8", "#f2c46d", ["#4f8f69", "#d9434b", "#e0b25a"]),
      P("Frost", "#eaf2f6", "#25435a", "#3a7ca5", ["#5f8f8c", "#e9eef2", "#3a7ca5"], undefined, "#2f6d94"),
    ],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, p.bg); A.paper(c, W, H, r, p.bg < "#7");
      for (let i = 0; i < 40; i++) { const x = r() * W; const y = r() * H; if (x > 200 && x < 800 && y > H * 0.2 && y < H * 0.8) continue; A.snowflake(c, x, y, 8 + r() * 12, A.alpha(p.bg < "#7" ? "#ffffff" : p.c[0], 0.22), 0.1); }
      const ry = Math.min(H * 0.405, 660); A.wreath(c, W / 2, H / 2, 382, k < 1 ? 390 : ry, p.c[0], p.c[1], r); A.bow(c, W / 2, H / 2 + (k < 1 ? 385 : ry) - 6, 104 * (0.65 + 0.35 * k), p.c[2]);
    },
  },
  {
    id: "xmasnight", name: "Silent night", font: "script", look: SCRIPT, frame: "circle", safe: inset(150, 175, 505, -40, 80),
    palettes: [
      P("Blue night", "#17305a", "#ffffff", "#ffd98a", ["#2d6f5b", "#ffd98a", "#e2504f"]),
      P("Red", "#8f1d27", "#fff6ea", "#ffd58a", ["#2f6a4e", "#ffd58a", "#ffffff"]),
      P("Dusk", "#4b3a6e", "#fff4ef", "#ffcf9a", ["#37665f", "#ffe0a3", "#ef6f6c"]),
    ],
    paint(c, { W, H, p, r, k, box }) {
      const z = 0.45 + 0.55 * k; fill(c, W, H, A.down(c, 0, H, A.darker(p.bg, 0.4), p.bg, A.lighter(p.bg, 0.35)));
      for (let i = 0; i < 210; i++) { const x = r() * W; const y = r() * H; const s = 1.5 + r() * 4.5; const a = 0.25 + r() * 0.5; if (x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h) continue; A.disc(c, x, y, s, `rgba(255,255,255,${a})`); }
      const hill = (y: number, a: number, col: string) => { c.beginPath(); c.moveTo(0, H); c.lineTo(0, H - y * k); c.bezierCurveTo(W * 0.3, H - (y + a) * k, W * 0.6, H - (y - a) * k, W, H - (y + a * 0.4) * k); c.lineTo(W, H); c.closePath(); c.fillStyle = col; c.fill(); };
      hill(215, 55, A.mix("#ffffff", p.bg, 0.3)); for (const [x, y, h] of [[95, 205, 250], [215, 215, 180], [800, 180, 270], [915, 190, 200], [690, 185, 150], [320, 220, 130]]) A.pine(c, x, H - y * k, h * z, A.mix(p.c[0], p.bg, 0.25), 0.85);
      hill(130, -45, "#f4f8fd"); const tx = W / 2; const th = 390 * z; const tb = H - 78 * k; A.glow(c, tx, tb - th * 0.5, 330 * z, p.c[1], 0.3); A.pine(c, tx, tb, th, p.c[0], 0.75);
      for (const [dx, dy, i] of [[-0.18, 0.16, 1], [0.1, 0.2, 2], [0.24, 0.12, 1], [-0.05, 0.36, 2], [0.13, 0.42, 1], [-0.14, 0.44, 1], [0.03, 0.62, 2], [-0.02, 0.17, 1], [0.05, 0.76, 1]]) { A.glow(c, tx + dx * th, tb - dy * th, 24, p.c[i], 0.6); A.disc(c, tx + dx * th, tb - dy * th, 7.5 * z, p.c[i]); }
      A.glow(c, tx, tb - th * 1.0, 60, "#fff0b8", 0.8); A.star(c, tx, tb - th * 1.0, 27 * z, p.c[1]); A.gift(c, tx - 130 * z, tb + 16, 48 * z, p.c[2] === "#ffffff" ? "#d8433f" : p.c[2], p.c[1]); A.gift(c, tx + 128 * z, tb + 20, 55 * z, p.c[1], "#c9403f");
    },
  },
  {
    id: "winter", name: "Snowfall", font: "classic", look: L({ headSize: 98 }), frame: "circle", safe: inset(160, 270, 220),
    palettes: [
      P("Ice", "#e8f2f8", "#1f3f59", "#3c7ea6", ["#ffffff", "#8fbdd8", "#3c7ea6"]),
      P("Navy", "#142a4a", "#ffffff", "#a8d1ee", ["#ffffff", "#7fb2da", "#c7ddee"]),
      P("Silver", "#f4f4f6", "#3a3f4a", "#8a6f3c", ["#c9ced8", "#a9b1c0", "#c8a560"]),
    ],
    paint(c, { W, H, p, r, k, box }) {
      fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[1], 0.3)));
      for (const [x, y, s, i] of [[110, 110, 120, 0], [880, 95, 145, 1], [500, 60, 80, 0], [300, 170, 46, 1], [700, 185, 52, 0], [60, 1240, 150, 1], [925, 1290, 130, 0], [480, 1330, 90, 1], [270, 1250, 56, 0], [720, 1240, 60, 1], [55, 420, 44, 0], [950, 460, 50, 1], [50, 900, 48, 1], [950, 880, 42, 0]]) A.snowflake(c, x, (y / 1400) * H, s * (0.6 + 0.4 * k), A.alpha(p.c[i], 0.9), 0.06);
      for (let i = 0; i < 150; i++) { const x = r() * W; const y = r() * H; if (x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h) continue; A.disc(c, x, y, 2 + r() * 5, A.alpha(p.c[0], 0.75)); }
      A.frame(c, 95, 95 * k + 10, W - 190, H - 190 * k - 20, A.alpha(p.c[2], 0.5), 2.5, 22);
    },
  },
  {
    id: "fireworks", name: "Fireworks", font: "brush", look: L({ headSize: 116, headLine: 1.18 }), frame: "circle", safe: inset(150, 490, 195),
    palettes: [
      P("Midnight", "#0f1636", "#ffffff", "#ffd061", ["#ffd061", "#ff6b81", "#62c9f2", "#b18cf5", "#7fe0a8"]),
      P("Gold", "#17120d", "#fff4dd", "#f3c766", ["#f3c766", "#ffe7ae", "#e79a3f", "#fff6de", "#f0b04c"]),
      P("Violet", "#2a1048", "#fff5fd", "#ffb8e0", ["#ff8fcb", "#ffd86b", "#8fd3ff", "#d3a4ff", "#ffa07a"]),
    ],
    paint(c, { W, H, p, r, k, box }) {
      const z = 0.55 + 0.45 * k; fill(c, W, H, A.down(c, 0, H, A.darker(p.bg, 0.3), p.bg, A.mix(p.bg, p.c[3], 0.28))); A.starField(c, W, H * 0.9, 110, r, "#ffffff", box);
      for (const [x, y, s, i] of [[245, 225, 215, 0], [735, 190, 235, 1], [495, 385, 120, 2], [70, 465, 110, 3], [935, 450, 125, 4], [500, 85, 95, 4]]) A.firework(c, x, y * k, s * z, p.c[i], s > 150 ? 26 : 18, x);
      const q = A.rng(7); let x = -10; c.fillStyle = A.darker(p.bg, 0.45); while (x < W) { const w = 44 + q() * 62; const h = (62 + q() * 105) * k; c.fillStyle = A.darker(p.bg, 0.5); c.fillRect(x, H - h, w + 1, h); for (let yy = H - h + 14; yy < H - 8; yy += 20) for (let xx = x + 9; xx < x + w - 10; xx += 17) if (q() > 0.52) { c.fillStyle = A.alpha(p.c[0], 0.35 + q() * 0.5); c.fillRect(xx, yy, 7, 9); } x += w; }
    },
  },
  {
    id: "cheers", name: "Cheers", font: "script", metal: true, look: SCRIPT, frame: "circle", safe: inset(160, 450, 165),
    palettes: [
      P("Champagne", "#fbf5ea", "#4a3b27", "#a9803a", ["#c59a45", "#f2d489", "#e6c78c"]),
      P("Evening", "#1d2438", "#fbf1dd", "#e6c06c", ["#e6c06c", "#f4d98f", "#8d7a4c"]),
      P("Rosé", "#fff0ef", "#5b2f3b", "#b7626d", ["#c98a72", "#f6b7b1", "#e9c1b0"]),
    ],
    paint(c, { W, H, p, r, k }) {
      const z = 0.5 + 0.5 * k; fill(c, W, H, A.shine(c, W / 2, 240 * k, H, A.lighter(p.bg, 0.14), p.bg)); A.paper(c, W, H, r, p.bg < "#7");
      for (let i = 0; i < 64; i++) { const x = r() * W; const y = r() * H; const inside = y > 430 * k && y < H - 150 * k && x > 130 && x < W - 130; if (inside) continue; const s = 5 + r() * 24; A.disc(c, x, y, s, A.alpha(p.c[2], 0.14 + r() * 0.16)); A.stroke(c, A.alpha(p.c[0], 0.28), 1.5, () => c.arc(x, y, s, 0, PI * 2)); }
      A.flute(c, W / 2 - 98 * z, 262 * k, 128 * z, 0.3, p.c[0], p.c[1]); A.flute(c, W / 2 + 98 * z, 262 * k, 128 * z, -0.3, p.c[0], p.c[1]);
      for (const [dx, dy, s] of [[0, -178, 30], [-50, -205, 17], [54, -212, 19], [-92, -166, 12], [96, -170, 12], [16, -232, 12]]) A.sparkle(c, W / 2 + dx * z, 262 * k + dy * z + 10, s, p.c[0]);
      A.frame(c, 48, 48, W - 96, H - 96, A.gold(c, 0, 0, W, H, p.c[0]), 3.5, 20);
    },
  },
  {
    id: "hearts", name: "Hearts", font: "script", look: { ...SCRIPT, ends: 0.85 }, frame: "circle", safe: inset(180, 270, 245),
    palettes: [
      P("Red", "#fff5f4", "#5a2230", "#c92c48", ["#d9314f", "#f07f92", "#ffc4cc", "#a81d39"], undefined, "#bd2340"),
      P("Blush", "#fdeff2", "#5f3547", "#c9587e", ["#e88aa6", "#f7bccb", "#ffffff", "#c9587e"], undefined, "#b84a71"),
      P("Wine", "#5a1026", "#fff0ec", "#ffb9b4", ["#e2556f", "#ff9ba6", "#8a2440", "#ffcfc9"]),
    ],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, A.shine(c, W / 2, H / 2, H * 0.8, A.lighter(p.bg, 0.12), p.bg));
      const n = 118; for (let i = 0; i < n; i++) { const a = r() * PI * 2; const e = 0.86 + Math.pow(r(), 1.5) * 0.65; const x = W / 2 + Math.cos(a) * W * 0.47 * e; const y = H / 2 + Math.sin(a) * H * 0.445 * e; const s = 26 + r() * 62; if (Math.abs(x - W / 2) < 330 && Math.abs(y - H / 2) < H / 2 - 225 * k) continue; A.heart(c, x, y, s, A.alpha(p.c[Math.floor(r() * 4)], 0.55 + r() * 0.45), (r() - 0.5) * 0.9); }
    },
  },
  {
    id: "autumn", name: "Autumn leaves", font: "classic", look: L({ headSize: 96 }), frame: "arch", safe: inset(170, 285, 265),
    palettes: [
      P("Harvest", "#fdf4e3", "#4c2c1a", "#b9501f", ["#c8501e", "#e58a2c", "#f0b740", "#8e2f1f", "#77843e"]),
      P("Dark", "#33201a", "#fdeed6", "#f0a94a", ["#d8602a", "#f0953a", "#f7c65a", "#a43a26", "#94994e"]),
      P("Muted", "#f6f1ea", "#443a33", "#9b5f3f", ["#b9774f", "#d4a274", "#dfc08f", "#8a5644", "#8b8f6a"]),
    ],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, p.bg); A.paper(c, W, H, r, p.bg < "#7"); const z = 0.65 + 0.35 * k;
      for (const top of [true, false]) for (let i = 0; i < 44; i++) { const x = r() * W; const edge = Math.abs(x - W / 2) / (W / 2); const d = r() * (90 + edge * 160) * k; const s = (34 + r() * 46) * z; const y = top ? d : H - d; const col = p.c[Math.floor(r() * 5)]; if (r() < 0.62) A.mapleLeaf(c, x, y, s, r() * 6.3, col); else A.leaf(c, x, y, s * 2, r() * 6.3, col, 0.3); }
      if (k > 0.9) for (const [x, y] of [[62, 0.33], [935, 0.4], [70, 0.66], [930, 0.62], [48, 0.5], [952, 0.52]]) A.mapleLeaf(c, x, H * y, 34, x + y * 9, p.c[Math.round(y * 10) % 5]);
      const b = H - 34 * k; A.pumpkin(c, 500, b - 60 * z, 88 * z, p.c[1], false); A.pumpkin(c, 372, b - 34 * z, 56 * z, p.c[2], false); A.pumpkin(c, 634, b - 36 * z, 60 * z, p.c[0], false);
    },
  },
  {
    id: "halloween", name: "Spooky night", font: "brush", look: L({ headSize: 116, headLine: 1.2 }), frame: "circle", safe: inset(150, 345, 370, 30, -60),
    palettes: [
      P("Orange moon", "#3a1a52", "#fff3df", "#ffa02e", ["#ff8a1f", "#ffd27a", "#1b0c29", "#8dd35f"]),
      P("Green", "#12302c", "#f3ffe9", "#a4e35a", ["#f28a2b", "#d8f08a", "#081a18", "#a4e35a"]),
      P("Candy corn", "#ffb03a", "#3a1a10", "#8a2a12", ["#f0671c", "#fff0c8", "#3a1a10", "#6b3fa0"]),
    ],
    paint(c, { W, H, p, r, k, box }) {
      const z = 0.5 + 0.5 * k; fill(c, W, H, A.down(c, 0, H, A.darker(p.bg, 0.35), p.bg, A.mix(p.bg, p.c[0], 0.5))); A.starField(c, W, H * 0.5, 70, r, "#ffffff", box);
      const my = 185 * k; A.glow(c, W / 2, my, 290 * z, p.c[1], 0.5); A.disc(c, W / 2, my, 132 * z, p.c[1]); for (const [x, y, s] of [[-40, -30, 22], [48, 26, 30], [-22, 58, 15], [36, -58, 14]]) A.disc(c, W / 2 + x * z, my + y * z, s * z, A.darker(p.c[1], 0.1));
      for (const [x, y, s, t] of [[440, 160, 58, -0.15], [590, 235, 42, 0.2], [170, 150, 66, 0.1], [835, 130, 72, -0.12], [285, 295, 36, 0.2], [740, 300, 40, -0.2], [70, 340, 30, 0], [935, 330, 32, 0.1]]) A.bat(c, x, y * k, s * z, p.c[2], t);
      c.fillStyle = p.c[2]; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H - 135 * k); c.quadraticCurveTo(W * 0.28, H - 205 * k, W * 0.55, H - 120 * k); c.quadraticCurveTo(W * 0.8, H - 70 * k, W, H - 150 * k); c.lineTo(W, H); c.fill();
      for (const [x, h, w] of [[70, 92, 56], [175, 118, 64], [890, 105, 62], [800, 72, 48]]) { A.roundRect(c, x - w * z / 2, H - (125 + h) * k, w * z, 160 * k, w / 2); c.fillStyle = A.mix(p.c[2], "#8a86a0", 0.42); c.fill(); }
      A.pumpkin(c, 470, H - 112 * k, 108 * z, p.c[0]); A.pumpkin(c, 648, H - 76 * k, 72 * z, A.darker(p.c[0], 0.1)); A.pumpkin(c, 318, H - 72 * k, 62 * z, A.lighter(p.c[0], 0.12)); A.glow(c, 470, H - 92 * k, 120 * z, "#ffcf5c", 0.35);
    },
  },
  {
    id: "eggs", name: "Easter eggs", font: "brush", look: L({ headSize: 118, headLine: 1.2 }), frame: "circle", safe: inset(150, 190, 385),
    palettes: [
      P("Spring", "#fffbea", "#4f4a5e", "#d9678c", ["#f6a5b8", "#ffd96b", "#9ed8c6", "#a9c3f2", "#cdb2ec", "#79b56a"]),
      P("Sky", "#eaf6fd", "#30506b", "#e0733f", ["#ffb184", "#ffe07a", "#8fd0ee", "#f4a4c0", "#b7dfa1", "#5fae74"]),
    ],
    paint(c, { W, H, p, r, k }) {
      const z = 0.5 + 0.5 * k; fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[2], 0.35))); A.sun(c, 835, 125 * k, 58 * z, p.c[1]); A.cloud(c, 190, 120 * k, 95 * z, "#ffffff"); A.cloud(c, 545, 78 * k, 62 * z, "#ffffff");
      c.fillStyle = A.lighter(p.c[5], 0.25); c.beginPath(); c.moveTo(0, H); c.lineTo(0, H - 175 * k); c.quadraticCurveTo(W / 2, H - 260 * k, W, H - 165 * k); c.lineTo(W, H); c.fill();
      for (const [x, y, s, t, i] of [[140, 165, 78, -0.25, 0], [285, 135, 92, 0.12, 3], [455, 170, 104, -0.08, 1], [630, 140, 90, 0.16, 4], [780, 165, 84, -0.14, 2], [905, 135, 68, 0.28, 0]]) A.egg(c, x, H - y * k, s * z, t, p.c[i], "#ffffff", A.darker(p.c[(i + 2) % 5], 0.1));
      for (let i = 0; i < 120; i++) A.leaf(c, r() * W, H + 8, (55 + r() * 85) * z, -PI / 2 + (r() - 0.5) * 0.8, r() > 0.5 ? p.c[5] : A.darker(p.c[5], 0.13), 0.1);
      for (const [x, y, i] of [[60, 85, 4], [215, 58, 1], [375, 72, 0], [545, 52, 3], [710, 70, 1], [850, 55, 4], [955, 88, 0]]) A.daisy(c, x, H - y * k, 25 * z, A.lighter(p.c[i], 0.5), "#f5b52e", 10);
    },
  },
  {
    id: "home", name: "New home", font: "round", look: L({ headSize: 100 }), frame: "circle", safe: inset(145, 160, 440),
    palettes: [
      P("Daylight", "#e9f5fb", "#2c4560", "#d2573d", ["#fcefdc", "#d9634b", "#2f7f79", "#ffd98a", "#7fbf7b", "#4f9a63"]),
      P("Sunset", "#ffeadb", "#5a2f3c", "#c94f4a", ["#fff6e8", "#a83f4e", "#d9843b", "#ffdf8f", "#8ba56b", "#64854f"]),
      P("Night", "#1d2b4a", "#fdf4e0", "#ffcf70", ["#e9dfd2", "#b4503f", "#38716f", "#ffd76a", "#3f7358", "#2c5a47"]),
    ],
    paint(c, { W, H, p, r, k, box }) {
      const z = 0.48 + 0.52 * k; const night = p.bg < "#7"; fill(c, W, H, A.down(c, 0, H, night ? A.darker(p.bg, 0.3) : p.bg, A.mix(p.bg, p.c[3], 0.3)));
      if (night) { A.starField(c, W, H * 0.6, 90, r, "#ffffff", box); A.crescent(c, 860, 105 * k, 44 * z, "#ffe6a3"); } else { A.sun(c, 860, 110 * k, 46 * z, "#ffcb47"); A.cloud(c, 165, 95 * k, 82 * z, "#ffffff"); A.cloud(c, 520, 62 * k, 55 * z, "#ffffff"); }
      const g = H - 82 * k; const block = (x: number, w: number, h: number) => { c.fillStyle = A.mix(p.bg, p.ink, night ? 0.1 : 0.12); c.fillRect(x, g - h * k, w, h * k); A.poly(c, [[x - 10, g - h * k], [x + w / 2, g - (h + 62) * k], [x + w + 10, g - h * k]], A.mix(p.bg, p.ink, night ? 0.16 : 0.2)); };
      block(60, 130, 150); block(205, 105, 112); block(700, 115, 126); block(830, 130, 168);
      c.fillStyle = p.c[4]; c.beginPath(); c.moveTo(0, H); c.lineTo(0, g + 8); c.quadraticCurveTo(W / 2, g - 28 * k, W, g + 8); c.lineTo(W, H); c.fill();
      A.poly(c, [[W / 2 - 34 * z, g - 6], [W / 2 + 34 * z, g - 6], [W / 2 + 74 * z, H], [W / 2 - 74 * z, H]], A.lighter(p.c[0], 0.1));
      A.house(c, W / 2, g - 6, 192 * z, p.c[0], p.c[1], p.c[2], night ? p.c[3] : "#a5d8ea");
      for (const [x, s] of [[285, 74], [720, 82], [110, 60], [905, 64]]) { c.fillStyle = "#8a5f42"; c.fillRect(x - 6, g - s * z * 0.95, 12, s * z); A.disc(c, x, g - s * z * 1.5, s * z * 0.72, p.c[5]); A.disc(c, x - s * z * 0.18, g - s * z * 1.62, s * z * 0.46, A.lighter(p.c[5], 0.12)); }
      for (const [x, y] of [[80, 34], [190, 24], [330, 38], [668, 34], [820, 24], [930, 38]]) A.daisy(c, x, H - y * k, 18 * z, "#ffffff", "#f6b52f", 9);
      if (!night) for (const [x, i] of [[610, 1], [648, 3], [574, 2]]) A.balloon(c, x + 6, g - (x === 610 ? 330 : 285) * z, 24 * z, p.c[i], { string: 4.3 });
    },
  },
  {
    id: "moon", name: "Sweet dreams", font: "brush", look: L({ headSize: 104, headLine: 1.22 }), frame: "circle", safe: inset(145, 440, 185),
    palettes: [
      P("Blue", "#dcebf7", "#33506e", "#4c86b8", ["#ffe19a", "#ffffff", "#9cc3e2", "#f7b7c0"]),
      P("Pink", "#fde8ec", "#6a4157", "#d06b8f", ["#ffe3a6", "#ffffff", "#f3afc3", "#b8d3ef"]),
      P("Night", "#2b3563", "#fdf6e6", "#ffdf94", ["#ffe19a", "#5b689f", "#8f9ad0", "#f0a9bd"]),
      P("Cream", "#fbf3e4", "#5e5142", "#ad8246", ["#f3cf86", "#ffffff", "#b9cdb3", "#e6b8a2"]),
    ],
    paint(c, { W, H, p, r, k }) {
      const z = 0.5 + 0.5 * k; fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[2], 0.28))); A.glow(c, W / 2, 225 * k, 330 * z, p.c[0], 0.45); A.crescent(c, W / 2 - 34 * z, 225 * k, 138 * z, p.c[0], -0.25);
      A.teddy(c, W / 2 + 46 * z, 236 * k, 58 * z, "#c99a72", "#f5e2cb");
      for (const [x, len, s] of [[105, 210, 21], [205, 120, 15], [300, 235, 17], [700, 235, 17], [795, 120, 15], [895, 210, 21]]) { A.stroke(c, A.alpha(p.ink, 0.25), 2, () => { c.moveTo(x, 0); c.lineTo(x, len * k); }); if (s === 15) A.heart(c, x, len * k + 12, 34, p.c[3]); else A.star(c, x, len * k + s, s * 1.25, p.c[0]); }
      A.cloud(c, W / 2 - 165 * z, 362 * k, 112 * z, p.c[1]); A.cloud(c, W / 2 + 165 * z, 366 * k, 104 * z, p.c[1]); A.cloud(c, W / 2, 384 * k, 120 * z, p.c[1]);
      for (const [x, y, s] of [[60, 50, 165], [290, 22, 175], [540, 42, 165], [780, 18, 185], [980, 55, 150]]) A.cloud(c, x, H - y * k, s * z, p.c[1]); void r;
    },
  },
  {
    id: "grad", name: "Caps off", font: "classic", look: L({ headSize: 94 }), frame: "circle", safe: inset(155, 425, 185),
    palettes: [
      P("Navy & gold", "#fbfaf5", "#1f2c4d", "#b48425", ["#22335f", "#e0ab33", "#8fa3cc"]),
      P("Black & gold", "#17181d", "#fbf3df", "#e8bd55", ["#5d6175", "#e8bd55", "#8b7a4a"]),
      P("Maroon", "#fdf7f0", "#4b1a26", "#a53546", ["#7d2434", "#e2ae48", "#d79aa3"]),
      P("Green", "#f6faf4", "#1f3f30", "#2f7a55", ["#256046", "#e3b144", "#9cc5ae"]),
    ],
    paint(c, { W, H, p, r, k, box }) {
      const z = 0.5 + 0.5 * k; fill(c, W, H, p.bg); A.confetti(c, W, H, [p.c[1], p.c[0], p.c[2], A.lighter(p.c[1], 0.4)], 200, r, { x: box.x - 50, y: box.y - 30, w: box.w + 100, h: box.h + 60 }, 0.85);
      A.gradCap(c, W / 2, 225 * k, 196 * z, p.c[0], p.c[1], -0.1); A.gradCap(c, 150, 150 * k, 72 * z, p.c[0], p.c[1], -0.5); A.gradCap(c, 860, 165 * k, 78 * z, p.c[0], p.c[1], 0.4);
      A.frame(c, 46, 46, W - 92, H - 92, A.alpha(p.c[1], 0.9), 3.5, 10);
    },
  },
  {
    id: "picnic", name: "Picnic cloth", font: "brush", look: L({ headSize: 104, headLine: 1.2 }), frame: "polaroid", safe: inset(165, 230, 310),
    palettes: [
      P("Red check", "#fffaf0", "#40302a", "#c5352f", ["#d8413a", "#b7793f", "#ffffff", "#5f9450"]),
      P("Blue check", "#fffcf3", "#2d3c54", "#2f6db0", ["#3c7fc4", "#b7793f", "#ffffff", "#6b9f58"]),
      P("Green check", "#fffbee", "#34402c", "#4e8a3c", ["#62a04c", "#a86f3c", "#fff4d6", "#d9583d"]),
    ],
    paint(c, { W, H, p, r, k }) {
      const z = 0.55 + 0.45 * k; fill(c, W, H, "#ffffff"); const s = 50; for (let i = 0; i * s < W; i += 2) { c.fillStyle = A.alpha(p.c[0], 0.5); c.fillRect(i * s, 0, s, H); } for (let j = 0; j * s < H; j += 2) { c.fillStyle = A.alpha(p.c[0], 0.5); c.fillRect(0, j * s, W, s); }
      c.save(); c.shadowColor = "rgba(60,30,10,0.28)"; c.shadowBlur = 26; c.shadowOffsetY = 8; A.roundRect(c, 88, 88 * k + 8, W - 176, H - 176 * k - 16, 34); c.fillStyle = p.bg; c.fill(); c.restore();
      A.roundRect(c, 106, 106 * k + 8, W - 212, H - 212 * k - 16, 24); c.setLineDash([14, 12]); c.strokeStyle = p.c[0]; c.lineWidth = 3; c.stroke(); c.setLineDash([]);
      A.bunting(c, 122, 128 * k, W - 122, 128 * k, 46 * k, [p.c[0], "#ffcf55", p.c[3], "#6fb1dd"], 13);
      const b = H - 118 * k; A.basket(c, W / 2, b, 132 * z, p.c[1], p.c[0]);
      const melon = (x: number, y: number, q: number, t: number) => A.at(c, x, y, t, q, () => { for (const [R, col] of [[1, "#4f9a4d"], [0.88, "#e9f5d6"], [0.8, "#f0545a"]] as [number, string][]) { c.beginPath(); c.moveTo(-R, 0); c.arc(0, 0, R, 0, PI); c.closePath(); c.fillStyle = col; c.fill(); } for (const [a, d] of [[-0.4, 0.2], [0, 0.45], [0.4, 0.2], [-0.15, 0.15], [0.2, 0.32]]) A.oval(c, a, d, 0.035, 0.065, "#3a2320"); });
      melon(265, b - 62 * z, 66 * z, -0.2); melon(738, b - 60 * z, 62 * z, 0.25); void r;
    },
  },
  {
    id: "kites", name: "Kites", font: "round", look: L({ headSize: 100 }), frame: "circle", safe: inset(150, 460, 210),
    palettes: [
      P("Clear sky", "#cfeafb", "#1f3f63", "#d9482f", ["#ef5148", "#ffc531", "#3f8fd2", "#6fbf62", "#a763c9"]),
      P("Sunset", "#ffd9ae", "#54263a", "#b8322f", ["#e0403c", "#fff0b8", "#6a4bb0", "#ef7f2e", "#1f8f8c"]),
    ],
    paint(c, { W, H, p, k }) {
      const z = 0.5 + 0.5 * k; fill(c, W, H, A.down(c, 0, H, p.bg, A.lighter(p.bg, 0.55))); A.sun(c, 500, 95 * k, 44 * z, "#ffd34d"); for (const [x, y, s] of [[330, 330, 85], [660, 70, 70], [900, 420, 80], [70, 440, 70]]) A.cloud(c, x, y * k, s * z, "rgba(255,255,255,0.85)");
      A.kite(c, 185, 175 * k, 108 * z, -0.35, p.c[0], p.c[1], p.c[2]); A.kite(c, 790, 205 * k, 118 * z, 0.4, p.c[2], p.c[3], p.c[0]); A.kite(c, 478, 265 * k, 62 * z, 0.12, p.c[1], p.c[4], p.c[3]); A.kite(c, 940, 95 * k, 44 * z, 0.6, p.c[4], p.c[1], p.c[0]); A.kite(c, 62, 400 * k, 38 * z, -0.5, p.c[3], p.c[2], p.c[1]);
      const q = A.rng(3); let x = -10; while (x < W) { const w = 70 + q() * 80; const h = (52 + q() * 92) * k; c.fillStyle = A.mix(p.bg, p.ink, 0.28 + q() * 0.16); c.fillRect(x, H - h, w + 1, h); c.fillRect(x - 5, H - h - 7, w + 10, 9); if (q() > 0.55) { c.fillRect(x + w * 0.3, H - h - 32 * k, 26, 30 * k); } x += w; }
    },
  },
  {
    id: "tricolour", name: "Tricolour", font: "classic", look: L({ headSize: 92 }), frame: "circle", safe: inset(150, 335, 320),
    palettes: [
      P("India", "#ffffff", "#1c2b52", "#c4591a", ["#ff9933", "#138808", "#1a3a8f"]),
      P("Red, white, blue", "#ffffff", "#1c2b52", "#b22234", ["#c8313f", "#2a4b9b", "#2a4b9b"]),
    ],
    paint(c, { W, H, p, k }) {
      fill(c, W, H, A.shine(c, W / 2, H / 2, H * 0.7, "#ffffff", "#f6f3ec")); const wave = (y: number, d: number, col: string, h: number) => { c.beginPath(); const e = d > 0 ? 0 : H; c.moveTo(0, e); c.lineTo(0, y); c.bezierCurveTo(W * 0.3, y + h, W * 0.65, y - h, W, y + h * 0.4); c.lineTo(W, e); c.closePath(); c.fillStyle = col; c.fill(); };
      wave(255 * k, 1, A.lighter(p.c[0], 0.6), 70 * k); wave(215 * k, 1, A.lighter(p.c[0], 0.28), 62 * k); wave(172 * k, 1, p.c[0], 55 * k); wave(H - 255 * k, -1, A.lighter(p.c[1], 0.6), 70 * k); wave(H - 215 * k, -1, A.lighter(p.c[1], 0.28), 62 * k); wave(H - 172 * k, -1, p.c[1], 55 * k);
      if (p.name === "India") { const R = Math.min(330, H * 0.27); A.at(c, W / 2, H / 2, 0, R, () => { const col = A.alpha(p.c[2], 0.085); A.stroke(c, col, 0.05, () => c.arc(0, 0, 0.96, 0, PI * 2)); for (let i = 0; i < 24; i++) A.at(c, 0, 0, (i / 24) * PI * 2, 1, () => A.poly(c, [[0.1, 0], [0.5, -0.028], [0.93, 0], [0.5, 0.028]], col)); A.disc(c, 0, 0, 0.13, col); }); }
      else for (const [x, y, s] of [[120, 90, 34], [260, 60, 22], [500, 70, 30], [740, 62, 22], [880, 95, 34], [130, H / k - 80, 32], [380, H / k - 62, 24], [620, H / k - 66, 24], [870, H / k - 84, 32]]) A.star(c, x, y * k, s, "#ffffff");
    },
  },
  {
    id: "lanterns", name: "Red lanterns", font: "classic", metal: true, look: L({ headSize: 94 }), frame: "circle", safe: inset(175, 455, 215),
    palettes: [P("Red", "#a3141f", "#fff2d6", "#ffd37a", ["#e8392f", "#f2c25b", "#f7a6b0"]), P("Cream", "#fff6e6", "#5a1c1c", "#b71f26", ["#d9302c", "#c9963a", "#ee8f9e"])],
    paint(c, { W, H, p, r, k }) {
      const z = 0.55 + 0.45 * k; fill(c, W, H, A.shine(c, W / 2, H * 0.45, H * 0.8, A.lighter(p.bg, 0.08), A.darker(p.bg, 0.12)));
      for (let y = 0; y < H + 60; y += 52) for (let x = (Math.round(y / 52) % 2) * 52; x < W + 60; x += 104) for (const q of [48, 34, 20]) A.stroke(c, A.alpha(p.c[1], 0.13), 2, () => c.arc(x, y + 26, q, PI, 0));
      A.paperLantern(c, 150, 0, 98 * z, 105 * k, p.c[0], p.c[1]); A.paperLantern(c, 850, 0, 98 * z, 105 * k, p.c[0], p.c[1]); A.paperLantern(c, 335, 0, 70 * z, 34 * k, p.c[0], p.c[1]); A.paperLantern(c, 665, 0, 70 * z, 34 * k, p.c[0], p.c[1]); A.paperLantern(c, 500, 0, 88 * z, 128 * k, p.c[0], p.c[1]);
      for (const f of [1, -1]) { c.save(); c.translate(f > 0 ? 0 : W, H); c.scale(f * z, z); for (const [a, l] of [[-0.35, 400], [-0.95, 300]]) A.stroke(c, "#6b3a2a", 8, () => { c.moveTo(-10, -20); c.quadraticCurveTo(Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.35, Math.cos(a) * l, Math.sin(a) * l); }); for (const [x, y, s] of [[90, -52, 34], [165, -72, 28], [245, -100, 32], [330, -128, 26], [100, -140, 28], [150, -205, 30], [60, -85, 24], [290, -78, 20], [195, -140, 20]]) A.blossom(c, x, y, s, p.c[2], "#ffe08a", x); c.restore(); }
      A.frame(c, 34, 34, W - 68, H - 68, A.gold(c, 0, 0, W, H, p.c[1]), 5, 8); void r;
    },
  },
  {
    id: "menorah", name: "Eight lights", font: "classic", look: L({ headSize: 98 }), frame: "circle", safe: inset(155, 440, 170),
    palettes: [P("Blue", "#16305f", "#fbf5e6", "#f0cb7a", ["#e9c46a", "#e8f0fb", "#5f8fd0"]), P("White", "#f8fafd", "#1f3966", "#2f63ad", ["#c99b3c", "#4f83c9", "#a9c4e8"])],
    paint(c, { W, H, p, r, k, box }) {
      const z = 0.45 + 0.55 * k; const dark = p.bg < "#7"; fill(c, W, H, A.shine(c, W / 2, 210 * k, H * 0.9, A.lighter(p.bg, 0.16), dark ? A.darker(p.bg, 0.25) : p.bg)); if (dark) A.starField(c, W, H, 110, r, "#ffffff", box);
      A.menorah(c, W / 2, 405 * k, 200 * z, p.c[0], p.c[1]);
      const six = (x: number, y: number, s: number) => { for (const t of [0, PI]) A.stroke(c, A.alpha(p.c[0], 0.75), s * 0.12, () => { for (let i = 0; i <= 3; i++) { const a = t - PI / 2 + (i * PI * 2) / 3; c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); } }); };
      for (const [x, y, s] of [[95, 130, 32], [905, 130, 32], [85, H / k - 110, 38], [915, H / k - 110, 38], [500, H / k - 88, 30], [285, H / k - 78, 20], [715, H / k - 78, 20]]) six(x, y * k, s); A.frame(c, 40, 40, W - 80, H - 80, A.gold(c, 0, 0, W, H, p.c[0]), 3.5, 16);
    },
  },
  {
    id: "sunshine", name: "Sunshine", font: "brush", look: L({ headSize: 112, headLine: 1.2 }), frame: "circle", safe: inset(140, 420, 235),
    palettes: [
      P("Yellow", "#fff4cf", "#54402a", "#d8692a", ["#ffbe2e", "#ffffff", "#f58a4b", "#7fb77a", "#5f9a63"]),
      P("Sky", "#dff2fb", "#2f4d66", "#e2743a", ["#ffc93c", "#ffffff", "#ff9a5c", "#7fbf86", "#569c69"]),
      P("Coral", "#ffe3d8", "#5c2f38", "#cf4a4f", ["#ffb23e", "#fff7ea", "#ef6f6c", "#8fb87f", "#6a9a66"]),
    ],
    paint(c, { W, H, p, r, k }) {
      const z = 0.5 + 0.5 * k; fill(c, W, H, p.bg); c.save(); c.translate(W / 2, 215 * k); for (let i = 0; i < 24; i++) if (i % 2) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, H * 1.2, (i / 24) * PI * 2, ((i + 1) / 24) * PI * 2); c.closePath(); c.fillStyle = A.alpha(p.c[1], 0.32); c.fill(); } c.restore();
      A.sun(c, W / 2, 215 * k, 108 * z, p.c[0], true); A.cloud(c, 160, 250 * k, 92 * z, p.c[1]); A.cloud(c, 850, 185 * k, 100 * z, p.c[1]);
      for (let i = 0; i < 36; i++) A.leaf(c, r() * W, H + 10, (70 + r() * 90) * z, -PI / 2 + (r() - 0.5) * 0.7, r() > 0.5 ? p.c[3] : p.c[4], 0.11);
      const n = 9; for (let i = 0; i < n; i++) { const x = 45 + i * 114; const y = H - [118, 80, 138, 92, 126, 84, 140, 88, 120][i] * k; A.stroke(c, p.c[4], 6, () => { c.moveTo(x + 6, H + 5); c.quadraticCurveTo(x - 10, (H + y) / 2, x, y); }); A.leaf(c, x, (H + y) / 2 + 8, 44 * z, -0.5, p.c[4]); if (i % 2) A.daisy(c, x, y, 40 * z, p.c[1], "#f5b32b", 13); else A.daisy(c, x, y, 54 * z, i % 4 ? p.c[2] : p.c[0], "#7a4a24", 16); }
    },
  },
  {
    id: "classic", name: "Simple & elegant", font: "classic", look: L({ headSize: 96, headLine: 1.16, kickerSpacing: 7 }), frame: "rounded", safe: inset(165, 200, 190),
    palettes: [
      P("Ivory", "#fdfaf3", "#33302b", "#9a7a43", ["#b8955a"]), P("White", "#ffffff", "#23262d", "#6b7280", ["#9aa1ad"]), P("Sage", "#eef2ea", "#2f3f34", "#5f7d64", ["#7f9c84"]), P("Charcoal", "#24262b", "#f4f1ea", "#cdb283", ["#bfa273"]), P("Dusty pink", "#f8ebe8", "#50343a", "#a45f68", ["#bf868c"]),
    ],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, p.bg); A.paper(c, W, H, r, p.bg < "#7"); A.frame(c, 56, 56, W - 112, H - 112, p.c[0], 5); A.frame(c, 72, 72, W - 144, H - 144, p.c[0], 1.8);
      for (const [x, y, t] of [[72, 72, 0], [W - 72, 72, PI / 2], [W - 72, H - 72, PI], [72, H - 72, -PI / 2]]) A.at(c, x, y, t, 1, () => { A.stroke(c, p.c[0], 3, () => { c.moveTo(14, 96); c.bezierCurveTo(12, 40, 40, 12, 96, 14); c.moveTo(34, 34); c.bezierCurveTo(60, 36, 66, 58, 50, 64); c.bezierCurveTo(38, 66, 36, 50, 48, 48); }); A.leaf(c, 98, 14, 34, 0.12, p.c[0], 0.3); A.leaf(c, 14, 98, 34, PI / 2 - 0.12, p.c[0], 0.3); });
      for (const y of [150 * k, H - 140 * k]) { A.stroke(c, p.c[0], 2.5, () => { c.moveTo(W / 2 - 130, y); c.lineTo(W / 2 - 26, y); c.moveTo(W / 2 + 26, y); c.lineTo(W / 2 + 130, y); }); A.at(c, W / 2, y, PI / 4, 1, () => { c.fillStyle = p.c[0]; c.fillRect(-9, -9, 18, 18); }); }
    },
  },
  {
    id: "snapshot", name: "Photo first", font: "clean", look: L({ headSize: 90, headLine: 1.1 }), frame: "polaroid", safe: inset(110, 105, 100),
    palettes: [
      P("Cream", "#f7f1e7", "#2f2b28", "#c0603a", ["#e3b48b", "#c0603a", "#9db39b"]), P("Blue", "#e4eef5", "#22384c", "#2f7aa8", ["#a6cbe0", "#2f7aa8", "#f0c27a"]), P("Pink", "#fbe9ea", "#4f2a36", "#c64f72", ["#f1b3c0", "#c64f72", "#f3cf93"]), P("Dark", "#22252b", "#f6f2ea", "#eab563", ["#3b4049", "#eab563", "#6f8a86"]),
    ],
    paint(c, { W, H, p, r, k }) {
      fill(c, W, H, p.bg); const blob = (x: number, y: number, R: number, col: string, seed: number) => { const q = A.rng(seed); const n = 9; const pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2; const d = R * (0.82 + q() * 0.32); return [x + Math.cos(a) * d, y + Math.sin(a) * d]; }); c.beginPath(); for (let i = 0; i <= n; i++) { const [a, b] = pts[i % n]; const [d, e] = pts[(i + 1) % n]; if (!i) c.moveTo((a + d) / 2, (b + e) / 2); else c.quadraticCurveTo(a, b, (a + d) / 2, (b + e) / 2); } c.fillStyle = col; c.fill(); };
      blob(70, 80 * k, 290 * k, A.alpha(p.c[0], 0.6), 4); blob(W - 40, H - 90 * k, 330 * k, A.alpha(p.c[2], 0.5), 9); blob(W - 70, 70 * k, 120 * k, A.alpha(p.c[1], 0.85), 12); blob(60, H - 70 * k, 135 * k, A.alpha(p.c[1], 0.3), 21);
      for (let i = 0; i < 20; i++) A.disc(c, W - 200 + (i % 5) * 30, H - 60 * k - Math.floor(i / 5) * 30, 4, A.alpha(p.ink, 0.35)); for (let i = 0; i < 16; i++) A.disc(c, 60 + (i % 4) * 28, 60 * k + Math.floor(i / 4) * 28, 4, A.alpha(p.ink, 0.35)); void r;
    },
  },
];

const BY_ID = new Map(DESIGNS.map((d) => [d.id, d]));
export const designById = (id: string): Design => BY_ID.get(id) ?? BY_ID.get("classic")!;
