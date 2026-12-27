// Children's parties: animals, stories, sport and hobbies.
import * as A from "./art";
import * as B from "./art2";
import { fill, inset, L, P, rays, scallop, sheet, small, type Design } from "./designKit";
const { PI } = Math;

export const KIDS: Design[] = [
  {
    id: "dino", name: "Dinosaurs", font: "round", look: L({ headSize: 104 }), frame: "circle", safe: inset(140, 200, 430),
    palettes: [P("Green", "#eef7dc", "#2f4a2c", "#d9622b", ["#6fae58", "#f08a3c", "#4aa3a8", "#f6c445", "#3f7d45"]), P("Volcano", "#ffe9d2", "#5a2c1e", "#c8431f", ["#4f9a8c", "#f2b134", "#d9603b", "#7a4a8c", "#5f8a4a"]), P("Lilac", "#f1eafb", "#43326b", "#c4478a", ["#9a7bd6", "#ffc94d", "#58b7a5", "#ee7fa8", "#5f9a6a"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[3], 0.3))); A.sun(c, 865, 120 * k, 58 * z, p.c[3]);
      A.poly(c, [[330, H], [455, H - 385 * k], [545, H - 385 * k], [690, H]], A.mix(p.c[1], "#7a4a3a", 0.55)); A.poly(c, [[455, H - 385 * k], [545, H - 385 * k], [570, H - 330 * k], [520, H - 350 * k], [490, H - 310 * k], [440, H - 345 * k]], p.c[1]); for (const [x, y, r] of [[500, 408, 24], [530, 424, 18], [474, 420, 17]]) A.disc(c, x, H - y * k, r * z, A.lighter(p.c[1], 0.45));
      B.hill(c, W, H, H - 150 * k, 90 * k, A.mix(p.c[4], p.bg, 0.45)); B.palm(c, 925, H - 90 * k, 280 * z, -0.1, "#9a6b43", p.c[4]); B.hill(c, W, H, H - 75 * k, 60 * k, p.c[4]);
      B.dino(c, 268, H - 60 * k, 158 * z, p.c[0], p.c[1], -1); B.dino(c, 720, H - 50 * k, 112 * z, p.c[2], p.c[3]); for (const [x, t] of [[475, -0.2], [530, 0.15]]) A.egg(c, x, H - 62 * k, 34 * z, t, "#fff6e2", p.c[1], p.c[2]);
      for (const [x, y, t, s] of [[40, 40, 2.4, 120], [165, 18, 3.0, 84], [22, 180, 1.8, 84]]) B.monstera(c, x, y * k, s * z, t, A.mix(p.c[4], p.bg, 0.15));
    },
  },
  {
    id: "unicorn", name: "Unicorn", font: "brush", look: L({ headSize: 100, headLine: 1.22 }), frame: "circle", safe: inset(140, 170, 480, 0, 45),
    palettes: [P("Pastel", "#fdf0fa", "#5b3b78", "#d8579a", ["#f7a8c9", "#c5a4ee", "#9ad4f2", "#ffd98a", "#ffffff"]), P("Mint", "#e8f8f4", "#2f5a5f", "#c65a92", ["#8fd9c4", "#f9b4cf", "#b7b5f2", "#ffd27a", "#ffffff"]), P("Night", "#2d2352", "#fff3fb", "#ffc7e2", ["#ee8fc2", "#a58bf0", "#7fcdf0", "#ffd36e", "#51427f"])],
    paint(c, { W, H, p, r, k, box }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[0], 0.35))); A.rainbow(c, W / 2, H - 70 * k, 370 * z, [p.c[0], p.c[3], p.c[2], p.c[1]].map((x) => A.alpha(x, 0.75)));
      for (let i = 0; i < 42; i++) { const x = r() * W; const y = r() * H * 0.8; if (x > box.x - 20 && x < box.x + box.w + 20 && y > box.y - 10) continue; (i % 3 ? A.sparkle : A.star)(c, x, y, 9 + r() * 15, p.c[i % 4]); }
      B.unicorn(c, W / 2, H - 190 * k, 150 * z, [p.c[0], p.c[1], p.c[2], p.c[3]], "#f3c45a");
      for (const [x, y, s] of [[40, 40, 150], [200, 20, 160], [380, 5, 150], [560, 5, 150], [740, 18, 165], [930, 40, 160]]) A.cloud(c, x, H - y * k, s * z, p.c[4]);
    },
  },
  {
    id: "jungle", name: "Jungle safari", font: "round", look: L({ headSize: 100 }), frame: "circle", safe: inset(150, 225, 430),
    palettes: [P("Leafy", "#f6f8e4", "#2f4527", "#c86a24", ["#5f9a4d", "#3f7a45", "#8bbd5e", "#f3b13c", "#d9e8b0"]), P("Sunset", "#fff0d9", "#4e2f1d", "#d2562a", ["#7d9a4a", "#5a7a3f", "#a9b95a", "#f39a3a", "#fbd49a"]), P("Night", "#17332e", "#f8f5df", "#f4c25a", ["#3f8a6a", "#2c6a54", "#69a874", "#f4c25a", "#24483f"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, p.c[4])); B.hill(c, W, H, H - 215 * k, 60 * k, A.mix(p.c[2], p.c[4], 0.45));
      for (const f of [1, -1]) for (const [x, y, t, s, n] of [[20, 25, 2.3, 145, 1], [165, 0, 2.9, 110, 0], [5, 190, 1.75, 100, 2], [285, -10, 3.2, 74, 2]]) B.monstera(c, f > 0 ? x : W - x, y * k, s * z, f > 0 ? t : -t, p.c[n]);
      B.giraffe(c, 850, H - 30 * k, 142 * z, -1); B.elephant(c, 180, H - 215 * k, 92 * z, "#9fb0bd", "#f2b9bf");
      B.face(c, 340, H - 125 * k, 82 * z, B.ANIMALS.monkey); B.face(c, 668, H - 125 * k, 84 * z, B.ANIMALS.tiger); B.face(c, W / 2, H - 165 * k, 100 * z, B.ANIMALS.lion);
      B.hill(c, W, H, H - 45 * k, 30 * k, p.c[1]); for (let i = 0; i < 16; i++) A.leaf(c, i * 68, H + 8, (95 + (i % 3) * 34) * z, -PI / 2 + ((i % 5) - 2) * 0.2, i % 2 ? p.c[0] : p.c[1], 0.26);
    },
  },
  {
    id: "sea", name: "Under the sea", font: "round", look: L({ headSize: 104 }), frame: "circle", safe: inset(165, 180, 380),
    palettes: [P("Ocean", "#17688c", "#ffffff", "#ffe27a", ["#ff8a5c", "#ffd24d", "#f27fa5", "#38b48f", "#f3dca8"]), P("Lagoon", "#d5f3f2", "#164f5e", "#d9552f", ["#ff8157", "#ffc842", "#8b6fd0", "#3aa68a", "#f6e2b3"]), P("Deep", "#152a55", "#f2faff", "#8fe3e0", ["#ff7d6b", "#ffcf5c", "#c58cf0", "#36a39a", "#5f6f9c"])],
    paint(c, { W, H, p, r, k, box }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, A.lighter(p.bg, 0.22), p.bg, A.darker(p.bg, 0.2))); for (let i = 0; i < 6; i++) A.poly(c, [[90 + i * 170, 0], [150 + i * 170, 0], [60 + i * 210 - 60, H], [-60 + i * 210 - 60, H]], "rgba(255,255,255,0.05)");
      B.waves(c, W, 0, 40 * k, 16, 170, A.lighter(p.bg, 0.5)); for (let i = 0; i < 40; i++) { const x = r() * W; const y = r() * H * 0.86; const s = 6 + r() * 15; if (x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h) continue; A.stroke(c, "rgba(255,255,255,0.55)", 2.6, () => c.arc(x, y, s, 0, PI * 2)); A.disc(c, x - s * 0.35, y - s * 0.35, s * 0.2, "rgba(255,255,255,0.7)"); }
      B.waves(c, W, H, H - 70 * k, 16 * k, 420, p.c[4]); for (const [x, h] of [[55, 260], [930, 300], [830, 170], [290, 130], [640, 120]]) B.seaweed(c, x, H - 40 * k, h * z, p.c[3]);
      B.octopus(c, W / 2 - 30, H - 175 * k, 105 * z, p.c[2]); B.fish(c, 205, H - 285 * k, 74 * z, p.c[0], p.c[1], -1); B.fish(c, 775, H - 260 * k, 84 * z, p.c[1], p.c[0]); B.fish(c, 90, 330 * k, 44 * z, p.c[1], p.c[2], -1); B.fish(c, 915, 420 * k, 46 * z, p.c[0], p.c[1]);
      B.shell(c, 210, H - 40 * k, 40 * z, "#ffd9cf", -0.2); B.shell(c, 725, H - 34 * k, 34 * z, "#fff1d6", 0.3); A.star(c, 345, H - 36 * k, 34 * z, p.c[0], 5, 0.5, 0.2);
    },
  },
  {
    id: "mermaid", name: "Mermaid", font: "script", look: L({ headSize: 126, headLine: 1.05, kickerSpacing: 4 }), frame: "circle", safe: inset(150, 250, 415, 0, 60),
    palettes: [P("Aqua", "#eefaf8", "#1f5560", "#b04a86", ["#54bcb4", "#8fd8cb", "#c79be6", "#f6b3cb", "#f0c766"], undefined, "#187a80"), P("Coral", "#fff3ee", "#5b3350", "#c74f63", ["#f28d82", "#f9bfae", "#8f8fdc", "#7ccac4", "#f0c766"], undefined, "#b8476a"), P("Violet", "#f4effd", "#432f70", "#b34f9f", ["#8f78dc", "#bdaaf0", "#5fc6cd", "#f3a9cf", "#f0c766"], undefined, "#6a49b0")],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[1], 0.35))); const s = 50; for (let j = 4; j >= 0; j--) for (let i = -1; i < W / s + 1; i++) { const x = i * s * 2 * 0.5 * 2 + (j % 2) * s; if (x > W + s) break; A.disc(c, x, (j * 38 - 12) * k, s, A.mix(p.c[(i + j) % 3 === 0 ? 1 : (i + j) % 3 === 1 ? 0 : 2], "#ffffff", 0.1 + j * 0.06)); A.stroke(c, "rgba(255,255,255,0.75)", 3, () => c.arc(x, (j * 38 - 12) * k, s - 2, 0.1, PI - 0.1)); }
      for (const [x, y, r] of [[80, 330, 13], [110, 300, 8], [915, 360, 15], [890, 320, 8], [60, 700, 10], [940, 720, 12]]) A.disc(c, x, y * k, r, "rgba(255,255,255,0.9)");
      B.waves(c, W, H, H - 135 * k, 18 * k, 260, A.alpha(p.c[1], 0.6)); B.mermaidTail(c, W / 2 - 20, H - 45 * k, 158 * z, p.c[0], p.c[2]); B.waves(c, W, H, H - 78 * k, 16 * k, 230, p.c[1], 60); B.waves(c, W, H, H - 38 * k, 12 * k, 200, A.lighter(p.c[1], 0.45));
      B.shell(c, 160, H - 165 * k, 72 * z, p.c[3], -0.25); B.shell(c, 850, H - 160 * k, 78 * z, p.c[3], 0.25); A.star(c, 285, H - 130 * k, 46 * z, p.c[4], 5, 0.5, 0.3); A.star(c, 725, H - 128 * k, 38 * z, p.c[4], 5, 0.5, 0.9);
      for (const [x, y] of [[245, 60], [268, 82], [225, 88], [760, 62], [785, 86]]) A.disc(c, x, H - y * k, 12 * z, A.shine(c, x - 4, H - y * k - 4, 16 * z, "#ffffff", "#e8d9e6"));
    },
  },
  {
    id: "princess", name: "Fairy-tale castle", font: "script", look: L({ headSize: 126, headLine: 1.05, kickerSpacing: 4 }), frame: "arch", safe: inset(150, 185, 465, 0, 15),
    palettes: [P("Pink", "#fdeef4", "#5f3052", "#c8478a", ["#fbd9e8", "#d873ad", "#f4c860", "#ffffff", "#c9a5e6"], undefined, "#b33d7c"), P("Blue", "#ebf3fd", "#2d3f6d", "#4a6fc4", ["#dbe6fa", "#6f8fe0", "#f4c860", "#ffffff", "#b7a5ec"], undefined, "#3f5fb5"), P("Midnight", "#251f4e", "#fff2fb", "#f4c860", ["#8d86cf", "#5b4fa8", "#f4c860", "#4a4286", "#c79bea"], undefined, "#ffd98a")],
    paint(c, { W, H, p, r, k, box }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[4], 0.35))); A.glow(c, W / 2, H - 250 * k, 480, p.c[2], 0.28); for (let i = 0; i < 50; i++) { const x = r() * W; const y = r() * H; if (x > box.x && x < box.x + box.w && y > box.y) continue; A.sparkle(c, x, y, 6 + r() * 13, i % 2 ? p.c[2] : p.c[4]); }
      B.crown(c, W / 2, 105 * k, 58 * z, p.c[2], p.c[1]); B.castle(c, W / 2, H - 70 * k, 196 * z, p.c[0], p.c[1], p.c[2]); B.hill(c, W, H, H - 62 * k, 55 * k, A.mix(p.c[4], p.c[3], 0.45));
      for (const [x, y, s] of [[70, 45, 140], [215, 20, 130], [790, 20, 135], [935, 48, 140]]) A.cloud(c, x, H - y * k, s * z, p.c[3]);
    },
  },
  {
    id: "hero", name: "Superhero", font: "clean", look: L({ headSize: 104, headUpper: true, headLine: 1.05 }), frame: "circle", behind: () => "#ffffff", safe: inset(200, 260, 260, 0, 0),
    palettes: [P("Red & blue", "#d92b35", "#1c2560", "#d92b35", ["#f04a3e", "#ffd12e", "#2447a8", "#1c2560"]), P("Blue", "#1f6fd0", "#152457", "#e0402f", ["#3b8cec", "#ffd12e", "#e0402f", "#152457"]), P("Purple", "#6a34b8", "#2f1660", "#d6348b", ["#8650d6", "#a9f04a", "#ff5aa8", "#2f1660"]), P("Green", "#1f9a55", "#123f2a", "#c8372f", ["#35b86c", "#ffe04a", "#e0402f", "#123f2a"])],
    paint(c, { W, H, p, k }) {
      fill(c, W, H, p.bg); rays(c, W / 2, H / 2, H, 18, p.c[0]); for (let j = 0; j < 15; j++) for (let i = 0; i < 26; i++) for (const f of [0, 1]) A.disc(c, i * 42 + (j % 2) * 21, f ? H - j * 21 : j * 21, Math.max(0, 10 - j * 0.72), A.alpha(p.c[1], 0.75));
      const burst = (g: number, col: string) => { const n = 26; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i * PI) / n; const q = i % 2 ? 0.87 : 1; const f = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.55); c.lineTo(W / 2 + f(Math.cos(a)) * (455 + g) * q, H / 2 + f(Math.sin(a)) * (H / 2 - 118 * k + g) * q); } c.closePath(); c.fillStyle = col; c.fill(); }; burst(26, p.c[3]); burst(12, p.c[1]); burst(-8, "#ffffff");
      const bolt = (x: number, y: number, s: number, t: number) => A.at(c, x, y, t, s, () => { const q = [[0.15, -1], [-0.55, 0.15], [-0.08, 0.15], [-0.25, 1], [0.6, -0.25], [0.1, -0.25], [0.42, -1]]; c.beginPath(); q.forEach(([a, b]) => c.lineTo(a, b)); c.closePath(); c.fillStyle = p.c[1]; c.fill(); c.strokeStyle = p.c[3]; c.lineWidth = 0.09; c.lineJoin = "round"; c.stroke(); }); bolt(110, 130 * k, 92, -0.3); bolt(895, H - 130 * k, 98, -0.2);
      for (const [x, y, s] of [[890, 120, 62], [112, H / k - 120, 62]]) { A.star(c, x, y * k, s + 9, p.c[3]); A.star(c, x, y * k, s, p.c[2]); A.star(c, x, y * k, s * 0.55, "#ffffff"); }
    },
  },
  {
    id: "football", name: "Football", font: "clean", look: L({ headSize: 102, headUpper: true, headLine: 1.06 }), frame: "circle", safe: inset(150, 230, 330),
    palettes: [P("Pitch", "#237a3c", "#ffffff", "#ffe15c", ["#2a8646", "#ffffff", "#ffe15c", "#e5484d"]), P("Night match", "#143a2b", "#f3fff6", "#8fe36a", ["#1a4735", "#dff5e4", "#8fe36a", "#f2b632"]), P("Blue", "#1f5fae", "#ffffff", "#ffd84a", ["#2a6dc0", "#ffffff", "#ffd84a", "#ff6b57"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); const n = 9; for (let i = 0; i < n; i += 2) { c.fillStyle = p.c[0]; c.fillRect(0, (i * H) / n, W, H / n); } const l = A.alpha(p.c[1], 0.5);
      A.stroke(c, l, 7, () => { c.rect(46, 46, W - 92, H - 92); c.moveTo(290, 46); c.lineTo(290, 170 * k); c.lineTo(710, 170 * k); c.lineTo(710, 46); }); A.stroke(c, l, 7, () => c.arc(W / 2, H - 46, 250 * k, PI, 0)); for (const [x, y, a] of [[46, 46, 0], [W - 46, 46, PI / 2], [W - 46, H - 46, PI], [46, H - 46, -PI / 2]]) A.stroke(c, l, 7, () => c.arc(x, y, 34, a, a + PI / 2));
      A.bunting(c, -10, 10, W + 10, 10, 62 * k, [p.c[2], p.c[1], p.c[3]], 14); A.oval(c, W / 2, H - 62 * k, 120 * z, 15 * z, "rgba(0,0,0,0.25)"); B.football(c, W / 2, H - 172 * k, 112 * z, 0.3); B.trophy(c, 185, H - 62 * k, 108 * z, "#e8b93f"); B.trophy(c, 815, H - 62 * k, 108 * z, "#e8b93f");
    },
  },
  {
    id: "cricket", name: "Cricket", font: "clean", look: L({ headSize: 100, headLine: 1.08 }), frame: "circle", safe: inset(145, 210, 410),
    palettes: [P("Morning", "#e4f3fb", "#1e3f63", "#c23a2c", ["#6fb35a", "#4f9546", "#f08a2c", "#2a6fc0", "#ffd24a"]), P("Day-night", "#14264d", "#f5f9ff", "#ffc94a", ["#3f8a55", "#2f6f46", "#4aa3f0", "#f0562f", "#ffc94a"]), P("Saffron", "#fff1de", "#4a2c18", "#d4541c", ["#7ab35a", "#5a9648", "#f08a2c", "#2a6fc0", "#ffd24a"])],
    paint(c, { W, H, p, k, r }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, A.lighter(p.bg, 0.25))); if (p.bg < "#7") { A.starField(c, W, H * 0.6, 60, r); for (const x of [60, 940]) { A.glow(c, x, H - 470 * k, 260, "#fff7d8", 0.5); c.fillStyle = "#93a3c4"; c.fillRect(x - 5, H - 470 * k, 10, 300 * k); for (let i = 0; i < 6; i++) A.disc(c, x - 26 + (i % 3) * 26, H - 480 * k + Math.floor(i / 3) * 24, 10, "#fffbe6"); } }
      A.bunting(c, -10, 8, W + 10, 8, 74 * k, [p.c[2], "#ffffff", p.c[0], p.c[3]], 13); c.fillStyle = A.mix(p.bg, p.c[3], 0.35); c.fillRect(0, H - 235 * k, W, 60 * k); const crowd = A.rng(5); for (let i = 0; i < 190; i++) A.disc(c, crowd() * W, H - (180 + crowd() * 52) * k, 8, [p.c[2], p.c[3], p.c[4], "#ffffff", "#e0567a"][i % 5]);
      c.fillStyle = p.c[1]; c.fillRect(0, H - 180 * k, W, 180 * k); A.oval(c, W / 2, H - 20 * k, 640, 120 * k, p.c[0]); A.poly(c, [[380, H - 122 * k], [620, H - 122 * k], [740, H], [260, H]], "#dcc38c"); A.stroke(c, "#ffffff", 5, () => { c.moveTo(345, H - 52 * k); c.lineTo(655, H - 52 * k); }); B.cricket(c, W / 2 - 20, H - 52 * k, 200 * z);
    },
  },
  {
    id: "basketball", name: "Basketball", font: "clean", look: L({ headSize: 108, headUpper: true, headLine: 1.04 }), frame: "circle", safe: inset(140, 330, 190, 30),
    palettes: [P("Court", "#fff1df", "#3a2114", "#d2561a", ["#f2a65a", "#e8761f", "#2a2f45"]), P("Night", "#1d2133", "#fff3e4", "#ff9a3c", ["#343a55", "#ff9a3c", "#6fb6ff"]), P("Purple & gold", "#4b2a86", "#fff6df", "#ffc72c", ["#5d38a2", "#ffc72c", "#ffffff"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); const l = A.alpha(p.c[1], 0.32); A.stroke(c, l, 8, () => { c.moveTo(0, H - 90 * k); c.lineTo(W, H - 90 * k); }); A.stroke(c, l, 8, () => c.arc(W / 2, H - 90 * k, 78 * k, PI, 0)); A.stroke(c, l, 8, () => { c.rect(320, H - 90 * k, 360, 200); }); for (const x of [-30, W + 30]) A.stroke(c, l, 8, () => c.arc(x, H * 0.45, 210, 0, PI * 2));
      B.basketball(c, W / 2, 112 * k, 172 * z + 20, 0.35); for (const d of [-1, 1]) for (const v of [0, 1, 2]) A.stroke(c, A.alpha(p.c[1], 0.7), 8, () => { c.moveTo(W / 2 + d * (230 + v * 14), (50 + v * 62) * k); c.lineTo(W / 2 + d * (320 + v * 26), (36 + v * 66) * k); }); for (const [x, y] of [[110, 300], [890, 300], [95, H / k - 60], [905, H / k - 60]]) A.star(c, x, y * k, 26, p.c[1]);
    },
  },
  {
    id: "racing", name: "Racing cars", font: "clean", look: L({ headSize: 104, headUpper: true, headLine: 1.05 }), frame: "rounded", safe: inset(140, 200, 390),
    palettes: [P("Red", "#fdf3e6", "#26262e", "#d62f2f", ["#d62f2f", "#ffc83a", "#2a6fc0", "#3a3c46"]), P("Blue", "#e6f1fb", "#1c2b4a", "#1f63b8", ["#1f63b8", "#ffc83a", "#e2453a", "#34384a"]), P("Night", "#1f222c", "#ffffff", "#ffc83a", ["#e2453a", "#ffc83a", "#39a0e8", "#0f1016"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); const chk = (y: number, h: number) => B.checks(c, 0, y, W, h, 22, "#ffffff", "#1d1e26"); chk(0, 92); c.fillStyle = p.c[0]; c.fillRect(0, 92, W, 12);
      A.cloud(c, 130, 190 * k + 20, 60, A.alpha("#ffffff", 0.35)); c.fillStyle = p.c[3]; c.fillRect(0, H - 262 * k, W, 262 * k); for (const y of [262, 14]) for (let i = 0; i < 20; i++) { c.fillStyle = i % 2 ? "#ffffff" : p.c[0]; c.fillRect(i * 50, H - y * k, 50, 14 * k + 2); } for (let i = 0; i < 7; i++) { c.fillStyle = "rgba(255,255,255,0.75)"; c.fillRect(30 + i * 150, H - 135 * k, 84, 9); }
      B.raceCar(c, 640, H - 148 * k, 152 * z, p.c[0], "#ffffff", "7", -1); B.raceCar(c, 290, H - 26 * k, 150 * z, p.c[2], p.c[1], "3", -1); for (const [x, y] of [[395, 200], [365, 176], [405, 160], [70, 74], [45, 52], [78, 34]]) A.oval(c, x, H - y * k, 18, 9, "rgba(255,255,255,0.45)");
      for (const d of [-1, 1]) A.at(c, W / 2 + d * 395, 175 * k + 40, d * 0.25, 1, () => { A.stroke(c, "#8b8f9c", 7, () => { c.moveTo(-d * 45, -60); c.lineTo(-d * 45, 85); }); c.save(); c.translate(d > 0 ? -45 : -47, -60); B.checks(c, 0, 0, 92, 62, 6, "#ffffff", "#1d1e26"); c.restore(); });
    },
  },
  {
    id: "farm", name: "Farmyard", font: "round", look: L({ headSize: 102 }), frame: "circle", safe: inset(140, 180, 440),
    palettes: [P("Sunny", "#e6f4fb", "#3f4a2a", "#c23f2e", ["#c8402f", "#fff6e4", "#8cbf5a", "#6ea548", "#ffcf4a"]), P("Harvest", "#fff1d2", "#54361d", "#b8421f", ["#b8452f", "#fff6e4", "#c9b04a", "#a9923a", "#f7b23a"]), P("Blossom", "#fdf0f3", "#4b3a3a", "#c14a62", ["#c65a5f", "#fff9ee", "#a3c776", "#83ad5a", "#ffd268"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, "#ffffff")); A.sun(c, 130, 115 * k, 56 * z, p.c[4], true); A.cloud(c, 850, 110 * k, 80 * z, "#ffffff"); A.cloud(c, 480, 78 * k, 62 * z, "#ffffff");
      B.hill(c, W, H, H - 215 * k, 110 * k, p.c[2]); B.barn(c, 720, H - 215 * k, 158 * z, p.c[0], p.c[1]); B.hill(c, W, H, H - 145 * k, 40 * k, p.c[3]); B.tractor(c, 270, H - 165 * k, 118 * z, "#3f8a55"); B.fence(c, W, H - 82 * k, 105 * z, "#fffaf0"); B.hill(c, W, H, H - 58 * k, 20 * k, A.darker(p.c[3], 0.1));
      B.face(c, 170, H - 82 * k, 74 * z, B.ANIMALS.cow); B.face(c, 385, H - 68 * k, 62 * z, B.ANIMALS.pig); B.face(c, 610, H - 74 * k, 62 * z, { col: "#fff3dc", inner: "#ffd9bd", ears: "side" }); B.face(c, 835, H - 72 * k, 66 * z, B.ANIMALS.dog);
    },
  },
  {
    id: "pirates", name: "Pirate treasure", font: "caps", look: L({ headSize: 84, headLine: 1.14 }), frame: "circle", behind: () => "#f3dfb3", safe: inset(190, 170, 440, 0, 45),
    palettes: [P("Sea", "#2a7f96", "#4a2c14", "#a5321f", ["#8a5230", "#fff4d8", "#b8322a", "#1f6680"]), P("Night", "#16233f", "#3f2715", "#9a2f1f", ["#6b4028", "#f3e6c4", "#b8322a", "#0f1a31"]), P("Lagoon", "#3fae9d", "#4a2c14", "#a5321f", ["#8a5230", "#fff4d8", "#c8402f", "#2f9486"])],
    paint(c, { W, H, p, r, k, box }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, A.lighter(p.bg, 0.15), p.bg)); for (let i = 0; i < 30; i++) { const x = r() * W; const y = r() * H; A.stroke(c, "rgba(255,255,255,0.22)", 4, () => { c.moveTo(x, y); c.quadraticCurveTo(x + 16, y - 11, x + 32, y); c.quadraticCurveTo(x + 48, y - 11, x + 64, y); }); }
      const m = 62; const x0 = box.x - m; const x1 = box.x + box.w + m; const y0 = box.y - 62 * k; const y1 = box.y + box.h + 50 * k; const q = A.rng(8); c.beginPath(); for (let i = 0; i <= 16; i++) c.lineTo(x0 + ((x1 - x0) * i) / 16, y0 + q() * 16); for (let i = 1; i <= 20; i++) c.lineTo(x1 - q() * 16, y0 + ((y1 - y0) * i) / 20); for (let i = 1; i <= 16; i++) c.lineTo(x1 - ((x1 - x0) * i) / 16, y1 - q() * 16); for (let i = 1; i <= 20; i++) c.lineTo(x0 + q() * 16, y1 - ((y1 - y0) * i) / 20); c.closePath(); c.fillStyle = A.shine(c, W / 2, (y0 + y1) / 2, H * 0.6, "#f9ebc6", "#dcb974"); c.save(); c.shadowColor = "rgba(0,0,0,0.35)"; c.shadowBlur = 20; c.fill(); c.restore();
      c.setLineDash([14, 13]); A.stroke(c, "rgba(150,50,30,0.75)", 5, () => { c.moveTo(x0 + 34, y1 - 40); c.bezierCurveTo(x0 + 26, y1 - 150, x0 + 62, y1 - 230, x0 + 36, y1 - 330); }); c.setLineDash([]); for (const d of [-1, 1]) A.stroke(c, "#a5321f", 9, () => { c.moveTo(x0 + 36 - 17, y1 - 356 - d * 17); c.lineTo(x0 + 36 + 17, y1 - 356 + d * 17); });
      B.waves(c, W, H, H - 135 * k, 20 * k, 250, p.c[3]); B.ship(c, W / 2 + 10, H - 82 * k, 168 * z, p.c[0], p.c[1], p.c[2]); B.waves(c, W, H, H - 82 * k, 20 * k, 220, A.lighter(p.bg, 0.12), 70); B.waves(c, W, H, H - 40 * k, 14 * k, 190, A.lighter(p.bg, 0.35)); B.palm(c, 895, H - 95 * k, 215 * z, -0.08, "#a9743f", "#3f9a5a"); A.oval(c, 890, H - 92 * k, 115 * z, 24 * k, "#f1d59a");
    },
  },
  {
    id: "butterflies", name: "Butterflies", font: "brush", look: L({ headSize: 100, headLine: 1.22 }), frame: "circle", safe: inset(180, 235, 305),
    palettes: [P("Garden", "#f7fbf2", "#3f4a5a", "#c0508f", ["#f28ab2", "#8f9bee", "#ffc65c", "#6fc7b8", "#7fae76"]), P("Lavender", "#f5f0fc", "#463566", "#8a55b8", ["#a98be0", "#d3a6e6", "#7fb0ee", "#f2a7c3", "#8fae8a"]), P("Monarch", "#fff6e6", "#47301f", "#c8571d", ["#f08a2c", "#f7b84a", "#d9562c", "#f3cf8a", "#8a9a5a"])],
    paint(c, { W, H, p, k, r }) {
      const z = small(k); fill(c, W, H, p.bg); for (const [x, y, s, n] of [[60, 60, 260, 0], [950, 90, 240, 1], [40, H / k - 40, 260, 3], [960, H / k - 60, 270, 2]]) A.wash(c, x, y * k, s, p.c[n], r, 0.055);
      const top: [number, number, number, number, number][] = [[120, 120, 92, -0.4, 0], [320, 82, 54, 0.3, 2], [520, 130, 62, -0.12, 1], [715, 74, 50, 0.35, 3], [885, 145, 88, 0.45, 1], [75, 330, 50, 0.2, 3], [935, 370, 46, -0.3, 2], [62, 620, 36, 0.5, 1], [945, 660, 38, -0.5, 0]]; for (const [x, y, s, t, n] of top) B.butterfly(c, x, y * k, s * z, t, p.c[n], p.c[(n + 1) % 4]);
      for (let i = 0; i < 22; i++) A.leaf(c, i * 48, H + 8, (80 + r() * 90) * z, -PI / 2 + (r() - 0.5) * 0.7, p.c[4], 0.12); for (let i = 0; i < 11; i++) { const x = 30 + i * 95; const y = H - (56 + (i % 3) * 40) * k; A.stroke(c, p.c[4], 5, () => { c.moveTo(x, H + 5); c.lineTo(x, y); }); (i % 2 ? A.daisy : A.blossom)(c, x, y, 40 * z, p.c[i % 4], "#fff0b8"); }
      B.butterfly(c, 190, H - 235 * k, 66 * z, 0.45, p.c[2], p.c[0]); B.butterfly(c, 800, H - 228 * k, 72 * z, -0.4, p.c[0], p.c[2]);
    },
  },
  {
    id: "candy", name: "Ice cream & sweets", font: "brush", look: L({ headSize: 102, headLine: 1.2 }), frame: "circle", safe: inset(145, 230, 450, 20, 45),
    palettes: [P("Strawberry", "#fff2f5", "#6b2f4a", "#d9487e", ["#f79ab8", "#fff0c9", "#9adbc6", "#c39bea", "#ffcf5c"]), P("Mint", "#ecfaf5", "#2c5a50", "#d2567f", ["#8edac0", "#fff0c9", "#f7a3bb", "#a9b8f2", "#ffd05c"]), P("Chocolate", "#fff4e6", "#5a3220", "#c2552e", ["#9a6244", "#ffe3b8", "#f59fae", "#8fcfc0", "#ffc64a"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); for (let i = 0; i < 10; i += 2) { c.fillStyle = A.alpha(p.c[0], 0.13); c.fillRect(i * 100, 0, 100, H); }
      c.fillStyle = p.c[0]; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, 70 * k); const n = 10; for (let i = 0; i < n; i++) { const x = W - (i * W) / n; const w = W / n; const d = [70, 120, 60, 95, 140, 75, 110, 60, 130, 80][i] * k; c.lineTo(x, 70 * k); c.lineTo(x, 60 * k + d); c.arc(x - w * 0.3, 60 * k + d, w * 0.3, 0, PI); c.lineTo(x - w * 0.6, 95 * k); c.arc(x - w * 0.8, 95 * k, w * 0.2, 0, PI, true); } c.lineTo(0, 0); c.fill(); for (let i = 0; i < 34; i++) A.at(c, (i * 137) % W, ((i * 53) % 78) * k + 8, i, 1, () => { A.roundRect(c, -11, -3.5, 22, 7, 3.5); c.fillStyle = [p.c[1], p.c[2], p.c[3], p.c[4]][i % 4]; c.fill(); });
      B.lollipop(c, 105, H - 270 * k, 66 * z, p.c[3], "#ffffff", -0.12); B.lollipop(c, 895, H - 280 * k, 70 * z, p.c[2], "#ffffff", 0.12); B.iceCream(c, 300, H - 30 * k, 148 * z, [p.c[0], p.c[1]], -0.08); B.iceCream(c, W / 2, H - 25 * k, 158 * z, [p.c[2], p.c[0], p.c[1]]); B.iceCream(c, 700, H - 30 * k, 148 * z, [p.c[3], p.c[2]], 0.08);
      for (const [x, y, t, m] of [[190, 60, 0.4, 4], [405, 40, -0.3, 0], [600, 42, 0.3, 3], [805, 60, -0.4, 4]]) B.candy(c, x, H - y * k, 32 * z, t, p.c[m]);
    },
  },
  {
    id: "art", name: "Paint & play", font: "round", look: L({ headSize: 106 }), frame: "circle", safe: inset(165, 250, 320),
    palettes: [P("Rainbow", "#ffffff", "#2f2f42", "#e2457a", ["#f0565a", "#ffbe2e", "#3aa7e0", "#5cbf7a", "#9a63d6"]), P("Pastel", "#fffaf2", "#4a4358", "#d2608f", ["#f7a1b5", "#ffd98a", "#9ccdf0", "#a9dcb4", "#c6aeec"]), P("Blackboard", "#26313a", "#fdfdf4", "#ffd25c", ["#ff7a70", "#ffd25c", "#66c2f2", "#7fd89a", "#c79bf2"])],
    paint(c, { W, H, p, r, k }) {
      const z = small(k); fill(c, W, H, p.bg); for (const [x, y, s, n] of [[100, 95, 120, 0], [330, 45, 66, 1], [560, 85, 78, 3], [760, 40, 60, 4], [915, 120, 118, 2], [50, 380, 48, 4], [955, 430, 46, 0], [60, H / k - 330, 52, 3], [945, H / k - 330, 58, 1]]) B.splat(c, x, y * k, s * z, p.c[n], r);
      const n = 11; for (let i = 0; i < n; i++) B.pencil(c, 50 + i * 90, H - (60 + Math.sin((i / (n - 1)) * PI) * 45) * k, 128 * z, PI + ((i % 3) - 1) * 0.04, p.c[i % 5]);
    },
  },
  {
    id: "gaming", name: "Game on", font: "clean", look: L({ headSize: 104, headUpper: true, headLine: 1.05 }), frame: "rounded", safe: inset(150, 340, 220),
    palettes: [P("Neon", "#151331", "#f4f2ff", "#5ff0d8", ["#5ff0d8", "#ff5fa8", "#ffd84a", "#7a6bff"]), P("Arcade", "#0f1d3a", "#ffffff", "#ffd84a", ["#ff5a4f", "#ffd84a", "#45b8ff", "#6fe07a"]), P("Light", "#eef0ff", "#28265a", "#d6348b", ["#6a5cf0", "#f0569a", "#ffb52e", "#22b8a0"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); c.strokeStyle = A.alpha(p.c[3], 0.22); c.lineWidth = 2; for (let x = 0; x <= W; x += 50) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y <= H; y += 50) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      const pix = (rows: string[], x: number, y: number, s: number, col: string) => { c.fillStyle = col; rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === "#") c.fillRect(x + i * s, y + j * s, s + 0.5, s + 0.5); })); }; const inv = ["..#.....#..", "...#...#...", "..#######..", ".##.###.##.", "###########", "#.#######.#", "#.#.....#.#", "...##.##..."]; const hrt = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];
      B.controller(c, W / 2, 175 * k, 135 * z, -0.06, p.c[3], [p.c[0], p.c[1], p.c[2], "#ffffff"]); pix(inv, 85, 95 * k, 14 * z, p.c[0]); pix(inv, 770, 95 * k, 14 * z, p.c[1]); for (let i = 0; i < 3; i++) pix(hrt, 95 + i * 88, H - 130 * k, 10 * z, i < 2 ? "#ff4f6a" : A.alpha("#ff4f6a", 0.35)); for (let i = 0; i < 9; i++) { A.disc(c, 420 + i * 34, H - 98 * k, 7, p.c[2]); } c.beginPath(); c.moveTo(790, H - 98 * k); c.arc(790, H - 98 * k, 40 * z, 0.6 + PI, PI - 0.6 + PI + PI); c.closePath(); c.fillStyle = p.c[2]; c.fill(); pix(inv, 850, H - 135 * k, 8 * z, p.c[1]);
      const m = 34; c.fillStyle = p.c[0]; for (const [x, y] of [[m, m], [W - m, m], [m, H - m], [W - m, H - m]]) { const dx = x < W / 2 ? 1 : -1; const dy = y < H / 2 ? 1 : -1; c.fillRect(Math.min(x, x + dx * 90), y - 5, 90, 10); c.fillRect(x - 5, Math.min(y, y + dy * 90), 10, 90); }
    },
  },
  {
    id: "digger", name: "Diggers at work", font: "clean", look: L({ headSize: 100, headUpper: true, headLine: 1.06 }), frame: "rounded", safe: inset(140, 185, 430, 0, 45),
    palettes: [P("Yellow", "#ffd23f", "#26262b", "#b8401c", ["#f29a1f", "#26262b", "#b98a5a", "#ffffff"]), P("Sky", "#dff0fa", "#24344a", "#d9621c", ["#ffb52e", "#26262b", "#c49a6a", "#ffffff"]), P("Orange", "#fff0df", "#3a2a20", "#cf4f16", ["#f57f20", "#2f2f36", "#c08f5e", "#ffffff"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); const tape = (y: number, h: number) => { c.save(); c.beginPath(); c.rect(0, y, W, h); c.clip(); c.fillStyle = p.c[1]; c.fillRect(0, y, W, h); for (let x = -80; x < W + 80; x += 84) A.poly(c, [[x, y + h], [x + 42, y + h], [x + 42 + h, y], [x + h, y]], p.bg === "#ffd23f" ? "#ffd23f" : p.c[0]); c.restore(); }; tape(34, 58);
      B.hill(c, W, H, H - 105 * k, 40 * k, p.c[2]); A.poly(c, [[60, H - 110 * k], [165, H - 235 * k], [235, H - 215 * k], [345, H - 105 * k]], A.darker(p.c[2], 0.12)); B.digger(c, 610, H - 112 * k, 182 * z, p.c[0]); for (const [x, s] of [[850, 92], [935, 76]]) B.cone(c, x, H - 98 * k, s * z); for (const [x, y, r] of [[420, 62, 17], [250, 48, 13], [720, 52, 15], [120, 60, 12]]) A.oval(c, x, H - (y + 18) * k, r, r * 0.7, A.darker(p.c[2], 0.25)); tape(H - 46, 46);
    },
  },
  {
    id: "pets", name: "Paws & friends", font: "round", look: L({ headSize: 102 }), frame: "circle", safe: inset(145, 190, 380),
    palettes: [P("Cream", "#fdf4e7", "#54402f", "#d26a3a", ["#f0c9a0", "#d26a3a", "#7fb0a8", "#e58f8f"]), P("Blue", "#e8f2fa", "#2c4560", "#d9674a", ["#bcd6ea", "#4a8fc0", "#f2b45c", "#e58f8f"]), P("Pink", "#fdeef0", "#5a3340", "#c94c6e", ["#f6cbd3", "#c94c6e", "#8fb9a8", "#f0b85c"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, p.bg); for (let i = 0; i < 24; i++) { const x = 60 + (i % 6) * 178 + (Math.floor(i / 6) % 2) * 80; const y = [70, 330, 700, 1010][Math.floor(i / 6)] * (H / 1400); if (i >= 6 && x > 120 && x < 880) continue; B.paw(c, x, y, 34, p.c[0], (i % 5) * 0.25 - 0.5); }
      A.oval(c, W / 2, H + 60 * k, 720, 185 * k, p.c[2]); B.face(c, 150, H - 145 * k, 78 * z, B.ANIMALS.rabbit); B.face(c, 850, H - 140 * k, 82 * z, B.ANIMALS.panda); B.face(c, 385, H - 155 * k, 108 * z, B.ANIMALS.dog); B.face(c, 630, H - 150 * k, 104 * z, B.ANIMALS.cat);
      A.at(c, W / 2, H - 38 * k, 0, 62 * z, () => { for (const [x, y] of [[-0.8, -0.2], [-0.8, 0.2], [0.8, -0.2], [0.8, 0.2]]) A.disc(c, x, y, 0.26, "#fffaf0"); c.fillStyle = "#fffaf0"; c.fillRect(-0.8, -0.2, 1.6, 0.4); });
    },
  },
  {
    id: "circus", name: "Big top", font: "caps", look: L({ headSize: 84, headLine: 1.14 }), frame: "circle", behind: () => "#fff8e6", safe: inset(200, 390, 190),
    palettes: [P("Red", "#c8342f", "#4a1c1c", "#c8342f", ["#fff1d6", "#f4b93a", "#2a7f96"]), P("Blue", "#2a5fae", "#1c2b52", "#c8342f", ["#fff6e2", "#f4b93a", "#d9402f"]), P("Teal", "#1f8a86", "#163f44", "#c8502a", ["#fff6e2", "#f7c04a", "#e0567a"])],
    paint(c, { W, H, p, k, box }) {
      const z = small(k); fill(c, W, H, p.c[0]); rays(c, W / 2, H * 0.6, H * 1.2, 16, A.alpha(p.c[1], 0.32)); sheet(c, box, "#fff8e6", 52, 30, p.c[1], k); const top = 40 * k; const y = 255 * k; const n = 9;
      for (let i = 0; i < n; i++) { const x0 = 40 + ((W - 80) * i) / n; const x1 = 40 + ((W - 80) * (i + 1)) / n; const col = i % 2 ? p.c[0] : p.bg; c.beginPath(); c.moveTo(W / 2, top); c.quadraticCurveTo((x0 + W / 2) / 2, y - 90 * k, x0, y); c.lineTo(x1, y); c.quadraticCurveTo((x1 + W / 2) / 2, y - 90 * k, W / 2, top); c.fillStyle = col; c.fill(); c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.lineTo(x1, y + 26 * k); c.arc((x0 + x1) / 2, y + 26 * k, (x1 - x0) / 2, 0, PI); c.closePath(); c.fillStyle = i % 2 ? p.bg : p.c[0]; c.fill(); } c.fillStyle = p.c[1]; c.fillRect(40, y - 5, W - 80, 10); A.poly(c, [[W / 2, top - 34 * k], [W / 2 + 70, top - 16 * k], [W / 2, top + 4]], p.c[2]);
      B.elephant(c, 160, H - 105 * k, 78 * z, "#a9b6c4", "#f2b9bf"); B.face(c, 845, H - 98 * k, 74 * z, B.ANIMALS.lion); for (const [x, m] of [[330, 2], [420, 1], [580, 0], [670, 2]]) A.disc(c, x, H - 52 * k, 26 * z, [p.bg, p.c[1], p.c[2]][m]);
    },
  },
  {
    id: "pilot", name: "Up in the air", font: "round", look: L({ headSize: 104 }), frame: "circle", safe: inset(150, 310, 345),
    palettes: [P("Sky", "#cfeafa", "#22456b", "#d9482f", ["#ffffff", "#e2523f", "#f7c04a", "#5aa5d8"]), P("Sunset", "#ffe0c9", "#573046", "#c8423f", ["#fff6ee", "#3f7fb5", "#f7b23a", "#f39a7a"]), P("Mint", "#dbf3ea", "#24504a", "#d2562f", ["#ffffff", "#ee7a4a", "#f7c95a", "#62b59c"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, A.lighter(p.bg, 0.6))); for (const [x, y, s] of [[120, 95, 95], [470, 60, 62], [905, 300, 74], [70, 420, 60]]) A.cloud(c, x, y * k, s * z, p.c[0]);
      c.setLineDash([6, 18]); A.stroke(c, A.alpha(p.ink, 0.4), 6, () => { c.moveTo(-10, 290 * k); c.bezierCurveTo(260, 330 * k, 330, 90 * k, 480, 130 * k); c.bezierCurveTo(600, 170 * k, 470, 290 * k, 420, 210 * k); c.bezierCurveTo(400, 130 * k, 560, 130 * k, 640, 160 * k); }); c.setLineDash([]); B.plane(c, 760, 165 * k, 132 * z, -0.16, p.c[1], "#ffffff");
      const bal = (x: number, y: number, s: number, a: string, b: string) => A.at(c, x, y, 0, s, () => { A.stroke(c, "#7a5a3a", 0.03, () => { c.moveTo(-0.55, 0.75); c.lineTo(-0.2, 1.35); c.moveTo(0.55, 0.75); c.lineTo(0.2, 1.35); }); A.disc(c, 0, 0, 1, a); for (const q of [0.62, 0.2]) A.oval(c, 0, 0, q, 1, q > 0.5 ? b : a); A.poly(c, [[-0.8, 0.6], [0.8, 0.6], [0.3, 1.05], [-0.3, 1.05]], a); c.fillStyle = "#b9824a"; c.fillRect(-0.22, 1.32, 0.44, 0.32); }); bal(150, H - 260 * k, 78 * z, p.c[2], p.c[1]); bal(865, H - 285 * k, 64 * z, p.c[3], p.c[0]); B.plane(c, 480, H - 150 * k, 60 * z, 0.05, p.c[2], "#ffffff");
      for (const [x, y, s] of [[40, 40, 170], [230, 10, 170], [430, 30, 160], [620, 8, 170], [800, 28, 170], [975, 45, 150]]) A.cloud(c, x, H - y * k, s * z, p.c[0]);
    },
  },
  {
    id: "camping", name: "Camp-out", font: "round", look: L({ headSize: 102 }), frame: "circle", safe: inset(145, 170, 480),
    palettes: [P("Night", "#17264a", "#fff6e2", "#ffc765", ["#24406b", "#1d4a4a", "#e2663a", "#ffd98a"]), P("Dusk", "#4a2f5f", "#fff1e4", "#ffb870", ["#6f4a7a", "#3a3f5f", "#ef7a4a", "#ffd98a"]), P("Forest", "#143a34", "#f7f5e2", "#f4c25a", ["#1f544a", "#0f2c28", "#e58a3a", "#ffe09a"])],
    paint(c, { W, H, p, r, k, box }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, A.darker(p.bg, 0.25), p.bg, A.lighter(p.bg, 0.2))); A.starField(c, W, H * 0.75, 170, r, "#ffffff", box); A.disc(c, 860, 110 * k, 48 * z, p.c[3]); A.disc(c, 838, 98 * k, 44 * z, A.darker(p.bg, 0.2));
      B.hill(c, W, H, H - 250 * k, 130 * k, p.c[0]); for (const [x, h] of [[40, 340], [140, 260], [230, 200], [775, 210], [865, 290], [965, 370]]) A.pine(c, x, H - 90 * k, h * z, p.c[1]); B.hill(c, W, H, H - 110 * k, 30 * k, A.darker(p.c[1], 0.15)); B.tent(c, 335, H - 95 * k, 172 * z, p.c[2]); B.campfire(c, 640, H - 70 * k, 92 * z);
      for (const [x, t] of [[545, 0.35], [735, -0.35]]) A.at(c, x, H - 105 * k, t, z, () => { A.stroke(c, "#8a5a34", 6, () => { c.moveTo(0, 60); c.lineTo(0, -50); }); A.roundRect(c, -13, -78, 26, 32, 9); c.fillStyle = "#fff8ec"; c.fill(); });
    },
  },
  {
    id: "movie", name: "Movie night", font: "clean", look: L({ headSize: 102, headUpper: true, headLine: 1.06 }), frame: "rounded", safe: inset(165, 290, 370),
    palettes: [P("Red", "#2a1216", "#fff3df", "#f7c04a", ["#b8262f", "#f7c04a", "#8a1a24"]), P("Blue", "#121a33", "#f4f6ff", "#f7c04a", ["#2a4fa0", "#f7c04a", "#1c3676"]), P("Cream", "#fff5e2", "#3a2420", "#c02f2f", ["#c8342f", "#e8a92f", "#a32428"])],
    paint(c, { W, H, p, k }) {
      const z = small(k); fill(c, W, H, A.shine(c, W / 2, H * 0.45, H * 0.7, A.lighter(p.bg, 0.12), p.bg)); for (const f of [1, -1]) { c.save(); if (f < 0) { c.translate(W, 0); c.scale(-1, 1); } for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(i * 34, 0); c.quadraticCurveTo(i * 34 + 6, H * 0.55, i * 22, H); c.lineTo(i * 22 + 30, H); c.quadraticCurveTo(i * 34 + 48, H * 0.55, i * 34 + 36, 0); c.fillStyle = i % 2 ? p.c[2] : p.c[0]; c.fill(); } c.restore(); }
      c.fillStyle = p.c[0]; c.fillRect(0, 0, W, 50 * k); scallop(c, W, 50 * k, 8, p.c[0]); A.stroke(c, p.c[1], 5, () => { for (let i = 0; i < 8; i++) { c.moveTo(i * 125 + 8, 58 * k); c.quadraticCurveTo(i * 125 + 62, 50 * k + 66, i * 125 + 117, 58 * k); } }); B.clapper(c, W / 2, 205 * k, 86 * z, -0.05); B.popcorn(c, 270, H - 50 * k, 158 * z, p.c[0]); B.popcorn(c, 740, H - 50 * k, 132 * z, p.c[0]);
      A.at(c, 505, H - 105 * k, -0.12, z, () => { A.roundRect(c, -92, -46, 184, 92, 10); c.fillStyle = p.c[1]; c.fill(); for (const y of [-30, -10, 10, 30]) for (const x of [-92, 92]) A.disc(c, x, y, 6, p.bg); A.star(c, 0, 0, 30, p.c[2]); A.stroke(c, p.c[2], 3, () => { c.rect(-72, -34, 144, 68); }); });
    },
  },
  {
    id: "number", name: "Number balloons", font: "round", look: L({ headSize: 100 }), frame: "circle", safe: inset(140, 470, 150),
    palettes: [P("Gold", "#fff8ec", "#3d3340", "#b8862a", ["#e2b04a", "#f6a8b8", "#f7d9a0", "#8fb7d9"]), P("Rose gold", "#fdf0ee", "#553039", "#b8566a", ["#d98f8a", "#f3c1bd", "#f7dcc4", "#c9a5c9"]), P("Silver & navy", "#1a2444", "#f3f6ff", "#c9d3ea", ["#b9c4dc", "#7f95cc", "#f2cf7a", "#5f78b8"]), P("Bright", "#eef8ff", "#24375f", "#e2456a", ["#f0566a", "#ffc23a", "#3fa8e4", "#6bc48a"])],
    paint(c, { W, H, p, r, k, box, num }) {
      const z = small(k); fill(c, W, H, A.down(c, 0, H, p.bg, A.mix(p.bg, p.c[2], 0.25))); A.confetti(c, W, H, p.c, 110, r, { x: box.x - 30, y: box.y - 10, w: box.w + 60, h: box.h + 20 });
      const wide = num.length > 2 ? 0.8 : 1; for (const [x, y, s, n] of [[95, 190, 74, 1], [205, 110, 62, 3], [905, 195, 76, 3], [790, 105, 60, 1], [160, 330, 52, 2], [850, 335, 54, 2]]) if (wide === 1 || x < 100 || x > 900) A.balloon(c, x, y * k + 8, s * z, p.c[n], { string: 1.6 });
      const s = 400 * k * wide; if (num) { c.font = `700 ${s}px "FJ Fredoka"`; c.textAlign = "center"; c.textBaseline = "alphabetic"; const y = 395 * k; c.lineJoin = "round"; c.strokeStyle = A.darker(p.c[0], 0.32); c.lineWidth = s * 0.085; c.strokeText(num, W / 2, y + s * 0.022); c.strokeStyle = p.c[0]; c.lineWidth = s * 0.07; c.strokeText(num, W / 2, y); c.fillStyle = A.gold(c, 330, 90 * k, 670, 420 * k, p.c[0]); c.fillText(num, W / 2, y); c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = s * 0.012; c.strokeText(num, W / 2 - s * 0.008, y - s * 0.012); }
      else { A.star(c, W / 2, 245 * k, 175 * z, A.darker(p.c[0], 0.25)); A.star(c, W / 2, 238 * k, 168 * z, A.gold(c, 330, 90 * k, 670, 400 * k, p.c[0])); }
    },
  },
  {
    id: "school", name: "Back to school", font: "round", look: L({ headSize: 100 }), frame: "rounded", safe: inset(150, 160, 340),
    palettes: [P("Blackboard", "#2c4a40", "#fbfdf4", "#ffd86a", ["#c08a52", "#e2523f", "#4a90d0", "#ffd86a"]), P("Notebook", "#fdfcf5", "#2f3f63", "#d2453f", ["#8fb3dc", "#e2523f", "#3f8ad0", "#f7bf3a"]), P("Slate", "#2f3642", "#ffffff", "#8fd3f2", ["#b98a5a", "#ef6b5a", "#5fb8a0", "#ffd05a"])],
    paint(c, { W, H, p, k, r }) {
      const z = small(k); fill(c, W, H, p.bg); if (p.name === "Notebook") { for (let y = 90; y < H; y += 46) { c.fillStyle = A.alpha(p.c[0], 0.38); c.fillRect(0, y, W, 2.5); } c.fillStyle = A.alpha(p.c[1], 0.5); c.fillRect(100, 0, 3, H); for (let y = 60; y < H; y += 120) A.disc(c, 48, y, 15, "#d9d6c8"); }
      else { for (let i = 0; i < 14; i++) A.stroke(c, "rgba(255,255,255,0.035)", 40 + r() * 50, () => { const y = r() * H; c.moveTo(r() * 300, y); c.quadraticCurveTo(W / 2, y + 80, W - r() * 300, y - 40); }); c.strokeStyle = p.c[0]; c.lineWidth = 58; c.strokeRect(0, 0, W, H); const chalk = "rgba(255,255,255,0.4)"; c.font = `400 ${54 * z}px "FJ Fredoka"`; c.textAlign = "center"; c.fillStyle = chalk; for (const [t, x, y] of [["A b c", 170, 125], ["1 2 3", 830, 125], ["2+2=4", 850, 330 + H / k - 1100], ["★", 150, 330 + H / k - 1100]] as [string, number, number][]) c.fillText(t, x, y * k); }
      B.books(c, 270, H - 50 * k, 165 * z, [p.c[2], p.c[3], p.c[1]]); B.apple(c, 262, H - 235 * k, 62 * z, "#d93a35"); B.pencil(c, 600, H - 135 * k, 125 * z, 1.25, p.c[3]); B.pencil(c, 780, H - 170 * k, 125 * z, 0.35, p.c[1]); B.pencil(c, 860, H - 165 * k, 118 * z, -0.15, p.c[2]);
    },
  },
];
