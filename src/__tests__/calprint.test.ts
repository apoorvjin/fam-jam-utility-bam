import { beforeAll, describe, expect, it } from "vitest";
import { blankEvent, type CalEvent } from "../lib/calendar";
import { printMonth, printWeek, printYear } from "../lib/calprint";
import { readPdf, useDiskFonts } from "./helpers";

beforeAll(() => useDiskFonts());
const ev = (title: string, start: string, o: Partial<CalEvent> = {}): CalEvent => ({ ...blankEvent(start), uid: title + start, title, allDay: start.length === 10, ...o });
const opts = { paper: "a4" as const, accent: "#1f4e79", member: null, heading: "The Rao family" };
const events = [
  ev("Dentist – Riya", "2026-12-14T16:30", { end: "2026-12-14T17:15", member: "Riya" }),
  ev("Riya's birthday", "2026-12-20", { repeat: "FREQ=YEARLY", kind: "birthday", member: "Riya" }),
  ev("Christmas Day", "2026-12-25", { kind: "holiday" }),
  ev("Goa trip", "2026-12-28", { end: "2026-12-31" }),
  ...Array.from({ length: 9 }, (_, i) => ev(`Busy thing ${i}`, "2026-12-09")),
  ev("Swimming", "2026-12-01T07:00", { repeat: "FREQ=WEEKLY", member: "Aarav" }),
];

describe("printable calendars", () => {
  it("prints a month on one landscape page, with times, repeats and an overflow note", async () => {
    const pdf = await readPdf(await printMonth(events, 2026, 11, opts));
    expect(pdf.pages).toBe(1);
    expect(pdf.sizes[0][0]).toBeGreaterThan(pdf.sizes[0][1]);
    const t = pdf.text.join(" ").replace(/\s+/g, " ");
    for (const s of ["December 2026", "The Rao family", "Mon", "Sun", "4:30 PM Dentist – Riya", "Riya's birthday", "Christmas Day", "Goa trip", "7:00 AM Swimming"]) expect(t, s).toContain(s);
    expect(t).toMatch(/\+\d+ more/);
    // the weekly swim appears on each Tuesday... 1, 8, 15, 22, 29 (it started on a Tuesday)
    expect(t.split("Swimming").length - 1).toBe(5);
  });
  it("can show only one person's events (holidays stay)", async () => {
    const pdf = await readPdf(await printMonth(events, 2026, 11, { ...opts, member: "Riya" }));
    const t = pdf.text.join(" ");
    expect(t).toContain("Dentist");
    expect(t).toContain("Christmas Day");
    expect(t).not.toContain("Swimming");
    expect(t).not.toContain("Goa trip");
  });
  it("prints a week with the right dates", async () => {
    const pdf = await readPdf(await printWeek(events, "2026-12-16", opts));
    const t = pdf.text.join(" ").replace(/\s+/g, " ");
    expect(t).toContain("Week of 14 Dec – 20 Dec 2026");
    expect(t).toContain("Mon 14");
    expect(t).toContain("Sun 20");
    expect(t).toContain("Dentist");
    expect(t).toContain("Riya's birthday");
    expect(t).not.toContain("Christmas");
  });
  it("prints the whole year on a portrait page", async () => {
    const pdf = await readPdf(await printYear(events, 2026, opts));
    expect(pdf.pages).toBe(1);
    expect(pdf.sizes[0][1]).toBeGreaterThan(pdf.sizes[0][0]);
    const t = pdf.text.join(" ");
    for (const m of ["January", "June", "December"]) expect(t).toContain(m);
    expect(t).toContain("2026");
  });
});
