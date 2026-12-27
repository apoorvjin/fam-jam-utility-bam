// Parties for grown-ups, food, music and games.
import * as A from "./art";
import * as B from "./art2";
import { fill, inset, L, P, rays, scallop, sheet, small, type Design } from "./designKit";
const { PI } = Math;

export const PARTY: Design[] = [
  {
    id: "disco", name: "Disco night", font: "clean", look: L({ headSize: 108, headUpper: true, headLine: 1.03 }), frame: "circle", safe: inset(145, 440, 220),
    palettes: [P("Purple", "#2b1250", "#fff3ff", "#ffd45c", ["#ff5fb0", "#ffd45c", "#5fd9f5", "#a06bff"]), P("Pink", "#a81f62", "#fff4f8", "#ffe07a", ["#ff8ac0", "#ffe07a", "#8fe8f2", "#ff6a4a"]), P("Midnight", "#0f1533", "#f3f6ff", "#7fe6e0", ["#4a7dff", "#7fe6e0", "#ff6fb5", "#c4a2ff"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, A.shine(c, W / 2, 230 * k, H * 0.9, A.lighter(p.bg, 0.18), A.darker(p.bg, 0.35))); for (let i = 0; i < 9; i++) { const a = 0.32 + i * 0.315; c.beginPath(); c.moveTo(W / 2, 220 * k); c.lineTo(W / 2 + Math.cos(a - 0.07) * H * 1.2, 220 * k + Math.sin(a - 0.07) * H * 1.2); c.lineTo(W / 2 + Math.cos(a + 0.07) * H * 1.2, 220 * k + Math.sin(a + 0.07) * H * 1.2); c.closePath(); c.fillStyle = A.alpha(p.c[i % 4], 0.13); c.fill(); }
      const hz = H - 175 * k; for (let j = 0; j < 4; j++) for (let i = -9; i < 9; i++) { const y0 = hz + Math.pow(j / 4, 1.5) * 175 * k; const y1 = hz + Math.pow((j + 1) / 4, 1.5) * 175 * k; const f0 = 78 + Math.pow(j / 4, 1.5) * 90; const f1 = 78 + Math.pow((j + 1) / 4, 1.5) * 90; A.poly(c, [[W / 2 + i * f0, y0], [W / 2 + (i + 1) * f0, y0], [W / 2 + (i + 1) * f1, y1], [W / 2 + i * f1, y1]], A.alpha(p.c[(i + j * 3 + 20) % 4], (i + j) % 2 ? 0.75 : 0.35)); }
      A.glow(c, W / 2, 220 * k, 330, "#ffffff", 0.22); B.discoBall(c, W / 2, 222 * k, 148 * z + 10, p.c, 200); for (const [x, y, s] of [[130, 140, 32], [255, 330, 20], [870, 150, 30], [745, 350, 22], [80, 480, 16], [925, 520, 18], [330, 90, 14], [680, 80, 15]]) A.sparkle(c, x, y * k, s * 1.4, "#ffffff");
    },
  },
  {
    id: "seventies", name: "Seventies", font: "brush", look: L({ headSize: 108, headLine: 1.2 }), frame: "circle", safe: inset(140, 160, 480),
    palettes: [P("Sunset", "#fdf0d5", "#5b2c1a", "#c4491f", ["#8f2f1c", "#d65a24", "#f0932b", "#f7c04a", "#3f7f78"]), P("Avocado", "#fbf3da", "#47401c", "#b5541f", ["#5f6b2a", "#8f9c3a", "#d98f2a", "#f2c84f", "#b5452a"]), P("Berry", "#fdeee4", "#5a2142", "#b8336a", ["#6b2250", "#b8336a", "#ee6f57", "#f7ae5a", "#2f7f86"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); for (let i = 0; i < 5; i++) A.disc(c, W / 2, H, (430 - i * 74) * k, [p.c[0], p.c[1], p.c[2], p.c[3], p.bg][i]); A.sun(c, W / 2, H - 60 * k, 72 * z, p.c[1]);
      const fl = (x: number, y: number, s: number, a: string, b: string) => { for (let i = 0; i < 6; i++) A.disc(c, x + Math.cos((i * PI) / 3) * s * 0.62, y + Math.sin((i * PI) / 3) * s * 0.62, s * 0.42, a); A.disc(c, x, y, s * 0.46, a); A.disc(c, x, y, s * 0.3, b); }; for (const [x, y, s, a, b] of [[85, 85, 92, 2, 3], [240, 50, 54, 4, 3], [915, 90, 96, 1, 3], [765, 52, 52, 4, 3], [55, 262, 48, 0, 2], [950, 268, 50, 2, 0], [70, H / k - 330, 58, 4, 3], [935, H / k - 330, 60, 4, 3]]) fl(x, y * k, s * z, p.c[a], p.c[b]);
    },
  },
  {
    id: "neon", name: "Neon lights", font: "script", look: L({ headSize: 132, headLine: 1.05, kickerSpacing: 6 }), frame: "circle", safe: inset(175, 300, 260, 35),
    palettes: [P("Pink & blue", "#1a1626", "#ffe3f3", "#7fe9ff", ["#ff4fa3", "#3fd8ff", "#ffe25c"], "#c9c0dc"), P("Green", "#121c1c", "#e6ffef", "#ffe25c", ["#4dffa1", "#ffe25c", "#ff6fae"], "#b7cfc6"), P("Orange", "#201513", "#fff0dc", "#ff9ad0", ["#ff8a3c", "#ff5f9e", "#6fe0ff"], "#d8c3b8")],
    paint(c, { W, H, p, r, k }) {
      const z = small(k); fill(c, W, H, p.bg); for (let y = 0, j = 0; y < H; y += 44, j++) for (let x = -(j % 2) * 55; x < W; x += 110) { c.fillStyle = A.lighter(p.bg, 0.03 + r() * 0.06); c.fillRect(x + 2, y + 2, 106, 40); } A.glow(c, W / 2, H * 0.42, 620, p.c[0], 0.24); A.glow(c, W / 2, H * 0.75, 520, p.c[1], 0.16);
      B.neon(c, p.c[1], 7, () => { A.roundRect(c, 80, 190 * k, W - 160, H - 350 * k, 60); }); c.fillStyle = p.bg; c.fillRect(395, 182 * k, 210, 20);
      const y = 185 * k; B.neon(c, p.c[0], 8, () => { c.moveTo(W / 2 - 78 * z, y - 88 * z); c.lineTo(W / 2, y + 2); c.lineTo(W / 2 + 78 * z, y - 88 * z); c.closePath(); c.moveTo(W / 2, y + 2); c.lineTo(W / 2, y + 88 * z); c.moveTo(W / 2 - 42 * z, y + 90 * z); c.lineTo(W / 2 + 42 * z, y + 90 * z); }); B.neon(c, p.c[2], 6, () => { c.moveTo(W / 2 + 6, y - 42 * z); c.lineTo(W / 2 + 62 * z, y - 122 * z); c.moveTo(W / 2 + 30 * z, y - 52 * z); c.arc(W / 2 + 13 * z, y - 52 * z, 16 * z, 0, PI * 2); });
      const st = (x: number, yy: number, s: number, col: string) => B.neon(c, col, 6, () => { for (let i = 0; i <= 10; i++) { const a = -PI / 2 + (i * PI) / 5; const q = i % 2 ? s * 0.45 : s; if (i) c.lineTo(x + Math.cos(a) * q, yy + Math.sin(a) * q); else c.moveTo(x + Math.cos(a) * q, yy + Math.sin(a) * q); } }); st(190, 95 * k, 46 * z, p.c[2]); st(815, 95 * k, 46 * z, p.c[2]); B.neon(c, p.c[0], 6, () => { c.moveTo(330, H - 80 * k); c.lineTo(420, H - 80 * k); c.lineTo(445, H - 118 * k); c.lineTo(480, H - 45 * k); c.lineTo(520, H - 118 * k); c.lineTo(555, H - 45 * k); c.lineTo(580, H - 80 * k); c.lineTo(670, H - 80 * k); });
    },
  },
  {
    id: "cocktail", name: "Cocktail hour", font: "caps", look: L({ headSize: 84, headLine: 1.16, headSpacing: 2 }), frame: "rounded", safe: inset(150, 170, 460, 0, 35),
    palettes: [P("Blush", "#fbeee6", "#4a2b33", "#b8566a", ["#ee8f8a", "#f4b95c", "#9cc29a", "#c9a25a"]), P("Ink", "#1e2430", "#f7efe2", "#e2bb74", ["#ef7f7a", "#f0b04a", "#8fc4b0", "#e2bb74"]), P("Olive", "#f1f1df", "#38402a", "#9a6a2f", ["#e58a5a", "#f2c25a", "#9cb56a", "#b8954a"])],
    paint(c, { W, H, p, r, k }) {
      const z = small(k); fill(c, W, H, p.bg); const g = A.gold(c, 0, 0, W, H, p.c[3]); for (let i = 0; i < 170; i++) { const t = Math.pow(r(), 2) * 150 * k; const x = r() * W; A.disc(c, x, t, 3 + r() * 7, g); } A.oval(c, W / 2, H - 58 * k, 400, 30 * k, A.alpha(p.c[3], 0.22)); const line = p.bg < "#7" ? "#f4efe4" : "#6b5a54";
      B.glass(c, 235, H - 62 * k, 172 * z, "tall", p.c[1], line); B.glass(c, 415, H - 62 * k, 178 * z, "martini", A.alpha(p.c[2], 0.85), line); B.glass(c, 600, H - 62 * k, 176 * z, "coupe", p.c[0], line); B.glass(c, 775, H - 62 * k, 168 * z, "wine", A.darker(p.c[0], 0.3), line);
      for (const x of [600, 575, 630]) A.disc(c, x, H - 62 * k - (240 + (x % 7) * 6) * z, 6, "rgba(255,255,255,0.6)");
    },
  },
  {
    id: "teaparty", name: "Tea party", font: "script", look: L({ headSize: 130, headLine: 1.05, kickerSpacing: 4 }), frame: "arch", safe: inset(150, 200, 430, 0, 20),
    palettes: [P("Rose", "#fdf1f1", "#55353f", "#b8566f", ["#f3b6c3", "#ffffff", "#d9738f", "#9dbb95", "#e7c27a"], undefined, "#a9476a"), P("Bluebell", "#eff4fb", "#2f4163", "#5277b8", ["#a9c3ea", "#ffffff", "#5f86c8", "#9dbb9f", "#e7c27a"], undefined, "#3f62a3"), P("Mint", "#eef7f0", "#30503f", "#4a8f6c", ["#aedabf", "#ffffff", "#e58fa0", "#86b594", "#e7c27a"], undefined, "#397a5a")],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); for (let i = 0; i < 14; i += 2) { c.fillStyle = A.alpha(p.c[0], 0.16); c.fillRect((i * W) / 14, 0, W / 14, H); } c.fillStyle = p.c[1]; c.fillRect(0, 0, W, 62 * k); scallop(c, W, 62 * k, 13, p.c[1]); for (let i = 0; i < 13; i++) { A.disc(c, ((i + 0.5) * W) / 13, 74 * k, 11, p.bg); for (const d of [-22, 0, 22]) A.disc(c, ((i + 0.5) * W) / 13 + d, 74 * k + 24 - Math.abs(d) * 0.35, 4, p.bg); }
      c.fillStyle = p.c[1]; c.fillRect(0, H - 100 * k, W, 100 * k); scallop(c, W, H - 100 * k, 13, p.c[1], true); B.teapot(c, 360, H - 92 * k, 172 * z, p.c[0], p.c[2]); B.teacup(c, 700, H - 88 * k, 118 * z, p.c[1] === "#ffffff" ? A.lighter(p.c[0], 0.35) : p.c[1], p.c[2]);
      for (const [x, y, s, n] of [[60, 120, 56, 2], [125, 88, 42, 0], [940, 122, 58, 2], [872, 86, 42, 0], [560, 72, 34, 0]]) { A.leaf(c, x, H - y * k, 74 * z, x < 500 ? -0.7 : PI + 0.7, p.c[3]); A.leaf(c, x, H - y * k, 70 * z, -PI / 2, p.c[3]); A.rose(c, x, H - y * k, s * z, p.c[n]); }
    },
  },
  {
    id: "pizza", name: "Pizza party", font: "round", look: L({ headSize: 108 }), frame: "circle", behind: () => "#fffaf0", safe: inset(200, 290, 330),
    palettes: [P("Red check", "#d6392f", "#4a2018", "#c8332a", ["#ffffff", "#4f9a4d", "#f4b93a"]), P("Green check", "#3f8a55", "#24402b", "#c8402f", ["#ffffff", "#e2523f", "#f4b93a"]), P("Blue check", "#3f78b8", "#23385a", "#d2502a", ["#ffffff", "#e2523f", "#f4b93a"])],
    paint(c, { W, H, p, k, box }) {
      const z = small(k); fill(c, W, H, p.c[0]); const s = 62.5; for (let x = 0; x < W; x += s * 2) { c.fillStyle = A.alpha(p.bg, 0.5); c.fillRect(x, 0, s, H); } for (let y = 0; y < H; y += s * 2) { c.fillStyle = A.alpha(p.bg, 0.5); c.fillRect(0, y, W, s); } sheet(c, box, "#fffaf0", 66, 34, undefined, k);
      B.pizza(c, W / 2, 150 * k, 118 * z, PI); B.pizza(c, 215, 130 * k, 92 * z, 2.6); B.pizza(c, 785, 130 * k, 92 * z, -2.6); A.oval(c, W / 2, H - 25 * k, 330 * z + 40, 205 * k, "#c98a45"); A.oval(c, W / 2, H - 22 * k, 300 * z + 40, 182 * k, "#f8cf5f"); for (const [x, y] of [[330, 105], [450, 150], [580, 140], [685, 95], [500, 70], [400, 45], [620, 48]]) { A.oval(c, x, H - y * k, 34 * z, 25 * k, "#cf3b2e"); A.oval(c, x - 4, H - (y + 3) * k, 24 * z, 17 * k, "#e0574a"); } for (const [x, y, t] of [[390, 120, 0.5], [525, 115, 2.2], [650, 125, 1], [560, 40, 0.3], [330, 55, 2]]) A.leaf(c, x, H - y * k, 40 * z, t, p.c[1] === "#e2523f" ? "#4f9a4d" : p.c[1], 0.35);
    },
  },
  {
    id: "music", name: "Vinyl & music", font: "clean", look: L({ headSize: 118, headUpper: true, headLine: 1.02, across: "left", align: "bottom" }), frame: "rounded", safe: inset(95, 480, 110, 30),
    palettes: [P("Mustard", "#f3b83a", "#26201c", "#a3321f", ["#d9482f", "#26201c", "#fff4d8"]), P("Teal", "#17646a", "#fff6e4", "#ffc44f", ["#ff7a4a", "#0f3f44", "#ffc44f"]), P("Cream", "#f7efe0", "#2b2a33", "#d2482f", ["#d2482f", "#2b2a33", "#f0b43c"]), P("Black", "#19191f", "#ffffff", "#ff6f91", ["#ff6f91", "#2f2f3a", "#6fd6e8"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); A.disc(c, 700, 215 * k, 335 * z, A.alpha(p.c[2], 0.5)); B.vinyl(c, 690, 200 * k, 290 * z, p.c[0]); A.stroke(c, "#c9ccd6", 13 * z, () => { c.moveTo(955, 20 * k); c.lineTo(945, 220 * k); c.lineTo(862, 300 * k); }); A.at(c, 855, 308 * k, 0.75, z, () => { A.roundRect(c, -22, -40, 44, 76, 8); c.fillStyle = "#8b8f9c"; c.fill(); });
      B.note(c, 150, 150 * k, 72 * z, p.c[0], -0.15, true); B.note(c, 285, 285 * k, 52 * z, p.ink, 0.2); B.note(c, 120, 350 * k, 44 * z, p.ink, 0.1); for (let i = 0; i < 22; i++) { const h = (20 + Math.abs(Math.sin(i * 1.7)) * 44) * k; c.fillStyle = p.c[0]; c.fillRect(W - 95 - (22 - i) * 17, H - 62 * k - h / 2, 9, h); }
    },
  },
  {
    id: "karaoke", name: "Karaoke", font: "brush", look: L({ headSize: 108, headLine: 1.2 }), frame: "circle", safe: inset(145, 370, 200, 15),
    palettes: [P("Violet", "#3a1f7a", "#fff4ff", "#ffd65c", ["#ff6fb5", "#ffd65c", "#6fdcf0", "#5a36b0"]), P("Coral", "#ff7a6b", "#4a1530", "#4a1530", ["#ffe08a", "#ffffff", "#7a2c6a", "#ff9484"]), P("Blue", "#123a78", "#f4faff", "#ffd65c", ["#ff7a9c", "#ffd65c", "#7fe0ea", "#1c509c"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); rays(c, W / 2, 210 * k, H * 1.3, 14, p.c[3]); B.mic(c, 415, 165 * k, 118 * z, -0.5, p.c[0]); B.mic(c, 585, 165 * k, 118 * z, 0.5, p.c[1]); for (const [x, y, s, n, t, two] of [[130, 130, 62, 1, -0.2, 1], [245, 270, 44, 2, 0.2, 0], [870, 130, 60, 2, 0.2, 1], [760, 275, 44, 0, -0.2, 0], [85, 330, 34, 0, 0.1, 0], [925, 345, 36, 1, -0.1, 0]]) B.note(c, x, y * k, s * z, p.c[n], t, !!two);
      const n = 40; for (let i = 0; i < n; i++) { const h = (26 + Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.37)) * 120) * k; c.fillStyle = p.c[i % 3]; A.roundRect(c, i * 25 + 4, H - h, 17, h + 20, 8); c.fill(); }
    },
  },
  {
    id: "games", name: "Cards & games", font: "classic", look: L({ headSize: 98 }), frame: "rounded", safe: inset(150, 180, 430),
    palettes: [P("Green baize", "#155a41", "#fff6e2", "#f3cb70", ["#d2333f", "#f3cb70", "#0f4532"]), P("Burgundy", "#6b1628", "#fff3e0", "#f3cb70", ["#d2333f", "#f3cb70", "#54101e"]), P("Cream", "#fbf4e4", "#33262a", "#b8303a", ["#d2333f", "#c99a3c", "#efe2c4"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, A.shine(c, W / 2, H * 0.45, H * 0.8, A.lighter(p.bg, 0.07), A.darker(p.bg, 0.12))); const mk = (x: number, y: number, s: number, n: number, col: string) => { if (n === 0) A.heart(c, x, y, s * 1.2, col); else if (n === 1) { A.heart(c, x, y, s * 1.2, col, PI); A.poly(c, [[x - s * 0.22, y + s * 0.75], [x, y], [x + s * 0.22, y + s * 0.75]], col); } else if (n === 2) A.poly(c, [[x, y - s * 0.7], [x + s * 0.5, y], [x, y + s * 0.7], [x - s * 0.5, y]], col); else { for (const [a, b] of [[0, -0.35], [-0.33, 0.12], [0.33, 0.12]]) A.disc(c, x + a * s, y + b * s, s * 0.32, col); A.poly(c, [[x - s * 0.22, y + s * 0.7], [x, y], [x + s * 0.22, y + s * 0.7]], col); } };
      for (let j = 0; j < Math.ceil(H / 110); j++) for (let i = 0; i < 9; i++) mk(60 + i * 110 + (j % 2) * 55, 60 + j * 110, 18, (i + j) % 4, p.c[2]); A.frame(c, 40, 40, W - 80, H - 80, A.gold(c, 0, 0, W, H, p.c[1]), 4, 26); for (let i = 0; i < 4; i++) mk(W / 2 + (i - 1.5) * 62, 122 * k, 25 * z, i, i % 2 ? (p.bg < "#7" ? "#ffffff" : "#33262a") : p.c[0] === "#d2333f" && p.bg === "#6b1628" ? "#ff6f78" : p.c[0]);
      const cards = [["♠", "A"], ["♥", "K"], ["♣", "Q"], ["♦", "J"]] as const; cards.forEach(([s, n], i) => { const t = (i - 1.5) * 0.24; B.card(c, W / 2 - 90 + Math.sin(t) * 330 * z, H - 65 * k - Math.cos(t) * 180 * z + 40 * k, 148 * z, t, s, n); }); B.die(c, 760, H - 115 * k, 66 * z, 0.2, p.c[0], 5); B.die(c, 872, H - 165 * k, 52 * z, -0.3, p.c[0], 3);
    },
  },
  {
    id: "pool", name: "Pool party", font: "round", look: L({ headSize: 108 }), frame: "circle", behind: () => "#ffffff", safe: inset(205, 280, 330),
    palettes: [P("Blue", "#4cc3e6", "#134a6b", "#e2487a", ["#ff7fa6", "#ffd24a", "#ff8a4a", "#ffffff"]), P("Turquoise", "#3fcfc0", "#145a5a", "#e8622f", ["#ff8a5c", "#ffe05c", "#f56fa0", "#ffffff"]), P("Peach", "#ffb08a", "#7a2f3f", "#c8385f", ["#4fc4d8", "#ffe27a", "#f0608a", "#ffffff"])],
    paint(c, { W, H, p, r, k, box }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, A.lighter(p.bg, 0.15), A.darker(p.bg, 0.08))); for (let i = 0; i < 90; i++) { const x = r() * W; const y = r() * H; const s = 26 + r() * 44; A.stroke(c, "rgba(255,255,255,0.35)", 4, () => { c.moveTo(x, y); c.quadraticCurveTo(x + s * 0.5, y - s * 0.4, x + s, y); c.quadraticCurveTo(x + s * 1.4, y + s * 0.3, x + s * 1.8, y); }); } sheet(c, box, "#ffffff", 60, 60, undefined, k);
      const ring = (x: number, y: number, R: number, a: string, b: string) => { for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(x, y, R, (i * PI) / 4, ((i + 1) * PI) / 4); c.arc(x, y, R * 0.48, ((i + 1) * PI) / 4, (i * PI) / 4, true); c.closePath(); c.fillStyle = i % 2 ? a : b; c.fill(); } A.stroke(c, "rgba(255,255,255,0.5)", R * 0.07, () => c.arc(x, y, R * 0.82, 3.4, 4.5)); }; ring(180, 160 * k, 118 * z, p.c[0], p.c[3]); ring(845, H - 165 * k, 128 * z, p.c[2], p.c[3]);
      B.donut(c, 835, 150 * k, 104 * z, p.c[0], [p.c[1], "#ffffff", p.c[2]]); B.hole(c, 835, 150 * k, 104 * z, p.bg); A.at(c, 190, H - 170 * k, -0.35, z, () => { A.roundRect(c, -80, -150, 160, 300, 30); c.fillStyle = p.c[1]; c.fill(); for (let i = 0; i < 5; i++) { c.fillStyle = A.alpha("#ffffff", 0.6); c.fillRect(-80, -100 + i * 52, 160, 18); } A.roundRect(c, -62, -138, 124, 48, 22); c.fillStyle = p.c[2]; c.fill(); }); const bx = 505; const by = H - 120 * k; const R = 82 * z; A.disc(c, bx, by, R, "#ffffff"); for (let i = 0; i < 6; i += 2) { c.beginPath(); c.moveTo(bx - R * 0.1, by - R * 0.25); c.arc(bx, by, R, (i * PI) / 3, ((i + 1) * PI) / 3); c.closePath(); c.fillStyle = [p.c[0], p.c[1], p.c[2]][i / 2]; c.fill(); } A.disc(c, bx - R * 0.1, by - R * 0.25, R * 0.16, "#ffffff"); A.sun(c, 505, 118 * k, 58 * z, p.c[1], true);
    },
  },
  {
    id: "tropical", name: "Tropical", font: "script", look: L({ headSize: 130, headLine: 1.05, kickerSpacing: 4 }), frame: "circle", safe: inset(195, 300, 310),
    palettes: [P("Jungle", "#fdfaf0", "#264a3c", "#d24f6a", ["#2f7f5f", "#4fa573", "#8cc487", "#ef6f86", "#f9b06a"], undefined, "#1f6a4f"), P("Night", "#12332f", "#fbf6e6", "#ffb37a", ["#2f7f68", "#4a9f7c", "#7cc09a", "#ff7f92", "#ffc069"]), P("Pink", "#fdeceb", "#3f3f4a", "#c8456f", ["#3a8f7a", "#5fb596", "#a0d3b5", "#f0608a", "#ffb84a"], undefined, "#b23a63")],
    paint(c, { W, H, p, k }) {
      const z = 0.6 + 0.4 * k; fill(c, W, H, p.bg); const corner = (x: number, y: number, fx: number, fy: number) => { c.save(); c.translate(x, y); c.scale(fx * z, fy * z); for (const [a, l] of [[0.15, 430], [0.55, 400], [1.05, 390], [1.42, 420]]) A.leaf(c, 0, 0, l, a, a > 0.9 ? p.c[2] : p.c[1], 0.12); B.monstera(c, 95, 215, 125, 2.3, p.c[0]); B.monstera(c, 245, 78, 118, 2.0, p.c[1]); B.monstera(c, 92, 80, 110, 2.5, A.darker(p.c[0], 0.15)); B.hibiscus(c, 172, 165, 84, p.c[3], 0.4); B.hibiscus(c, 325, 62, 56, p.c[4], 1.2); B.hibiscus(c, 62, 335, 54, p.c[4], 0.1); c.restore(); }; corner(0, 0, 1, 1); corner(W, H, -1, -1);
      const wee = (x: number, y: number, fx: number, fy: number) => { c.save(); c.translate(x, y); c.scale(fx * z, fy * z); for (const [a, l] of [[0.2, 290], [0.75, 260], [1.35, 290]]) A.leaf(c, 0, 0, l, a, p.c[2], 0.13); B.monstera(c, 72, 72, 86, 2.35, p.c[0]); B.hibiscus(c, 118, 108, 48, p.c[3], 0.8); c.restore(); }; wee(W, 0, -1, 1); wee(0, H, 1, -1);
    },
  },
  {
    id: "gardenlights", name: "Garden lights", font: "script", look: L({ headSize: 132, headLine: 1.05, kickerSpacing: 4 }), frame: "arch", safe: inset(150, 340, 300),
    palettes: [P("Dusk", "#2f3558", "#fff4e0", "#ffd48a", ["#1f2440", "#ffcf7a", "#4a4f7a", "#7f6a8f"]), P("Evening green", "#1f3a34", "#fdf6e2", "#ffd48a", ["#142a26", "#ffcf7a", "#2f524a", "#4a7a68"]), P("Plum", "#4a2a4a", "#fff1e8", "#ffcf9a", ["#331a36", "#ffcf7a", "#6a4268", "#a8667a"])],
    paint(c, { W, H, p, r, k, box }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, A.darker(p.bg, 0.2), p.bg, A.mix(p.bg, p.c[3], 0.7))); A.starField(c, W, H * 0.5, 80, r, "#ffffff", box); for (const [a, b, s] of [[70, 200, 80], [30, 130, 50], [95, 270, 50]]) B.bulbs(c, -20, a * k, W + 20, b * k, s * k, 12, "#1a1a26", p.c[1]);
      for (let i = 0; i < 26; i++) { const x = i * 42; A.disc(c, x, H - (95 + Math.sin(i * 1.9) * 34) * k, (72 + (i % 3) * 16) * z, i % 2 ? p.c[0] : A.lighter(p.c[0], 0.05)); } c.fillStyle = p.c[0]; c.fillRect(0, H - 80 * k, W, 80 * k); for (let i = 0; i < 26; i++) { const x = r() * W; const y = H - r() * 220 * k; A.glow(c, x, y, 18, p.c[1], 0.8); A.disc(c, x, y, 3, "#fff6d8"); }
      A.poly(c, [[300, H - 118 * k], [700, H - 118 * k], [718, H - 40 * k], [282, H - 40 * k]], "#fbf3e2"); for (const x of [380, 500, 620]) { B.candle(c, x, H - 116 * k, 22 * z, (46 + (x % 3) * 12) * z, "#fff3da"); } for (const x of [335, 440, 560, 665]) A.blossom(c, x, H - 128 * k, 22 * z, "#f4b6bd", "#ffe08a", x);
    },
  },
  {
    id: "fiesta", name: "Fiesta", font: "round", look: L({ headSize: 112 }), frame: "circle", safe: inset(145, 290, 340),
    palettes: [P("Bright", "#fff6e2", "#4a2348", "#d2356a", ["#ef3f6e", "#ff9a2c", "#25a9a4", "#7a4fc0", "#f7c832"]), P("Pink", "#cf2a68", "#ffffff", "#fff08a", ["#ffd23a", "#2fc4b8", "#ffffff", "#7a3fb8", "#ff9a2c"]), P("Turquoise", "#12857f", "#fffbe8", "#ffdb5c", ["#ff6b6b", "#ffc53a", "#ffffff", "#ff8fc0", "#ffdb5c"])],
    paint(c, { W, H, p, k, r }) {
      const z = small(k); fill(c, W, H, p.bg); B.papel(c, W, 22 * k, 128 * k, p.c.slice(0, 4), p.bg); A.confetti(c, W, H, p.c, 36, r, { x: 110, y: 0, w: 780, h: H }, 0.9);
      const cactus = (x: number, s: number) => A.at(c, x, H - 58 * k, 0, s, () => { const g = "#3f9a5f"; A.stroke(c, g, 0.44, () => { c.moveTo(0, 0); c.lineTo(0, -1.55); }); for (const d of [-1, 1]) A.stroke(c, g, 0.26, () => { c.moveTo(0, -0.5 - (d > 0 ? 0.2 : 0)); c.lineTo(d * 0.5, -0.5 - (d > 0 ? 0.2 : 0)); c.lineTo(d * 0.5, -1.1 - (d > 0 ? 0.1 : 0)); }); for (let i = 0; i < 6; i++) for (const d of [-0.09, 0.09]) A.disc(c, d, -0.2 - i * 0.24, 0.025, "#d9f2c4"); A.blossom(c, 0, -1.8, 0.2, p.c[0] === "#ffd23a" ? "#ffffff" : p.c[0], "#ffe08a"); A.poly(c, [[-0.42, -0.12], [0.42, -0.12], [0.32, 0.38], [-0.32, 0.38]], "#d9703a"); A.poly(c, [[-0.48, -0.22], [0.48, -0.22], [0.48, -0.05], [-0.48, -0.05]], "#e8824a"); }); c.fillStyle = p.c[1]; c.fillRect(0, H - 42 * k, W, 42 * k); for (let i = 0; i < 25; i++) A.poly(c, [[i * 41, H - 42 * k], [i * 41 + 20.5, H], [i * 41 + 41, H - 42 * k]], p.c[(i % 2) * 3]); cactus(170, 118 * z); cactus(840, 126 * z);
      const mar = (x: number, t: number, col: string, b: string) => A.at(c, x, H - 165 * k, t, 82 * z, () => { A.stroke(c, "#a9743f", 0.18, () => { c.moveTo(0, 0.5); c.lineTo(0, 1.5); }); A.oval(c, 0, -0.1, 0.62, 0.78, col); for (const [y, w] of [[-0.35, 0.55], [0.05, 0.6]]) A.stroke(c, b, 0.1, () => { c.moveTo(-w, y); for (let i = 0; i < 6; i++) c.lineTo(-w + ((i + 0.5) * w) / 3, y + (i % 2 ? 0.1 : -0.1)); c.lineTo(w, y); }); }); mar(430, -0.45, p.c[0], p.c[4]); mar(575, 0.45, p.c[2], p.c[0]);
    },
  },
  {
    id: "brunch", name: "Brunch", font: "brush", look: L({ headSize: 108, headLine: 1.2, across: "left" }), frame: "rounded", safe: inset(95, 440, 100),
    palettes: [P("Lemon", "#fff6d6", "#4a3a24", "#cf6a24", ["#ffd13f", "#ffffff", "#f08a3c", "#7fae6a"]), P("Peach", "#ffe6da", "#5a2f38", "#c8504a", ["#ffc04a", "#ffffff", "#ee7f6a", "#8fb87f"]), P("Sage", "#e6eedd", "#33452f", "#b5652a", ["#ffcb45", "#ffffff", "#ea8a4a", "#7f9f6c"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); const cy = 195 * k; A.disc(c, 640, cy, 262 * z, A.alpha(p.c[2], 0.22)); A.disc(c, 640, cy, 215 * z, p.c[1]); A.stroke(c, A.alpha(p.c[2], 0.5), 5, () => c.arc(640, cy, 192 * z, 0, PI * 2)); const q = A.rng(6); for (const [x, y, s] of [[585, 215, 86], [720, 155, 70]]) { B.blob(c, x, y * k, s * z * 1.12, "#ffffff", q); A.stroke(c, "rgba(0,0,0,0.05)", 3, () => c.arc(x, y * k, s * z, 0, PI * 2)); A.disc(c, x, y * k, s * 0.42 * z, A.shine(c, x - 10, y * k - 12, s * 0.6 * z, "#ffe27a", "#f6ae28")); }
      for (const [x, y, t] of [[545, 100, 0.5], [600, 82, 0.9], [735, 268, 2.6], [690, 300, 2.2]]) A.leaf(c, x, y * k, 62 * z, t, p.c[3], 0.34); A.at(c, 335, cy, 0.05, z, () => { A.stroke(c, "#a9adb8", 11, () => { c.moveTo(0, -20); c.lineTo(0, 200); c.moveTo(0, -20); c.lineTo(0, -70); }); for (const d of [-22, 0, 22]) A.stroke(c, "#a9adb8", 8, () => { c.moveTo(d, -70); c.lineTo(d, -165); }); A.stroke(c, "#a9adb8", 9, () => { c.moveTo(-22, -72); c.quadraticCurveTo(0, -48, 22, -72); }); }); B.teacup(c, 160, 290 * k, 88 * z, p.c[0], "#ffffff");
      const cut = (x: number, y: number, s: number) => { A.disc(c, x, y, s, p.c[2]); A.disc(c, x, y, s * 0.86, A.lighter(p.c[2], 0.72)); for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; c.beginPath(); c.moveTo(x + Math.cos(a) * s * 0.1, y + Math.sin(a) * s * 0.1); c.arc(x, y, s * 0.75, a - 0.32, a + 0.32); c.closePath(); c.fillStyle = A.lighter(p.c[2], 0.25); c.fill(); } }; cut(925, H - 75 * k, 92 * z); cut(805, H - 35 * k, 58 * z); cut(945, 60 * k, 62 * z);
    },
  },
  {
    id: "grill", name: "Barbecue", font: "clean", look: L({ headSize: 108, headUpper: true, headLine: 1.03 }), frame: "rounded", safe: inset(145, 175, 440),
    palettes: [P("Charcoal", "#2a2523", "#fff3e0", "#ff9a3c", ["#e2502f", "#ff9a3c", "#8fbf5f", "#4a403c"]), P("Kraft", "#e8cfa6", "#3a2418", "#b8391f", ["#c8402a", "#f0922c", "#6f9f4a", "#4a3a30"]), P("Red", "#b52f24", "#fff6e2", "#ffd05c", ["#ffd05c", "#ff9a3c", "#9fd06a", "#5f1a14"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); A.frame(c, 34, 34, W - 68, H - 68, p.c[1], 5, 18); A.at(c, W / 2, H - 70 * k, 0, 172 * z, () => { const d = p.c[3]; for (const [x, s] of [[-0.55, 0.3], [-0.12, 0.42], [0.34, 0.34], [0.64, 0.24]]) A.flame(c, x, -1.18, s); for (const [a, b] of [[-0.45, -0.7], [0.45, 0.7], [0, 0]]) A.stroke(c, A.lighter(d, 0.25), 0.07, () => { c.moveTo(a, -0.75); c.lineTo(b, 0.02); }); c.beginPath(); c.arc(0, -1.12, 0.92, 0, PI); c.closePath(); c.fillStyle = d; c.fill(); c.fillStyle = A.lighter(d, 0.3); c.fillRect(-1.0, -1.2, 2, 0.09); for (const [x, y] of [[-0.3, -0.72], [0.02, -0.65], [0.32, -0.72]]) A.oval(c, x, y, 0.1, 0.05, p.c[1]); });
      const skew = (x: number, t: number) => A.at(c, x, H - 200 * k, t, z, () => { A.stroke(c, "#d9c2a0", 7, () => { c.moveTo(0, -150); c.lineTo(0, 150); }); [p.c[0], p.c[2], "#f7d08a", p.c[0], p.c[2]].forEach((col, i) => { A.roundRect(c, -30, -108 + i * 45, 60, 38, 12); c.fillStyle = col === p.bg ? "#e2502f" : col; c.fill(); }); }); skew(150, -0.3); skew(235, -0.12); A.at(c, 810, H - 200 * k, 0.28, z, () => { A.stroke(c, "#b9bcc6", 12, () => { c.moveTo(0, -30); c.lineTo(0, 150); }); A.roundRect(c, -44, -145, 88, 122, 14); c.fillStyle = "#b9bcc6"; c.fill(); for (const d of [-20, 0, 20]) { c.fillStyle = p.bg; c.fillRect(d - 4, -120, 8, 74); } });
    },
  },
];
