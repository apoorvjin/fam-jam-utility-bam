// Ready-made photo sizes families need all the time.
export type Unit = "px" | "mm" | "cm" | "in";
export type FitMode = "fill" | "fit" | "stretch" | "within";
export type OutFormat = "same" | "jpeg" | "png" | "webp";

export type ResizeSettings = {
  width: number;
  height: number;
  unit: Unit;
  dpi: number;
  fit: FitMode;
  background: string;
  format: OutFormat;
  quality: number;
  maxKb: number | null;
  minKb: number | null;
  allowShrink: boolean;
};

export type PhotoPreset = {
  id: string;
  name: string;
  group: "Documents" | "Social" | "Screens & print" | "Mine";
  hint: string;
  emoji: string;
  settings: ResizeSettings;
};

export const defaultResize: ResizeSettings = {
  width: 1080,
  height: 1080,
  unit: "px",
  dpi: 300,
  fit: "fill",
  background: "#ffffff",
  format: "same",
  quality: 90,
  maxKb: null,
  minKb: null,
  allowShrink: true,
};

const p = (s: Partial<ResizeSettings>): ResizeSettings => ({ ...defaultResize, ...s });

export const PHOTO_PRESETS: PhotoPreset[] = [
  {
    id: "passport-35x45",
    name: "Passport photo 35×45 mm",
    group: "Documents",
    hint: "India, UK, EU, Australia & many others. 300 dpi, white background.",
    emoji: "🪪",
    settings: p({ width: 35, height: 45, unit: "mm", dpi: 300, fit: "fill", format: "jpeg", quality: 95 }),
  },
  {
    id: "us-2x2",
    name: "US passport / visa 2×2 in",
    group: "Documents",
    hint: "600×600 px, under 240 KB (US online visa forms).",
    emoji: "🇺🇸",
    settings: p({ width: 600, height: 600, unit: "px", dpi: 300, fit: "fill", format: "jpeg", quality: 92, maxKb: 240 }),
  },
  {
    id: "exam-photo",
    name: "Exam / job form photo",
    group: "Documents",
    hint: "200×230 px, 20–50 KB. Always check your form's exact rules.",
    emoji: "📝",
    settings: p({ width: 200, height: 230, unit: "px", dpi: 200, fit: "fill", format: "jpeg", quality: 90, maxKb: 50, minKb: 20 }),
  },
  {
    id: "signature",
    name: "Signature for forms",
    group: "Documents",
    hint: "140×60 px, 10–20 KB.",
    emoji: "✍️",
    settings: p({ width: 140, height: 60, unit: "px", dpi: 200, fit: "fit", format: "jpeg", quality: 90, maxKb: 20, minKb: 10 }),
  },
  {
    id: "under-100kb",
    name: "Any photo under 100 KB",
    group: "Documents",
    hint: "Keeps the shape, max 1200 px, squeezed under 100 KB.",
    emoji: "🗜️",
    settings: p({ width: 1200, height: 1200, unit: "px", fit: "within", format: "jpeg", quality: 85, maxKb: 100 }),
  },
  { id: "insta-square", name: "Instagram square", group: "Social", hint: "1080×1080 px", emoji: "📸", settings: p({ width: 1080, height: 1080 }) },
  { id: "insta-portrait", name: "Instagram portrait", group: "Social", hint: "1080×1350 px (4:5)", emoji: "📷", settings: p({ width: 1080, height: 1350 }) },
  { id: "story", name: "Story / Reel / Status", group: "Social", hint: "1080×1920 px (9:16)", emoji: "📱", settings: p({ width: 1080, height: 1920 }) },
  { id: "dp", name: "Profile picture (DP)", group: "Social", hint: "640×640 px — WhatsApp, Facebook, LinkedIn", emoji: "😊", settings: p({ width: 640, height: 640 }) },
  { id: "yt-thumb", name: "YouTube thumbnail", group: "Social", hint: "1280×720 px, under 2 MB", emoji: "▶️", settings: p({ width: 1280, height: 720, format: "jpeg", maxKb: 2000 }) },
  { id: "email", name: "Email-friendly", group: "Screens & print", hint: "Longest side 1600 px, keeps the shape", emoji: "✉️", settings: p({ width: 1600, height: 1600, fit: "within", format: "jpeg", quality: 82 }) },
  { id: "fhd", name: "Wallpaper Full HD", group: "Screens & print", hint: "1920×1080 px", emoji: "🖥️", settings: p({ width: 1920, height: 1080 }) },
  { id: "4k", name: "Wallpaper 4K", group: "Screens & print", hint: "3840×2160 px", emoji: "🌄", settings: p({ width: 3840, height: 2160 }) },
  { id: "print-4x6", name: "Print 4×6 in (10×15 cm)", group: "Screens & print", hint: "300 dpi for photo labs", emoji: "🖼️", settings: p({ width: 6, height: 4, unit: "in", dpi: 300, format: "jpeg", quality: 95 }) },
  { id: "print-5x7", name: "Print 5×7 in", group: "Screens & print", hint: "300 dpi for photo labs", emoji: "🖼️", settings: p({ width: 7, height: 5, unit: "in", dpi: 300, format: "jpeg", quality: 95 }) },
];

export function toPixels(value: number, unit: Unit, dpi: number): number {
  switch (unit) {
    case "px":
      return Math.round(value);
    case "mm":
      return Math.round((value / 25.4) * dpi);
    case "cm":
      return Math.round((value / 2.54) * dpi);
    case "in":
      return Math.round(value * dpi);
  }
}

export function describeSettings(s: ResizeSettings): string {
  const size = `${s.width || "auto"} × ${s.height || "auto"} ${s.unit}`;
  const kb = s.maxKb ? (s.minKb ? `, ${s.minKb}–${s.maxKb} KB` : `, ≤ ${s.maxKb} KB`) : "";
  return size + kb;
}

/** Settings → backend ResizeOptions. */
export function toResizeOptions(s: ResizeSettings, crop: { x: number; y: number; w: number; h: number } | null, tag: string) {
  return {
    width: s.width || 0,
    height: s.height || 0,
    unit: s.unit,
    dpi: s.dpi,
    fit: s.fit,
    crop,
    background: s.background,
    format: s.format,
    quality: s.quality,
    maxKb: s.maxKb || null,
    minKb: s.minKb || null,
    allowShrink: s.allowShrink,
    noUpscale: false,
    tag,
  };
}
