// The colours a card is drawn in: the design's own, turned or changed by hand.
import { contrast, mix, turnHue } from "./art";
import type { Design, Palette } from "./designKit";
import type { Invite, OwnColours } from "./model";

export function paletteOf(i: Pick<Invite, "palette" | "colours" | "hue">, d: Design): Palette {
  const base = d.palettes[i.palette] ?? d.palettes[0];
  const own = i.colours ?? {};
  if (!i.hue && !Object.keys(own).length) return base;
  const t = (c: string) => turnHue(c, i.hue ?? 0);
  const bg = own.bg ?? t(base.bg);
  // Dark paper under a design made for light paper (or the other way round) needs the opposite words.
  const flip = !!own.bg && contrast(t(base.ink), bg) < 4.5;
  const clear = contrast("#ffffff", bg) > contrast("#1f1f26", bg) ? "#ffffff" : "#1f1f26";
  const ink = own.ink ?? (flip ? clear : t(base.ink));
  const strong = (c: string) => (flip && contrast(c, bg) < 4.5 ? mix(c, clear, 0.6) : c);
  return {
    name: base.name, bg, ink,
    accent: own.accent ?? strong(t(base.accent)),
    soft: own.bg || own.ink ? mix(ink, bg, 0.25) : t(base.soft),
    // Changing the words' colour changes the main line too, unless it has its own.
    head: own.head ?? (own.ink ? undefined : base.head && strong(t(base.head))),
    c: base.c.map((c, n) => own[`c${n}` as keyof OwnColours] ?? t(c)),
  };
}

export type ColourName = "red" | "orange" | "yellow" | "green" | "blue" | "purple" | "pink" | "light" | "dark";
export const COLOURS: { id: ColourName; label: string; swatch: string }[] = [
  { id: "red", label: "Red", swatch: "#c8322f" }, { id: "orange", label: "Orange & brown", swatch: "#e8822f" }, { id: "yellow", label: "Yellow & gold", swatch: "#f2c03a" },
  { id: "green", label: "Green", swatch: "#4a9a5a" }, { id: "blue", label: "Blue", swatch: "#3f7fc8" }, { id: "purple", label: "Purple", swatch: "#8a63c8" },
  { id: "pink", label: "Pink", swatch: "#ee86ab" }, { id: "light", label: "White & cream", swatch: "#faf5ea" }, { id: "dark", label: "Black & dark", swatch: "#26262e" },
];

function hsl(h: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((n) => parseInt(h.slice(n, n + 2), 16) / 255);
  const mx = Math.max(r, g, b); const mn = Math.min(r, g, b); const l = (mx + mn) / 2; const d = mx - mn;
  if (!d) return [0, 0, l];
  const hue = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue * 60, d / (1 - Math.abs(2 * l - 1)), l];
}
const named = (c: string): ColourName | null => {
  const [h, s, l] = hsl(c);
  if (s < 0.14) return null;
  if (h >= 335 && l < 0.42) return "red";
  if (h >= 320 || (h < 14 && l > 0.68) || (h > 300 && l > 0.5)) return "pink";
  return h < 14 ? "red" : h < 41 ? "orange" : h < 66 ? "yellow" : h < 172 ? "green" : h < 248 ? "blue" : "purple";
};
/** The paper itself is this colour, not only the drawings. */
export const onPaper = (p: Palette, c: ColourName) => named(p.bg) === c && hsl(p.bg)[2] < 0.9;
/** What people would call these colours: the paper when it is a real colour, and the main drawing colours. */
export function colourNames(p: Palette): Set<ColourName> {
  const out = new Set<ColourName>();
  const [, s, l] = hsl(p.bg);
  if (l > 0.9) out.add("light");
  if (l < 0.24) out.add("dark");
  if (l <= 0.93 && !(l < 0.13) && s > 0.2) { const n = named(p.bg); if (n) out.add(n); }
  // On pale paper the drawings give the card its colour.
  if (l > 0.82) for (const c of [p.c[0], p.head ?? p.accent]) { const n = named(c); if (n) out.add(n); }
  return out;
}
