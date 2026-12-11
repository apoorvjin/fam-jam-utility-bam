import { beforeAll, describe, expect, it } from "vitest";
import { barcodeLayout, encodeBarcode } from "../lib/codes/barcode";
import { codeSheetPdf, singleCodePdf } from "../lib/codes/export";
import { qrLayout, qrMatrix } from "../lib/codes/qr";
import { readPdf, useDiskFonts } from "./helpers";

beforeAll(() => useDiskFonts());
const colors = { fg: "#000000", bg: "#ffffff" };

describe("code PDFs", () => {
  it("puts many labelled codes on A4 pages and starts a new page when full", async () => {
    const items = Array.from({ length: 60 }, (_, i) => ({ layout: qrLayout(qrMatrix(`https://example.org/room-${i}`)), label: `example.org/room-${i}` }));
    const pdf = await readPdf(await codeSheetPdf(items, { paper: "a4", sizeMm: 40, colors, title: "QR codes" }));
    expect(pdf.pages).toBeGreaterThan(1);
    expect(pdf.sizes[0][0]).toBeCloseTo(595.28, 0);
    const all = pdf.text.join("\n");
    expect(all).toContain("example.org/room-0");
    expect(all).toContain("example.org/room-59");
  });
  it("draws one barcode with its digits as real text", async () => {
    const l = barcodeLayout(encodeBarcode("ean13", "5901234123457"), { barHeight: 50, showText: true, quiet: 10 });
    const pdf = await readPdf(await singleCodePdf(l, { paper: "letter", sizeMm: 80, colors, title: "EAN", heading: "Rice" }));
    expect(pdf.pages).toBe(1);
    expect(pdf.sizes[0][0]).toBe(612);
    const t = pdf.text.join(" ").replace(/\s+/g, "");
    expect(t).toContain("Rice");
    expect(t).toMatch(/5.*901234.*123457/);
  });
});
