import { describe, expect, it, beforeAll } from "vitest";
import { PAGE_SIZES, PdfDoc, wrapLines } from "../lib/pdfkit/kit";
import { readPdf, useDiskFonts } from "./helpers";

beforeAll(useDiskFonts);

describe("pdf kit", () => {
  it("writes real, extractable text in an embedded font", async () => {
    const doc = await PdfDoc.create({ title: "Test", author: "Aarav Sharma" });
    await doc.preload(["sans"]);
    const page = doc.addPage(...PAGE_SIZES.a4);
    const s = { family: "sans" as const, style: "regular" as const, size: 11 };
    page.text("Müller José Łukasz Nguyễn — ₹5 lakh, €20, fi fl ffi", 50, 80, s);
    page.text("Привет мир", 50, 100, s);
    page.link(50, 70, 100, 14, "https://example.org/a");
    const read = await readPdf(await doc.save());
    expect(read.pages).toBe(1);
    expect(read.text[0]).toContain("Müller José Łukasz Nguyễn — ₹5 lakh, €20, fi fl ffi");
    expect(read.text[0]).toContain("Привет мир");
    expect(read.info.Title).toBe("Test");
    expect(read.info.Author).toBe("Aarav Sharma");
    expect(read.links).toEqual([expect.objectContaining({ url: "https://example.org/a" })]);
    expect(read.sizes[0][0]).toBeCloseTo(595.28, 1);
  });

  it("measures text the way it is drawn", async () => {
    const doc = await PdfDoc.create();
    await doc.preload(["sans"]);
    const s = { family: "sans" as const, style: "regular" as const, size: 10 };
    const page = doc.addPage(300, 100);
    page.text("Hello world", 20, 50, s);
    const read = await readPdf(await doc.save());
    const w = doc.width("Hello world", s);
    expect(read.items[0].w).toBeCloseTo(w, 1);
    expect(w).toBeGreaterThan(40);
    expect(w).toBeLessThan(70);
  });

  it("wraps at spaces and breaks very long words", async () => {
    const doc = await PdfDoc.create();
    await doc.preload(["sans"]);
    const s = { family: "sans" as const, style: "regular" as const, size: 10 };
    const lines = wrapLines(doc, "The quick brown fox jumps over the lazy dog", s, 80);
    expect(lines.length).toBeGreaterThan(2);
    expect(lines.join(" ")).toBe("The quick brown fox jumps over the lazy dog");
    for (const l of lines) expect(doc.width(l, s)).toBeLessThanOrEqual(80);
    const url = "https://www.example.org/very/long/path/that/never/ends/index.html?a=1&b=2";
    const parts = wrapLines(doc, url, s, 100);
    expect(parts.join("")).toBe(url);
    for (const l of parts) expect(doc.width(l, s)).toBeLessThanOrEqual(100);
    expect(wrapLines(doc, "a\n\nb", s, 100)).toEqual(["a", "", "b"]);
  });
});
