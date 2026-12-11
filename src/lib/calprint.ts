// Printable calendars (month, week, year) as PDFs, drawn with the shared PDF kit.
import { addDays, daysInMonth, expand, formatTime, monthGrid, onDay, timeOf, weekdayMon, ymd, type CalEvent, type Occurrence } from "./calendar";
import { hex, PAGE_SIZES, PdfDoc, wrapLines, type PageSize, type RGB, type TextStyle } from "./pdfkit/kit";

export type PrintOptions = { paper: PageSize; accent: string; /** Only this person's events (null = everyone). */ member: string | null; /** Show a name under the title ("The Rao family"). */ heading: string };

const INK: RGB = [0.1, 0.1, 0.12];
const GRAY: RGB = [0.45, 0.45, 0.5];
const LINE: RGB = [0.78, 0.78, 0.82];
const HOLIDAY: RGB = [0.72, 0.16, 0.16];
const BILL: RGB = [0.62, 0.4, 0];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const sans = (style: TextStyle["style"], size: number, color: RGB = INK): TextStyle => ({ family: "sans", style, size, color });
const kindColor = (e: CalEvent): RGB => (e.kind === "holiday" ? HOLIDAY : e.kind === "bill" ? BILL : INK);

const filterMember = (events: CalEvent[], member: string | null) => (member ? events.filter((e) => (e.member ?? "") === member || e.kind === "holiday") : events);

/** Cut text to fit `max` points, ending with "…". */
function fit(doc: PdfDoc, text: string, st: TextStyle, max: number): string {
  if (doc.width(text, st) <= max) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (doc.width(text.slice(0, mid).trimEnd() + "…", st) <= max) lo = mid;
    else hi = mid - 1;
  }
  return text.slice(0, lo).trimEnd() + "…";
}

const label = (o: Occurrence) => (o.event.allDay || o.firstDay < o.lastDay ? "" : formatTime(timeOf(o.start)) + " ") + (o.event.title || "(no title)");
const sortDay = (items: Occurrence[]) => [...items].sort((a, b) => Number(!a.event.allDay) - Number(!b.event.allDay) || a.start.localeCompare(b.start) || a.event.title.localeCompare(b.event.title));

async function begin(o: PrintOptions, landscape: boolean, title: string) {
  const doc = await PdfDoc.create({ title, subject: "Family calendar" });
  await doc.preload(["sans"]);
  const [w, h] = PAGE_SIZES[o.paper];
  return { doc, page: doc.addPage(landscape ? h : w, landscape ? w : h), W: landscape ? h : w, H: landscape ? w : h };
}

export async function printMonth(events: CalEvent[], y: number, m: number, o: PrintOptions): Promise<Uint8Array> {
  const title = new Date(Date.UTC(y, m, 1)).toLocaleDateString("en", { month: "long", year: "numeric", timeZone: "UTC" });
  const { doc, page, W, H } = await begin(o, true, `${title} – calendar`);
  const grid = monthGrid(y, m);
  const rows = grid.slice(35).some((d) => +d.slice(5, 7) - 1 === m) ? 6 : 5;
  const occ = expand(filterMember(events, o.member), grid[0], grid[rows * 7 - 1]);
  const mx = 28;
  const top = 78;
  page.text(title, mx, 44, sans("bold", 26, hex(o.accent)));
  const sub = [o.heading, o.member].filter(Boolean).join(" · ");
  if (sub) page.textRight(sub, W - mx, 44, sans("regular", 12, GRAY));
  const cw = (W - mx * 2) / 7;
  const hh = 18;
  const ch = (H - top - hh - 26) / rows;
  WD.forEach((d, i) => page.text(d, mx + i * cw + 5, top + 12, sans("bold", 9.5, GRAY)));
  const gy = top + hh;
  const fs = 7.4;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < 7; c++) {
      const day = grid[r * 7 + c];
      const x = mx + c * cw;
      const y0 = gy + r * ch;
      const inMonth = +day.slice(5, 7) - 1 === m;
      page.rect(x, y0, cw, ch, { stroke: LINE, strokeWidth: 0.5, fill: inMonth ? undefined : [0.965, 0.965, 0.97] });
      page.text(String(+day.slice(8, 10)), x + 4, y0 + 11.5, sans("bold", 10.5, inMonth ? INK : [0.62, 0.62, 0.66]));
      const items = sortDay(onDay(occ, day));
      const room = Math.max(0, Math.floor((ch - 18) / (fs + 2.6)));
      const shown = items.length > room ? Math.max(0, room - 1) : items.length;
      items.slice(0, shown).forEach((it, k) => {
        const st = sans(it.event.allDay ? "bold" : "regular", fs, kindColor(it.event));
        page.text(fit(doc, label(it), st, cw - 8), x + 4, y0 + 24 + k * (fs + 2.6), st);
      });
      if (items.length > shown) page.text(`+${items.length - shown} more`, x + 4, y0 + 24 + shown * (fs + 2.6), sans("italic", fs, GRAY));
    }
  }
  page.text("Printed from Fam Jam Utility Bam", mx, H - 12, sans("regular", 7.5, GRAY));
  return doc.save();
}

