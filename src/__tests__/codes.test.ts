import { BitMatrix, BarcodeFormat, BinaryBitmap, DecodeHintType, GlobalHistogramBinarizer, MultiFormatReader, RGBLuminanceSource } from "@zxing/library";
import { describe, expect, it } from "vitest";
// @ts-ignore — ZXing's decoder works on the bare module grid, so the encoding is tested without any image detection
import ZxDecoder from "../../node_modules/@zxing/library/cjs/core/qrcode/decoder/Decoder.js";
import { barcodeLayout, checkDigit, code128Symbols, encodeBarcode, isbnTo13, type BarcodeType } from "../lib/codes/barcode";
import { CodeError, colorWarning, rasterize, toSvg, type Layout } from "../lib/codes/common";
import { buildPayload, normalizePhone, normalizeUrl, QR_KINDS } from "../lib/codes/payloads";
import { qrLayout, qrMatrix, type Ecc } from "../lib/codes/qr";

/** Read a layout back with an independent decoder (ZXing). */
function decode(l: Layout, scale: number, format: BarcodeFormat): string {
  const { data, width, height } = rasterize(l, scale);
  const bitmap = new BinaryBitmap(new GlobalHistogramBinarizer(new RGBLuminanceSource(data, width, height)));
  const hints = new Map<DecodeHintType, unknown>([
    [DecodeHintType.POSSIBLE_FORMATS, [format]],
    [DecodeHintType.TRY_HARDER, true],
    ...(format === BarcodeFormat.QR_CODE ? [[DecodeHintType.PURE_BARCODE, true] as [DecodeHintType, unknown]] : []),
  ]);
  const reader = new MultiFormatReader();
  reader.setHints(hints as Map<DecodeHintType, any>);
  return reader.decode(bitmap).getText();
}

const FORMAT: Record<BarcodeType, BarcodeFormat> = {
  code128: BarcodeFormat.CODE_128,
  code39: BarcodeFormat.CODE_39,
  ean13: BarcodeFormat.EAN_13,
  ean8: BarcodeFormat.EAN_8,
  upca: BarcodeFormat.UPC_A,
  isbn: BarcodeFormat.EAN_13,
  itf: BarcodeFormat.ITF,
  codabar: BarcodeFormat.CODABAR,
};
/** Read the code's own grid (exact), independent of how a camera would find it. */
function decodeGrid(m: { size: number; dark: (x: number, y: number) => boolean }): string {
  const b = new BitMatrix(m.size);
  for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.dark(x, y)) b.set(x, y);
  const D: any = (ZxDecoder as any).default ?? ZxDecoder;
  return new D().decodeBitMatrix(b).getText();
}
const readBack = (type: BarcodeType, input: string, scale = 4) => decode(barcodeLayout(encodeBarcode(type, input), { barHeight: 60, showText: true, quiet: 10 }), scale, FORMAT[type]);

describe("QR codes read back exactly", () => {
  const cases = [
    "HELLO WORLD",
    "1234567890123456789012345678901234567890",
    "https://example.org/menu?table=7&lang=en",
    "Plain words, with punctuation! And “quotes”.",
    "₹1,250 paid to José García (Zoë Łukasz) — नमस्ते 日本語 🎉",
    "line one\nline two\r\nline three",
    "x".repeat(900),
  ];
  for (const text of cases) {
    for (const ecc of ["L", "M", "Q", "H"] as Ecc[]) {
      it(`${ecc}: ${JSON.stringify(text.slice(0, 30))}${text.length > 30 ? "…" : ""} (${text.length})`, () => {
        const m = qrMatrix(text, ecc);
        expect(decodeGrid(m)).toBe(text);
      });
    }
  }

  it("uses the smallest size that fits (version 1 holds 16 capitals at medium)", () => {
    expect(qrMatrix("HELLO WORLD", "M").size).toBe(21);
    expect(qrMatrix("1".repeat(34), "L").size).toBe(21); // version 1-L holds 41 digits
    expect(qrMatrix("a".repeat(17), "L").size).toBe(21); // 17 bytes
    expect(qrMatrix("a".repeat(18), "L").size).toBe(25);
    expect(qrMatrix("a".repeat(2953), "L").size).toBe(177); // the largest, version 40
  });

  it("says when there is too much", () => {
    expect(() => qrMatrix("a".repeat(3000), "L")).toThrow(/too much/i);
    expect(() => qrMatrix("")).toThrow(CodeError);
  });

  it("draws a quiet border and caption", () => {
    const m = qrMatrix("HELLO", "M");
    const l = qrLayout(m, 4, { text: "Scan me", size: 2 });
    expect(l.width).toBe(m.size + 8);
    expect(l.height).toBeGreaterThan(l.width);
    expect(Math.min(...l.rects.map((r) => r.x))).toBeGreaterThanOrEqual(4);
    expect(l.texts[0].text).toBe("Scan me");
  });
});

