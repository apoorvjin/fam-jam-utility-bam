// The two font families bundled with the app (SIL Open Font License, see src/assets/fonts).
// They cover Latin (including Central European and Vietnamese), Greek and Cyrillic,
// plus the ₹ € £ signs and common bullets and arrows, so names and numbers come out right.
import sansRegular from "../../assets/fonts/SourceSans3-400Regular.ttf?url";
import sansItalic from "../../assets/fonts/SourceSans3-400Regular_Italic.ttf?url";
import sansBold from "../../assets/fonts/SourceSans3-700Bold.ttf?url";
import sansBoldItalic from "../../assets/fonts/SourceSans3-700Bold_Italic.ttf?url";
import serifRegular from "../../assets/fonts/SourceSerif4-400Regular.ttf?url";
import serifItalic from "../../assets/fonts/SourceSerif4-400Regular_Italic.ttf?url";
import serifBold from "../../assets/fonts/SourceSerif4-700Bold.ttf?url";
import serifBoldItalic from "../../assets/fonts/SourceSerif4-700Bold_Italic.ttf?url";

export type FamilyId = "sans" | "serif";
export type Style = "regular" | "bold" | "italic" | "boldItalic";

export const FONT_URLS: Record<FamilyId, Record<Style, string>> = {
  sans: { regular: sansRegular, bold: sansBold, italic: sansItalic, boldItalic: sansBoldItalic },
  serif: { regular: serifRegular, bold: serifBold, italic: serifItalic, boldItalic: serifBoldItalic },
};

/** Vertical metrics in em (from the font files), used to place text exactly. */
export const FONT_METRICS: Record<FamilyId, { ascent: number; descent: number; capHeight: number; xHeight: number }> = {
  sans: { ascent: 1.024, descent: 0.4, capHeight: 0.66, xHeight: 0.486 },
  serif: { ascent: 1.036, descent: 0.335, capHeight: 0.67, xHeight: 0.475 },
};

type Loader = (url: string) => Promise<Uint8Array>;
let loader: Loader = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Could not load a font file.");
  return new Uint8Array(await res.arrayBuffer());
};
/** Tests read the files from disk instead of the web. */
export const setFontLoader = (l: Loader) => {
  loader = l;
  cache.clear();
};

const cache = new Map<string, Promise<Uint8Array>>();
export function loadFont(family: FamilyId, style: Style): Promise<Uint8Array> {
  const url = FONT_URLS[family][style];
  let p = cache.get(url);
  if (!p) {
    p = loader(url);
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}
