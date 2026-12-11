import { describe, expect, it } from "vitest";
import { blankEvent, type CalEvent } from "../lib/calendar";
import { alarmChoices, alarmLabel, dueAlarms, localMs, whenPhrase } from "../lib/reminders";

const ev = (o: Partial<CalEvent>): CalEvent => ({ ...blankEvent("2026-12-11"), uid: "u1", title: "Thing", ...o });
const at = (s: string) => localMs(s);

describe("reminders", () => {
  it("rings once, at start minus the lead time", () => {
    const e = ev({ allDay: false, start: "2026-12-11T16:30", alarms: [30] });
    expect(dueAlarms([e], at("2026-12-11T15:00"), at("2026-12-11T15:59"))).toHaveLength(0);
    const d = dueAlarms([e], at("2026-12-11T15:00"), at("2026-12-11T16:00"));
    expect(d).toHaveLength(1);
    expect(d[0].at).toBe(at("2026-12-11T16:00"));
    // a window that begins exactly when it rang does not count it again
    expect(dueAlarms([e], at("2026-12-11T16:00"), at("2026-12-11T17:00"))).toHaveLength(0);
  });
  it("all-day: negative minutes mean the same day at that time", () => {
    const e = ev({ allDay: true, start: "2026-12-11", alarms: [-540, 1440 - 540] });
    const d = dueAlarms([e], at("2026-12-09T00:00"), at("2026-12-12T00:00"));
    expect(d.map((x) => x.at)).toEqual([at("2026-12-10T09:00"), at("2026-12-11T09:00")]);
  });
  it("repeating events ring on every repeat", () => {
    const e = ev({ allDay: false, start: "2026-12-01T07:00", repeat: "FREQ=WEEKLY", alarms: [15] });
    const d = dueAlarms([e], at("2026-12-07T00:00"), at("2026-12-22T00:00"));
    expect(d.map((x) => x.at)).toEqual([at("2026-12-08T06:45"), at("2026-12-15T06:45")]);
    expect(new Set(d.map((x) => x.key)).size).toBe(2);
  });
  it("long lead times (a month before) are found", () => {
    const e = ev({ allDay: true, start: "2027-01-20", alarms: [30 * 1440 - 540] });
    const d = dueAlarms([e], at("2026-12-20T00:00"), at("2026-12-22T00:00"));
    expect(d).toHaveLength(1);
    expect(d[0].at).toBe(at("2026-12-21T09:00"));
  });
  it("ignores cancelled events and events with no reminders", () => {
    expect(dueAlarms([ev({ alarms: [] }), ev({ alarms: [0], cancelled: true })], at("2026-12-01T00:00"), at("2026-12-30T00:00"))).toEqual([]);
  });
  it("skips a repeat the person deleted", () => {
    const e = ev({ allDay: false, start: "2026-12-01T07:00", repeat: "FREQ=DAILY", alarms: [0], skip: ["2026-12-03T07:00", "2026-12-03"] });
    const d = dueAlarms([e], at("2026-12-01T12:00"), at("2026-12-05T00:00"));
    expect(d.some((x) => x.start.startsWith("2026-12-03"))).toBe(false);
    expect(d).toHaveLength(2); // 2nd and 4th; the 3rd was deleted
  });
  it("describes when in plain words", () => {
    const e = ev({ allDay: false, start: "2026-12-11T16:30", alarms: [30] });
    const [d] = dueAlarms([e], at("2026-12-11T15:00"), at("2026-12-11T16:05"));
    expect(whenPhrase(d, at("2026-12-11T16:00"))).toMatch(/Starts in 30 minutes/);
    const [a] = dueAlarms([ev({ allDay: true, start: "2026-12-12", alarms: [1440 - 540] })], at("2026-12-11T00:00"), at("2026-12-12T00:00"));
    expect(whenPhrase(a, at("2026-12-11T09:00"))).toBe("Tomorrow");
  });
  it("labels choices and odd values", () => {
    expect(alarmChoices(true, 540).map((c) => c.label)[0]).toBe("On the day, 9:00 am");
    expect(alarmLabel(-540, true)).toBe("On the day, 9:00 am");
    expect(alarmLabel(45, false)).toBe("45 minutes before");
    expect(alarmLabel(2880, false)).toBe("2 days before");
    expect(alarmLabel(-30, false)).toBe("30 minutes after");
  });
});
