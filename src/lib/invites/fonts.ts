// Lettering for cards. EB Garamond is used for small serif text because its figures line up ("5:00", phone numbers).
// All fonts are open licence (OFL) and bundled, so a card looks the same on every computer.
import cinzel4 from "@fontsource/cinzel/files/cinzel-latin-400-normal.woff2?url";
import cinzel7 from "@fontsource/cinzel/files/cinzel-latin-700-normal.woff2?url";
import cinzelX from "@fontsource/cinzel/files/cinzel-latin-ext-400-normal.woff2?url";
import garamond5 from "@fontsource/eb-garamond/files/eb-garamond-latin-500-normal.woff2?url";
import garamond7 from "@fontsource/eb-garamond/files/eb-garamond-latin-700-normal.woff2?url";
import garamondX from "@fontsource/eb-garamond/files/eb-garamond-latin-ext-500-normal.woff2?url";
import fredoka4 from "@fontsource/fredoka/files/fredoka-latin-400-normal.woff2?url";
import fredoka6 from "@fontsource/fredoka/files/fredoka-latin-600-normal.woff2?url";
import vibes from "@fontsource/great-vibes/files/great-vibes-latin-400-normal.woff2?url";
import pacifico from "@fontsource/pacifico/files/pacifico-latin-400-normal.woff2?url";
import playfair6 from "@fontsource/playfair-display/files/playfair-display-latin-600-normal.woff2?url";
import playfairX from "@fontsource/playfair-display/files/playfair-display-latin-ext-600-normal.woff2?url";
import poppins4 from "@fontsource/poppins/files/poppins-latin-400-normal.woff2?url";
import poppins6 from "@fontsource/poppins/files/poppins-latin-600-normal.woff2?url";
import poppinsX4 from "@fontsource/poppins/files/poppins-latin-ext-400-normal.woff2?url";
import poppinsX6 from "@fontsource/poppins/files/poppins-latin-ext-600-normal.woff2?url";
import baloo4 from "@fontsource/baloo-2/files/baloo-2-devanagari-400-normal.woff2?url";
import baloo7 from "@fontsource/baloo-2/files/baloo-2-devanagari-700-normal.woff2?url";
import tiro from "@fontsource/tiro-devanagari-hindi/files/tiro-devanagari-hindi-devanagari-400-normal.woff2?url";
import type { Role } from "./layout";
import type { FontId } from "./model";

const LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const EXT = "U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C0";
const DEVA = "U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20B9,U+25CC,U+A830-A839,U+A8E0-A8FF";
const FACES: [string, string, string, string][] = [
  ["FJ Cinzel", cinzel4, "400", LATIN], ["FJ Cinzel", cinzel7, "700", LATIN], ["FJ Cinzel", cinzelX, "400", EXT],
  ["FJ Garamond", garamond5, "400", LATIN], ["FJ Garamond", garamond7, "700", LATIN], ["FJ Garamond", garamondX, "400", EXT],
  ["FJ Fredoka", fredoka4, "400", LATIN], ["FJ Fredoka", fredoka6, "700", LATIN],
  ["FJ Vibes", vibes, "400", LATIN], ["FJ Pacifico", pacifico, "400", LATIN],
  ["FJ Playfair", playfair6, "400", LATIN], ["FJ Playfair", playfairX, "400", EXT],
  ["FJ Poppins", poppins4, "400", LATIN], ["FJ Poppins", poppins6, "700", LATIN], ["FJ Poppins", poppinsX4, "400", EXT], ["FJ Poppins", poppinsX6, "700", EXT],
  ["FJ Baloo", baloo4, "400", DEVA], ["FJ Baloo", baloo7, "700", DEVA], ["FJ Baloo Bold", baloo7, "400", DEVA], ["FJ Tiro", tiro, "400", DEVA],
];

const REST = `"FJ Poppins","Nirmala UI","Kohinoor Devanagari","Noto Sans",system-ui,"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
type Spec = { family: string; weight: string; scale?: number };
export const FONTS: Record<Exclude<FontId, "design">, { label: string } & Record<Role, Spec>> = {
  classic: { label: "Classic", head: { family: `"FJ Playfair","FJ Tiro",${REST}`, weight: "400" }, body: { family: `"FJ Garamond","FJ Tiro",${REST}`, weight: "400", scale: 1.06 }, strong: { family: `"FJ Garamond","FJ Tiro",${REST}`, weight: "700", scale: 1.04 } },
  script: { label: "Script", head: { family: `"FJ Vibes","FJ Tiro",${REST}`, weight: "400" }, body: { family: `"FJ Garamond","FJ Tiro",${REST}`, weight: "400", scale: 1.06 }, strong: { family: `"FJ Garamond","FJ Tiro",${REST}`, weight: "700", scale: 1.04 } },
  brush: { label: "Brush", head: { family: `"FJ Pacifico","FJ Baloo Bold",${REST}`, weight: "400" }, body: { family: `"FJ Poppins","FJ Baloo",${REST}`, weight: "400", scale: 0.95 }, strong: { family: `"FJ Poppins","FJ Baloo",${REST}`, weight: "700", scale: 0.95 } },
  round: { label: "Playful", head: { family: `"FJ Fredoka","FJ Baloo",${REST}`, weight: "700" }, body: { family: `"FJ Fredoka","FJ Baloo",${REST}`, weight: "400" }, strong: { family: `"FJ Fredoka","FJ Baloo",${REST}`, weight: "700" } },
  caps: { label: "Capitals", head: { family: `"FJ Cinzel","FJ Tiro",${REST}`, weight: "700" }, body: { family: `"FJ Garamond","FJ Tiro",${REST}`, weight: "400", scale: 1.07 }, strong: { family: `"FJ Cinzel","FJ Tiro",${REST}`, weight: "700", scale: 0.92 } },
  clean: { label: "Modern", head: { family: `"FJ Poppins","FJ Baloo",${REST}`, weight: "700" }, body: { family: `"FJ Poppins","FJ Baloo",${REST}`, weight: "400", scale: 0.95 }, strong: { family: `"FJ Poppins","FJ Baloo",${REST}`, weight: "700", scale: 0.95 } },
};

export const cssFont = (font: Exclude<FontId, "design">, role: Role, size: number) => { const s = FONTS[font][role]; return `${s.weight} ${size * (s.scale ?? 1)}px ${s.family}`; };

let ready: Promise<void> | null = null;
/** Load every card font once, before anything is measured or drawn. */
export function cardFonts(): Promise<void> {
  ready ??= Promise.all(
    FACES.map(async ([family, url, weight, unicodeRange]) => {
      const f = new FontFace(family, `url("${url}")`, { weight, unicodeRange });
      document.fonts.add(await f.load());
    }),
  ).then(() => undefined);
  ready.catch(() => { ready = null; });
  return ready;
}
