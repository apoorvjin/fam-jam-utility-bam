import { describe, expect, it } from "vitest";
import { applyAutopay, billEvents, billProblems, dueAt, markPaid, money, monthlyCost, newBill, nextDue, remindMinutes, skipDue, statusOf, summarize, undoLast, type Bill } from "../lib/bills";

const bill = (o: Partial<Bill> = {}): Bill => ({ ...newBill(), id: "b1", name: "Electricity", amount: 1200, start: "2026-01-31", ...o });

describe("due dates", () => {
  it("keeps the month end: 31st → 28th → 31st", () => {
    const r = { every: 1, unit: "month" as const };
    expect([0, 1, 2, 3].map((i) => dueAt("2026-01-31", r, i))).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
    expect(dueAt("2024-01-31", r, 1)).toBe("2024-02-29"); // leap year
  });
  it("handles weeks, quarters and yearly bills (even 29 Feb)", () => {
    expect(dueAt("2026-01-05", { every: 2, unit: "week" }, 3)).toBe("2026-02-16");
    expect(dueAt("2026-01-15", { every: 3, unit: "month" }, 5)).toBe("2027-04-15");
    expect(dueAt("2024-02-29", { every: 1, unit: "year" }, 1)).toBe("2025-02-28");
    expect(dueAt("2024-02-29", { every: 1, unit: "year" }, 4)).toBe("2028-02-29");
  });
});

describe("paying", () => {
  it("marking paid moves to the next date and can be undone", () => {
    let b = bill();
    b = markPaid(b, { date: "2026-01-30" });
    expect(nextDue(b)).toBe("2026-02-28");
    expect(b.payments[0]).toMatchObject({ due: "2026-01-31", amount: 1200 });
    b = undoLast(b);
    expect(nextDue(b)).toBe("2026-01-31");
    expect(b.payments).toHaveLength(0);
  });
  it("a one-off is done once paid; a loan ends at its last date", () => {
    expect(nextDue(markPaid(bill({ repeat: null })))).toBeNull();
    let loan = bill({ start: "2026-01-05", end: "2026-03-05" });
    loan = markPaid(markPaid(markPaid(loan)));
    expect(nextDue(loan)).toBeNull();
    expect(statusOf(loan).status).toBe("done");
  });
  it("skipping records no money", () => {
    const b = skipDue(bill());
    expect(b.payments[0].amount).toBe(0);
    expect(nextDue(b)).toBe("2026-02-28");
  });
  it("autopay catches up on every date that has passed", () => {
    const b = applyAutopay(bill({ start: "2026-01-10", autopay: true }), "2026-04-12");
    expect(b.payments).toHaveLength(4);
    expect(b.payments.every((p) => p.auto)).toBe(true);
    expect(nextDue(b)).toBe("2026-05-10");
    expect(applyAutopay(bill({ autopay: false }), "2030-01-01").payments).toHaveLength(0);
  });
});

describe("status and summaries", () => {
  it("tells overdue, today, soon and later apart", () => {
    const b = bill({ start: "2026-06-10", repeat: null });
    expect(statusOf(b, "2026-06-12")).toMatchObject({ status: "overdue", days: -2 });
    expect(statusOf(b, "2026-06-10").status).toBe("today");
    expect(statusOf(b, "2026-06-05").status).toBe("soon");
    expect(statusOf(b, "2026-05-01").status).toBe("later");
  });
  it("turns every kind of repeat into a monthly cost", () => {
    expect(monthlyCost(bill({ amount: 1200 }))).toBe(1200);
    expect(monthlyCost(bill({ amount: 12000, repeat: { every: 1, unit: "year" } }))).toBe(1000);
    expect(monthlyCost(bill({ amount: 3000, repeat: { every: 3, unit: "month" } }))).toBe(1000);
    expect(monthlyCost(bill({ amount: 100, repeat: { every: 1, unit: "week" } }))).toBeCloseTo(434.8, 0);
    expect(monthlyCost(bill({ repeat: null }))).toBe(0);
  });
  it("adds up what is due, overdue and paid this month", () => {
    const a = bill({ id: "a", start: "2026-06-03", amount: 500 }); // overdue
    const b = markPaid(bill({ id: "b", start: "2026-06-01", amount: 700 }), { date: "2026-06-01" }); // paid; next is July
    const c = bill({ id: "c", start: "2026-06-20", amount: 300 });
    const s = summarize([a, b, c], "2026-06-10");
    expect(s.overdue).toEqual({ count: 1, total: 500 });
    expect(s.thisMonth).toEqual({ due: 1500, paid: 700, left: 800 });
    expect(s.monthly).toBe(1500);
    expect(s.byCategory[0].category).toBe("Electricity, water & gas");
  });
});

describe("money and reminders", () => {
  it("formats rupees in lakhs and other currencies normally", () => {
    expect(money(125000, "₹")).toBe("₹1,25,000");
    expect(money(999, "₹")).toBe("₹999");
    expect(money(1234567.5, "₹")).toBe("₹12,34,567.50");
    expect(money(1234567, "$")).toBe("$1,234,567");
  });
  it("converts '3 days before at 9 am' into calendar minutes", () => {
    expect(remindMinutes(0, "09:00")).toBe(-540);
    expect(remindMinutes(3, "09:00")).toBe(3 * 1440 - 540);
    expect(remindMinutes(1, "18:30")).toBe(1440 - 1110);
  });
  it("makes calendar entries for the dates ahead, with reminders", () => {
    const ev = billEvents([bill({ start: "2026-06-05", remind: [0, 2] })], { currency: "₹", remindTime: "09:00" }, "2026-06-10");
    expect(ev[0]).toMatchObject({ kind: "bill", allDay: true, start: "2026-06-05", alarms: [-540, 2 * 1440 - 540] }); // overdue one is shown too
    expect(ev.length).toBeGreaterThanOrEqual(14);
    expect(ev.length).toBeLessThanOrEqual(16);
    expect(new Set(ev.map((e) => e.uid)).size).toBe(ev.length);
    expect(ev[1].start).toBe("2026-07-05");
    expect(billEvents([bill({ archived: true })], { currency: "₹", remindTime: "09:00" })).toEqual([]);
    expect(billEvents([markPaid(bill({ repeat: null }))], { currency: "₹", remindTime: "09:00" })).toEqual([]);
  });
  it("checks the form", () => {
    expect(billProblems({ ...newBill(), name: "" })).toContain("Give the bill a name.");
    expect(billProblems({ ...newBill(), name: "x", amount: 5, end: "2000-01-01" })).toHaveLength(1);
    expect(billProblems({ ...newBill(), name: "x", amount: 5 })).toEqual([]);
  });
});
