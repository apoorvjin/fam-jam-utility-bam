// What every card design is made of, and the helpers they share.
import * as A from "./art";
import type { Ctx, Rng } from "./art";
import type { Box, Look } from "./layout";
import type { FontId, FrameShape } from "./model";

/** bg: paper; ink: main text; soft: quieter text; accent: small headings; c: colours for the drawings. */
export type Palette = { name: string; bg: string; ink: string; soft: string; accent: string; head?: string; c: string[] };
export type Scene = { W: number; H: number; p: Palette; r: Rng; box: Box; /** 1 on a card, smaller on a square one. */ k: number; /** A number in the main line ("50"), or "". */ num: string; /** First letters of the names, for monograms. */ initials: string[] };
export type Design = {
  id: string;
  name: string;
  font: Exclude<FontId, "design">;
  look: Look;
  frame: Exclude<FrameShape, "design">;
  palettes: Palette[];
  /** The colour behind the words, when it isn't the paper colour. */
  behind?: (p: Palette) => string;
  /** Metallic main line. */
  metal?: boolean;
  safe: (W: number, H: number, k: number) => Box;
  paint: (c: Ctx, s: Scene) => void;
};

export const P = (name: string, bg: string, ink: string, accent: string, c: string[], soft = A.mix(ink, bg, 0.25), head?: string): Palette => ({ name, bg, ink, accent, c, soft, head });
export const L = (o: Partial<Look> = {}): Look => ({ headSize: 100, headLine: 1.12, headUpper: false, headSpacing: 0, kickerUpper: true, kickerSpacing: 5, align: "middle", ...o });
export const SCRIPT = L({ headSize: 128, headLine: 1.05 });
/** Clear area for the words. Drawings shrink less than a square card does, so some designs need extra room there. */
export const inset = (x: number, top: number, bottom: number, sqTop = 0, sqBottom = 0) => (W: number, H: number, k: number): Box => { const a = top * k + (k < 1 ? sqTop : 0); const b = bottom * k + (k < 1 ? sqBottom : 0); return { x, y: a, w: W - x * 2, h: H - a - b }; };
export const fill = (c: Ctx, W: number, H: number, f: string | CanvasGradient) => { c.fillStyle = f; c.fillRect(0, 0, W, H); };
/** Drawings shrink a little less than the card does on a square. */
export const small = (k: number) => 0.5 + 0.5 * k;
/** A plain sheet behind the words, for busy backgrounds. */
export function sheet(c: Ctx, b: Box, col: string, pad = 44, r = 26, line?: string, k = 1) {
  c.save(); c.shadowColor = "rgba(0,0,0,0.22)"; c.shadowBlur = 24 * (c.getTransform().a || 1); A.roundRect(c, b.x - pad, b.y - pad * k, b.w + pad * 2, b.h + pad * 2 * k, r); c.fillStyle = col; c.fill(); c.restore();
  if (line) A.frame(c, b.x - pad + 16, b.y - pad * k + 16, b.w + pad * 2 - 32, b.h + pad * 2 * k - 32, line, 3, Math.max(0, r - 12));
}
export function rays(c: Ctx, x: number, y: number, R: number, n: number, col: string) { c.fillStyle = col; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; c.beginPath(); c.moveTo(x, y); c.arc(x, y, R, a, a + Math.PI / n); c.closePath(); c.fill(); } }
export function dots(c: Ctx, W: number, H: number, step: number, r: number, col: string) { for (let y = step / 2, j = 0; y < H + step; y += step, j++) for (let x = (j % 2) * (step / 2) + step / 4; x < W + step; x += step) A.disc(c, x, y, r, col); }
/** A row of half circles, like lace or icing. */
export function scallop(c: Ctx, W: number, y: number, n: number, col: string, up = false) { const w = W / n; c.fillStyle = col; for (let i = 0; i < n; i++) { c.beginPath(); c.arc((i + 0.5) * w, y, w / 2 + 0.6, up ? Math.PI : 0, up ? 0 : Math.PI); c.fill(); } }
export const isDark = (hex: string) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) * 2 + parseInt(hex.slice(5, 7), 16) * 0.4 < 380;
