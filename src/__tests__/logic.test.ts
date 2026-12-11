import { describe, expect, it } from "vitest";
import { bytes, dirName, ext, fileName, parsePages, savedPercent, stem } from "../lib/format";
import { describeSettings, defaultResize, PHOTO_PRESETS, toPixels, toResizeOptions } from "../lib/presets";
import { suggestTools, TOOLS, toolById } from "../tools/registry";
import { centeredCrop } from "../components/CropBox";
import { isHeic, kindOf, webviewCanShow } from "../lib/files";

describe("file sizes and names", () => {
  it("formats sizes the way people read them", () => {
    expect(bytes(0)).toBe("0 KB");
    expect(bytes(512)).toBe("512 B");
    expect(bytes(240 * 1024)).toBe("240 KB");
    expect(bytes(2.5 * 1024 * 1024)).toBe("2.5 MB");
    expect(bytes(25 * 1024 * 1024)).toBe("25 MB");
    expect(bytes(NaN)).toBe("0 KB");
  });
  it("reports savings, never negative", () => {
    expect(savedPercent(1000, 250)).toBe(75);
    expect(savedPercent(1000, 1200)).toBe(0);
    expect(savedPercent(0, 10)).toBe(0);
  });
  it("splits Windows and Unix paths", () => {
    expect(fileName("C:\\Users\\Mom\\Tax 2026.PDF")).toBe("Tax 2026.PDF");
    expect(dirName("/home/dad/Pictures/a.jpg")).toBe("/home/dad/Pictures");
    expect(stem("/x/archive.tar.gz")).toBe("archive.tar");
    expect(stem("/x/.hidden")).toBe(".hidden");
    expect(ext("/x/IMG_1.HEIC")).toBe("heic");
    expect(ext("/x/README")).toBe("");
  });
  it("knows what kind of file it is", () => {
    expect(kindOf("a.PDF")).toBe("pdf");
    expect(kindOf("a.jpeg")).toBe("image");
    expect(kindOf("a.docx")).toBe("other");
    expect(isHeic("IMG.HEIF")).toBe(true);
    expect(webviewCanShow("scan.tiff")).toBe(false);
  });
});

describe("page ranges", () => {
  it("empty means every page", () => expect(parsePages("", 3)).toEqual([1, 2, 3]));
  it("mixes ranges, singles and words", () => {
    expect(parsePages("1-3, 7, 9-end", 10)).toEqual([1, 2, 3, 7, 9, 10]);
    expect(parsePages("last; 1", 4)).toEqual([4, 1]);
    expect(parsePages("3-1", 5)).toEqual([3, 2, 1]);
    expect(parsePages("-2", 5)).toEqual([1, 2]);
  });
  it("rejects pages that do not exist", () => {
    expect(parsePages("0", 5)).toBeNull();
    expect(parsePages("2-9", 5)).toBeNull();
    expect(parsePages("two", 5)).toBeNull();
  });
});

describe("photo sizes", () => {
  it("converts print units at the chosen dpi", () => {
    expect(toPixels(35, "mm", 300)).toBe(413);
    expect(toPixels(45, "mm", 300)).toBe(531);
    expect(toPixels(2, "in", 300)).toBe(600);
    expect(toPixels(10, "cm", 254)).toBe(1000);
    expect(toPixels(640.4, "px", 72)).toBe(640);
  });
  it("every preset is a usable size", () => {
    const ids = new Set<string>();
    for (const p of PHOTO_PRESETS) {
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      const w = toPixels(p.settings.width, p.settings.unit, p.settings.dpi);
      expect(w).toBeGreaterThan(0);
      expect(w).toBeLessThanOrEqual(20000);
      if (p.settings.minKb) expect(p.settings.minKb).toBeLessThan(p.settings.maxKb!);
    }
  });
  it("describes and sends settings to the engine", () => {
    const exam = PHOTO_PRESETS.find((p) => p.id === "exam-photo")!.settings;
    expect(describeSettings(exam)).toBe("200 × 230 px, 20–50 KB");
    const o = toResizeOptions({ ...defaultResize, width: 0, maxKb: 0 }, null, "web");
    expect(o.width).toBe(0);
    expect(o.maxKb).toBeNull();
    expect(o.crop).toBeNull();
  });
});

describe("crop box", () => {
  it("biggest centred passport crop inside a landscape photo", () => {
    const c = centeredCrop(4000, 3000, 35 / 45);
    expect(c.h).toBe(1);
    expect(c.x).toBeCloseTo((1 - c.w) / 2);
    expect((c.w * 4000) / (c.h * 3000)).toBeCloseTo(35 / 45);
  });
  it("wide crop inside a portrait photo, and free crop", () => {
    const c = centeredCrop(1000, 2000, 16 / 9);
    expect(c.w).toBe(1);
    expect((1000 * c.w) / (2000 * c.h)).toBeCloseTo(16 / 9);
    expect(centeredCrop(100, 100, null)).toEqual({ x: 0, y: 0, w: 1, h: 1 });
  });
});

describe("tool registry", () => {
  it("has 21 unique tools that can all be looked up", () => {
    expect(TOOLS).toHaveLength(21);
    expect(new Set(TOOLS.map((t) => t.id)).size).toBe(21);
    for (const t of TOOLS) expect(toolById(t.id)).toBe(t);
  });
  it("suggests the right tools for dropped files", () => {
    expect(suggestTools(["pdf", "pdf"])[0].id).toBe("pdf.merge");
    expect(suggestTools(["pdf"])[0].id).toBe("pdf.compress");
    expect(suggestTools(["image"])[0].id).toBe("photo.resize");
    expect(suggestTools(["image"]).every((t) => t.id.startsWith("photo") || t.id === "pdf.fromImages")).toBe(true);
    expect(suggestTools(["pdf", "image"])).toEqual([]);
    expect(suggestTools(["other"])).toEqual([]);
  });
});
