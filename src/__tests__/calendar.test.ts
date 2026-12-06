import { describe, expect, it } from "vitest";
import {
  addDays,
  blankEvent,
  daysBetween,
  describeRepeat,
  expand,
  monthGrid,
  onDay,
  repeatDays,
  weekdayMon,
  whenText,
  withUntil,
  type CalEvent,
} from "../lib/calendar";

const ev = (title: string, start: string, more: Partial<CalEvent> = {}): CalEvent => ({ ...blankEvent(start), uid: title, title, allDay: start.length === 10, ...more });

describe("dates", () => {
  it("adds days across months, years and leap days", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-29", 1)).toBe("2026-03-30"); // DST weekend in Europe: no drift
    expect(daysBetween("2026-12-24", "2027-01-01")).toBe(8);
  });
  it("month grid starts on Monday and has 6 weeks", () => {
    const g = monthGrid(2026, 11); // December 2026 starts on a Tuesday
    expect(g).toHaveLength(42);
    expect(g[0]).toBe("2026-11-30");
    expect(weekdayMon(g[0])).toBe(0);
    expect(g).toContain("2026-12-31");
  });
});

describe("repeats", () => {
  it("birthdays every year, Feb 29 only in leap years", () => {
    expect(repeatDays("1950-03-14", "FREQ=YEARLY", "2027-12-31", "2026-01-01").filter((d) => d >= "2026")).toEqual(["2026-03-14", "2027-03-14"]);
    expect(repeatDays("2024-02-29", "FREQ=YEARLY", "2033-01-01")).toEqual(["2024-02-29", "2028-02-29", "2032-02-29"]);
  });
  it("every 2 weeks on Tue and Thu, with a count", () => {
    expect(repeatDays("2026-12-01", "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH;COUNT=5", "2027-12-31")).toEqual([
      "2026-12-01",
      "2026-12-03",
      "2026-12-15",
      "2026-12-17",
      "2026-12-29",
    ]);
  });
  it("second Sunday of May, last Friday of the month, 31st only when it exists", () => {
    expect(repeatDays("2026-05-10", "FREQ=YEARLY;BYMONTH=5;BYDAY=2SU", "2028-12-31")).toEqual(["2026-05-10", "2027-05-09", "2028-05-14"]);
    expect(repeatDays("2026-12-25", "FREQ=MONTHLY;BYDAY=-1FR", "2027-02-28")).toEqual(["2026-12-25", "2027-01-29", "2027-02-26"]);
    expect(repeatDays("2026-01-31", "FREQ=MONTHLY", "2026-05-31")).toEqual(["2026-01-31", "2026-03-31", "2026-05-31"]);
  });
  it("until stops it, and old daily events stay fast", () => {
    expect(repeatDays("2026-12-01", "FREQ=DAILY;UNTIL=20261203T235959Z", "2026-12-31")).toEqual(["2026-12-01", "2026-12-02", "2026-12-03"]);
    const t0 = performance.now();
    const days = repeatDays("1990-01-01", "FREQ=DAILY", "2026-12-31", "2026-12-01");
    expect(days.filter((d) => d >= "2026-12-01")).toHaveLength(31);
    expect(performance.now() - t0).toBeLessThan(50);
  });
  it("describes rules in plain words", () => {
    expect(describeRepeat(null)).toBe("Does not repeat");
    expect(describeRepeat("FREQ=YEARLY")).toBe("Every year");
    expect(describeRepeat("FREQ=WEEKLY;INTERVAL=2;BYDAY=TU")).toBe("Every 2 weeks on Tuesday");
    expect(describeRepeat("FREQ=YEARLY;BYMONTH=5;BYDAY=2SU")).toBe("Every year on the 2nd Sunday");
    expect(describeRepeat("FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO,TU")).toBe("Repeats (custom)");
    expect(withUntil("FREQ=WEEKLY;COUNT=3", "2027-01-31", true)).toBe("FREQ=WEEKLY;UNTIL=20270131");
    expect(withUntil("FREQ=WEEKLY;UNTIL=20270131", null, false)).toBe("FREQ=WEEKLY");
  });
});

describe("what shows on the calendar", () => {
  it("multi-day trips cover every day", () => {
    const occ = expand([ev("Goa trip", "2026-12-26", { end: "2026-12-30" })], "2026-12-01", "2026-12-31");
    expect(occ).toHaveLength(1);
    expect(onDay(occ, "2026-12-28")).toHaveLength(1);
    expect(onDay(occ, "2026-12-31")).toHaveLength(0);
    expect(whenText(occ[0])).toContain("–");
  });
  it("a trip that started last month still shows this month", () => {
    const occ = expand([ev("Holiday", "2026-11-28", { end: "2026-12-03" })], "2026-12-01", "2026-12-31");
    expect(onDay(occ, "2026-12-02")).toHaveLength(1);
  });
  it("skipped days, moved and cancelled instances of a weekly class", () => {
    const swim = ev("Swim", "2026-12-01T17:00", { uid: "s", end: "2026-12-01T18:00", repeat: "FREQ=WEEKLY", skip: ["2026-12-15T17:00"] });
    const moved = ev("Swim (moved)", "2026-12-09T18:00", { uid: "s", recurrenceId: "2026-12-08T17:00", end: "2026-12-09T19:00" });
    const cancelled = ev("Swim", "2026-12-22T17:00", { uid: "s", recurrenceId: "2026-12-22T17:00", cancelled: true });
    const occ = expand([swim, moved, cancelled], "2026-12-01", "2026-12-31");
    expect(occ.map((o) => o.start)).toEqual(["2026-12-01T17:00", "2026-12-09T18:00", "2026-12-29T17:00"]);
    expect(occ[2].end).toBe("2026-12-29T18:00");
  });
  it("an evening event that runs past midnight ends the next day", () => {
    const party = ev("NYE", "2026-12-31T21:00", { end: "2027-01-01T01:00" });
    const occ = expand([party], "2026-12-01", "2027-01-31");
    expect(occ[0].lastDay).toBe("2027-01-01");
  });
  it("all-day events come before timed ones on the same day", () => {
    const occ = expand([ev("Lunch", "2026-12-10T12:00"), ev("Holiday", "2026-12-10")], "2026-12-10", "2026-12-10");
    expect(occ.map((o) => o.event.title)).toEqual(["Holiday", "Lunch"]);
  });
});