export async function printWeek(events: CalEvent[], anyDay: string, o: PrintOptions): Promise<Uint8Array> {
  const first = addDays(anyDay, -weekdayMon(anyDay));
  const last = addDays(first, 6);
  const dm = (d: string) => `${+d.slice(8, 10)} ${MON[+d.slice(5, 7) - 1]}`;
  const range = `${dm(first)} – ${dm(last)} ${last.slice(0, 4)}`;
  const { doc, page, W, H } = await begin(o, true, `Week of ${range}`);
  const occ = expand(filterMember(events, o.member), first, last);
  const mx = 28;
  page.text(`Week of ${range}`, mx, 44, sans("bold", 24, hex(o.accent)));
  const sub = [o.heading, o.member].filter(Boolean).join(" · ");
  if (sub) page.textRight(sub, W - mx, 44, sans("regular", 12, GRAY));
  const cw = (W - mx * 2) / 7;
  const top = 66;
  const ch = H - top - 30;
  for (let c = 0; c < 7; c++) {
    const day = addDays(first, c);
    const x = mx + c * cw;
    page.rect(x, top, cw, 30, { fill: [0.94, 0.94, 0.96], stroke: LINE, strokeWidth: 0.5 });
    page.text(`${WD[c]} ${+day.slice(8, 10)}`, x + 6, top + 19, sans("bold", 11.5));
    page.rect(x, top + 30, cw, ch - 30, { stroke: LINE, strokeWidth: 0.5 });
    let y = top + 46;
    for (const it of sortDay(onDay(occ, day))) {
      const st = sans(it.event.allDay ? "bold" : "regular", 9, kindColor(it.event));
      const lines = wrapLines(doc, label(it), st, cw - 12);
      if (y + lines.length * 11 > top + ch - 4) {
        page.text("…more", x + 6, y, sans("italic", 8, GRAY));
        break;
      }
      for (const ln of lines) {
        page.text(ln, x + 6, y, st);
        y += 11;
      }
      y += 4;
    }
  }
  page.text("Printed from Fam Jam Utility Bam", mx, H - 12, sans("regular", 7.5, GRAY));
  return doc.save();
}

export async function printYear(events: CalEvent[], year: number, o: PrintOptions): Promise<Uint8Array> {
  const { doc, page, W, H } = await begin(o, false, `${year} calendar`);
  const occ = expand(filterMember(events, o.member), ymd(year, 0, 1), ymd(year, 11, 31));
  const accent = hex(o.accent);
  const mx = 36;
  page.text(String(year), mx, 56, sans("bold", 34, accent));
  const sub = [o.heading, o.member].filter(Boolean).join(" · ");
  if (sub) page.textRight(sub, W - mx, 52, sans("regular", 12, GRAY));
  const cols = 3;
  const rows = 4;
  const top = 78;
  const gw = (W - mx * 2) / cols;
  const gh = (H - top - 40) / rows;
  for (let m = 0; m < 12; m++) {
    const x0 = mx + (m % cols) * gw + 6;
    const y0 = top + Math.floor(m / cols) * gh;
    const w = gw - 18;
    const cell = w / 7;
    page.text(new Date(Date.UTC(year, m, 1)).toLocaleDateString("en", { month: "long", timeZone: "UTC" }), x0, y0 + 12, sans("bold", 12, accent));
    ["M", "T", "W", "T", "F", "S", "S"].forEach((d, i) => page.textCenter(d, x0 + i * cell + cell / 2, y0 + 28, sans("bold", 7.5, GRAY)));
    const n = daysInMonth(year, m);
    const offset = weekdayMon(ymd(year, m, 1));
    for (let d = 1; d <= n; d++) {
      const day = ymd(year, m, d);
      const idx = offset + d - 1;
      const cx = x0 + (idx % 7) * cell + cell / 2;
      const cy = y0 + 42 + Math.floor(idx / 7) * 13;
      const items = onDay(occ, day);
      const hol = items.some((i) => i.event.kind === "holiday");
      if (items.length) page.rect(cx - cell / 2 + 1, cy - 9, cell - 2, 12, { fill: hol ? [0.98, 0.88, 0.88] : [0.9, 0.93, 0.98] });
      page.textCenter(String(d), cx, cy, sans(items.length ? "bold" : "regular", 8.3, hol ? HOLIDAY : INK));
    }
  }
  page.text("Shaded days have something planned. Red days are holidays.", mx, H - 18, sans("regular", 8, GRAY));
  return doc.save();
}