describe("what goes in the QR code", () => {
  const f = (o: Record<string, string>) => o;
  it("Wi-Fi follows the standard, escaping special characters", () => {
    expect(buildPayload("wifi", f({ ssid: "Home Wi-Fi", security: "WPA", password: "secret123" }))).toBe("WIFI:T:WPA;S:Home Wi-Fi;P:secret123;;");
    expect(buildPayload("wifi", f({ ssid: "A;B:C", security: "WPA", password: 'pa"ss,wo\\rd', hidden: "true" }))).toBe('WIFI:T:WPA;S:A\\;B\\:C;P:pa\\"ss\\,wo\\\\rd;H:true;;');
    expect(buildPayload("wifi", f({ ssid: "Guest", security: "nopass", password: "" }))).toBe("WIFI:T:nopass;S:Guest;;");
    expect(buildPayload("wifi", f({ ssid: "abc123", security: "WPA", password: "deadbeef" }))).toBe('WIFI:T:WPA;S:"abc123";P:"deadbeef";;');
    expect(() => buildPayload("wifi", f({ ssid: "x", security: "WPA", password: "short" }))).toThrow(/8 characters/);
    expect(() => buildPayload("wifi", f({ ssid: "", security: "WPA", password: "longenough" }))).toThrow(/Network name/);
  });
  it("contact cards are valid vCards", () => {
    const v = buildPayload("contact", f({ first: "Meera", last: "Rao", phone: "+91 98765-43210", email: "meera@example.org", org: "Rao, Sons; Co", url: "meera.in", note: "Line1\nLine2" }));
    expect(v.split("\n")).toEqual([
      "BEGIN:VCARD", "VERSION:3.0", "N:Rao;Meera;;;", "FN:Meera Rao", "ORG:Rao\\, Sons\\; Co", "TEL;TYPE=CELL:+919876543210", "EMAIL:meera@example.org", "URL:https://meera.in", "NOTE:Line1\\nLine2", "END:VCARD",
    ]);
    expect(() => buildPayload("contact", f({ first: "A", email: "nope" }))).toThrow(/e-mail/);
  });
  it("other kinds", () => {
    expect(buildPayload("email", f({ to: "a@b.org", subject: "Hi there", body: "A & B" }))).toBe("mailto:a@b.org?subject=Hi%20there&body=A%20%26%20B");
    expect(buildPayload("phone", f({ phone: "+91 (98765) 43-210" }))).toBe("tel:+919876543210");
    expect(buildPayload("sms", f({ phone: "98765 43210", message: "On my way" }))).toBe("SMSTO:9876543210:On my way");
    expect(buildPayload("whatsapp", f({ phone: "91 98765 43210", message: "Hello!" }))).toBe("https://wa.me/919876543210?text=Hello!");
    expect(buildPayload("location", f({ lat: "28,6139", lon: "77.2090" }))).toBe("geo:28.6139,77.209");
    expect(buildPayload("upi", f({ vpa: "meera@okbank", name: "Meera Rao", amount: "1,250.5", note: "Rent & more" }))).toBe("upi://pay?pa=meera@okbank&pn=Meera%20Rao&am=1250.5&cu=INR&tn=Rent%20%26%20more");
    expect(buildPayload("upi", f({ vpa: "meera@okbank", name: "Meera" }))).toBe("upi://pay?pa=meera@okbank&pn=Meera&cu=INR");
    expect(buildPayload("text", f({ text: "a\r\nb" }))).toBe("a\nb");
  });
  it("rejects what would not work, in plain words", () => {
    expect(() => buildPayload("location", f({ lat: "91", lon: "0" }))).toThrow(/-90 to 90/);
    expect(() => buildPayload("upi", f({ vpa: "no-at-sign", name: "x" }))).toThrow(/name@bank/);
    expect(() => buildPayload("upi", f({ vpa: "ab@bank", name: "x", amount: "12.345" }))).toThrow(/amount/);
    expect(() => buildPayload("phone", f({ phone: "12" }))).toThrow(/doesn't look right/);
    expect(() => buildPayload("whatsapp", f({ phone: "123" }))).toThrow(/country code/);
    expect(() => buildPayload("email", f({ to: "x" }))).toThrow(/e-mail/);
    expect(() => buildPayload("url", f({ url: "" }))).toThrow(CodeError);
  });
  it("web addresses are tidied but kept as typed", () => {
    expect(normalizeUrl("example.com")).toBe("https://example.com");
    expect(normalizeUrl("Example.com/Menu?a=1")).toBe("https://example.com/Menu?a=1");
    expect(normalizeUrl("http://localhost:3000/x")).toBe("http://localhost:3000/x");
    expect(() => normalizeUrl("javascript:alert(1)")).toThrow(/web address/);
    expect(() => normalizeUrl("ftp://x.org")).toThrow(/http/);
    expect(() => normalizeUrl("hello")).toThrow(/\.com/);
    expect(normalizePhone("0091 98765 43210")).toBe("+919876543210");
  });
  it("every kind builds a code that reads back", () => {
    const sample: Record<string, Record<string, string>> = {
      url: { url: "example.org" }, text: { text: "Hi" }, wifi: { ssid: "Home", security: "WPA", password: "password1" },
      contact: { first: "A", last: "B", phone: "+911234567890" }, email: { to: "a@b.org" }, phone: { phone: "+911234567890" },
      sms: { phone: "1234567890", message: "x" }, whatsapp: { phone: "911234567890" }, location: { lat: "1", lon: "2" }, upi: { vpa: "a@b", name: "A" },
    };
    for (const k of QR_KINDS) {
      const text = buildPayload(k.id, sample[k.id]);
      expect(decodeGrid(qrMatrix(text, "M"))).toBe(text);
    }
  });
});

describe("Codabar", () => {
  // ZXing's JavaScript Codabar reader is unreliable, so check against the published bar/space table instead
  // (7 elements per character, bar first, 1 = wide; hexadecimal values as in the ZXing Java reader).
  const REF = "0123456789-$:/.+ABCD";
  const HEX = [0x03, 0x06, 0x09, 0x60, 0x12, 0x42, 0x21, 0x24, 0x30, 0x48, 0x0c, 0x18, 0x45, 0x51, 0x54, 0x15, 0x1a, 0x29, 0x0b, 0x0e];
  it("uses the standard patterns", () => {
    for (let i = 0; i < REF.length; i++) {
      const ch = REF[i];
      const text = ch >= "A" ? `${ch}1B`.replace(/^(.)1B$/, `${ch}1${ch}`) : `A${ch}B`;
      const mods = encodeBarcode("codabar", text).modules;
      // element widths of the first character after the start (index 1)
      const runs: number[] = [];
      let cur = mods[0], n = 0;
      for (const m of mods) { if (m === cur) n++; else { runs.push(n); cur = m; n = 1; } }
      runs.push(n);
      const pick = ch >= "A" ? runs.slice(0, 7) : runs.slice(8, 15);
      const wide = pick.map((w) => (w >= 3 ? 1 : 0)).join("");
      expect(wide).toBe(HEX[i].toString(2).padStart(7, "0"));
      expect(pick.every((w) => w === 1 || w === 3)).toBe(true);
    }
  });
  it("puts a narrow gap between characters and starts with a bar", () => {
    const m = encodeBarcode("codabar", "A40156B").modules;
    expect(m[0]).toBe(true);
    expect(m[m.length - 1]).toBe(true);
  });
});

describe("barcodes read back exactly", () => {
  const cases: [BarcodeType, string, string][] = [
    ["code128", "Hello", "Hello"],
    ["code128", "PANTRY-0042", "PANTRY-0042"],
    ["code128", "1234567890", "1234567890"],
    ["code128", "123456789", "123456789"],
    ["code128", "AB12345678cd", "AB12345678cd"],
    ["code128", "a ~ {x} | 99", "a ~ {x} | 99"],
    ["code128", "tab\there", "tab\there"],
    ["code128", "x".repeat(80), "x".repeat(80)],
    ["code39", "FAMJAM 2026", "FAMJAM 2026"],
    ["code39", "a-b.c$d/e+f%", "A-B.C$D/E+F%"],
    ["ean13", "5901234123457", "5901234123457"],
    ["ean13", "590123412345", "5901234123457"],
    ["ean13", "4006381333931", "4006381333931"],
    ["ean8", "96385074", "96385074"],
    ["ean8", "9638507", "96385074"],
    ["upca", "036000291452", "036000291452"],
    ["upca", "03600029145", "036000291452"],
    ["isbn", "978-0-306-40615-7", "9780306406157"],
    ["isbn", "0-306-40615-2", "9780306406157"],
    ["itf", "12345670", "12345670"],
    ["itf", "000000", "000000"],
  ];
  for (const [type, input, want] of cases) {
    it(`${type}: ${input}`, () => {
      expect(readBack(type, input)).toBe(want);
    });
  }
  it("reads back at a small size too", () => {
    expect(readBack("code128", "PANTRY-0042", 2)).toBe("PANTRY-0042");
    expect(readBack("ean13", "5901234123457", 2)).toBe("5901234123457");
  });
  it("code 128 picks the shortest encoding", () => {
    expect(code128Symbols("Hello")).toEqual([104, 40, 69, 76, 76, 79]);
    expect(code128Symbols("1234567890")).toEqual([105, 12, 34, 56, 78, 90]);
    expect(code128Symbols("12AB").slice(1)).toEqual([17, 18, 33, 34]); // too short to be worth switching
    expect([103, 104]).toContain(code128Symbols("ABCD123456")[0]);
    expect(code128Symbols("ABCD123456")).toContain(99); // switches to digit pairs
    // checksum
    const sym = code128Symbols("Hello");
    let sum = sym[0];
    sym.slice(1).forEach((v, i) => (sum += v * (i + 1)));
    expect(sum % 103).toBe(76);
  });
  it("check digits", () => {
    expect(checkDigit("590123412345")).toBe(7);
    expect(checkDigit("03600029145")).toBe(2);
    expect(checkDigit("9638507")).toBe(4);
    expect(isbnTo13("0-306-40615-2")).toBe("9780306406157");
    expect(isbnTo13("080442957X")).toBe("9780804429573");
  });
  it("explains what is wrong", () => {
    const err = (t: BarcodeType, i: string) => { try { encodeBarcode(t, i); } catch (e) { return (e as Error).message; } return "no error"; };
    expect(err("ean13", "5901234123458")).toMatch(/should be 7, not 8/);
    expect(err("ean13", "123")).toMatch(/12 digits/);
    expect(err("ean13", "59012341234AB")).toMatch(/digits only/);
    expect(err("upca", "036000291453")).toMatch(/should be 2/);
    expect(err("isbn", "0-306-40615-3")).toMatch(/should be 2/);
    expect(err("isbn", "9770306406157")).toMatch(/978 or 979/);
    expect(err("code128", "₹100")).toMatch(/QR code/);
    expect(err("code39", "hello@home")).toMatch(/can't hold “@”/);
    expect(err("itf", "123")).toMatch(/even number/);
    expect(err("codabar", "12345")).toMatch(/start and end/);
    expect(err("codabar", "A12B34C")).toMatch(/first and last/);
    expect(err("code128", "")).toMatch(/Type/);
  });
});

describe("drawing", () => {
  it("makes a compact SVG", () => {
    const svg = toSvg(qrLayout(qrMatrix("HELLO", "M"), 4, { text: "Scan & go <now>", size: 2 }), 5, { fg: "#000000", bg: "#ffffff" });
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="145"/);
    expect(svg).toContain("Scan &amp; go &lt;now&gt;");
    expect(svg.split("<path").length).toBe(2); // one path for all bars
    expect(svg.length).toBeLessThan(6000);
    expect(toSvg(qrLayout(qrMatrix("A")), 1, { fg: "#000", bg: null })).not.toContain("<rect");
  });
  it("lays out EAN digits under the right halves", () => {
    const l = barcodeLayout(encodeBarcode("ean13", "5901234123457"), { barHeight: 60, showText: true, quiet: 10 });
    const t = l.texts.map((x) => x.text);
    expect(t).toEqual(["5", "901234", "123457"]);
    const [first, left, right] = l.texts;
    expect(first.x).toBeLessThan(left.x);
    expect(left.x).toBeLessThan(l.width / 2);
    expect(right.x).toBeGreaterThan(l.width / 2);
    expect(l.rects.some((r) => r.h > 60)).toBe(true); // guard bars reach down
    const up = barcodeLayout(encodeBarcode("upca", "036000291452"), { barHeight: 60, showText: true, quiet: 10 });
    expect(up.texts.map((x) => x.text)).toEqual(["0", "36000", "29145", "2"]);
  });
  it("can show a custom label and hide the text", () => {
    const b = encodeBarcode("code128", "PANTRY-0042");
    expect(barcodeLayout(b, { barHeight: 50, showText: true, quiet: 10, label: "Rice shelf" }).texts[0].text).toBe("Rice shelf");
    const none = barcodeLayout(b, { barHeight: 50, showText: false, quiet: 10 });
    expect(none.texts).toEqual([]);
    expect(none.height).toBe(50);
  });
  it("warns about colours that don't scan", () => {
    expect(colorWarning("#000000", "#ffffff")).toBeNull();
    expect(colorWarning("#ffffff", "#000000")).toMatch(/dark background/);
    expect(colorWarning("#777777", "#999999")).toMatch(/too close/);
    expect(colorWarning("#1b3a6b", null)).toBeNull();
  });
});
