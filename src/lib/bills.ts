// Bills & renewals: pure logic (dates, what is due, summaries, calendar events). No screens here.
import { addDays, blankEvent, daysBetween, daysInMonth, todayStr, ymd, type CalEvent } from "./calendar";

export type Unit = "day" | "week" | "month" | "year";
export type Freq = { every: number; unit: Unit };

export type Payment = { date: string; due: string; amount: number; auto?: boolean; note?: string };

export type Bill = {
  id: string;
  name: string;
  category: string;
  amount: number;
  payee: string;
  notes: string;
  link: string;
  /** First due date (the anchor every later date is counted from, so “31st” stays the 31st where a month has it). */
  start: string;
  /** null = a one-off. */
  repeat: Freq | null;
  /** Last due date, if it ends (a loan's final EMI). */
  end: string | null;
  /** How many due dates are settled (paid or skipped). The next due date is number `cycle`. */
  cycle: number;
  /** Paid by itself (standing instruction): marked as paid when the day arrives. */
  autopay: boolean;
  /** Days before the due date to be reminded. */
  remind: number[];
  member: string | null;
  payments: Payment[];
  archived: boolean;
};

export type BillsDoc = { version: 1; currency: string; bills: Bill[]; remindTime: string };

export const emptyDoc = (): BillsDoc => ({ version: 1, currency: "₹", bills: [], remindTime: "09:00" });

export const CATEGORIES = [
  "Home & rent",
  "Electricity, water & gas",
  "Phone & internet",
  "Subscriptions",
  "Insurance",
  "Loans & EMI",
  "School & courses",
  "Taxes",
  "Vehicle",
  "Documents & licences",
  "Memberships & warranties",
  "Other",
];

export const UNIT_LABEL: Record<Unit, [string, string]> = { day: ["day", "days"], week: ["week", "weeks"], month: ["month", "months"], year: ["year", "years"] };

export const REPEAT_PRESETS: { id: string; label: string; freq: Freq | null }[] = [
  { id: "once", label: "Once", freq: null },
  { id: "week", label: "Every week", freq: { every: 1, unit: "week" } },
  { id: "month", label: "Every month", freq: { every: 1, unit: "month" } },
  { id: "quarter", label: "Every 3 months", freq: { every: 3, unit: "month" } },
  { id: "half", label: "Every 6 months", freq: { every: 6, unit: "month" } },
  { id: "year", label: "Every year", freq: { every: 1, unit: "year" } },
];

export function repeatText(f: Freq | null): string {
  if (!f) return "One time";
  if (f.every === 1) return f.unit === "day" ? "Every day" : `Every ${f.unit}`;
  return `Every ${f.every} ${UNIT_LABEL[f.unit][1]}`;
}

/** A due date: `index` steps of the repeat after `start`. Month ends are handled (31 Jan → 28 Feb → 31 Mar). */
export function dueAt(start: string, repeat: Freq | null, index: number): string {
  if (!repeat || index === 0) return start;
  const n = index * repeat.every;
  if (repeat.unit === "day") return addDays(start, n);
  if (repeat.unit === "week") return addDays(start, n * 7);
  const months = repeat.unit === "month" ? n : n * 12;
  const y0 = +start.slice(0, 4);
  const m0 = +start.slice(5, 7) - 1;
  const d0 = +start.slice(8, 10);
  const total = y0 * 12 + m0 + months;
  const y = Math.floor(total / 12);
  const m = total - y * 12;
  return ymd(y, m, Math.min(d0, daysInMonth(y, m)));
}

/** The next unpaid due date, or null when there is none (a paid one-off, a finished loan, archived). */
export function nextDue(b: Bill): string | null {
  if (b.archived) return null;
  if (!b.repeat && b.cycle >= 1) return null;
  const d = dueAt(b.start, b.repeat, b.cycle);
  if (b.end && d > b.end) return null;
  return d;
}

export type Status = "overdue" | "today" | "soon" | "later" | "done";

export function statusOf(b: Bill, today = todayStr()): { status: Status; days: number | null; due: string | null } {
  const due = nextDue(b);
  if (!due) return { status: "done", days: null, due: null };
  const days = daysBetween(today, due);
  return { status: days < 0 ? "overdue" : days === 0 ? "today" : days <= 7 ? "soon" : "later", days, due };
}

const clone = (b: Bill): Bill => ({ ...b, payments: [...b.payments], remind: [...b.remind] });

/** Record a payment of the next due date. */
export function markPaid(b: Bill, o: { date?: string; amount?: number; note?: string; auto?: boolean } = {}): Bill {
  const due = nextDue(b);
  if (!due) return b;
  const n = clone(b);
  n.payments.unshift({ date: o.date ?? todayStr(), due, amount: o.amount ?? b.amount, ...(o.auto ? { auto: true } : {}), ...(o.note ? { note: o.note } : {}) });
  n.cycle += 1;
  return n;
}

/** Skip the next due date without paying (a month the bill was waived). */
export function skipDue(b: Bill): Bill {
  if (!nextDue(b)) return b;
  const n = clone(b);
  n.payments.unshift({ date: todayStr(), due: nextDue(b)!, amount: 0, note: "Skipped" });
  n.cycle += 1;
  return n;
}

/** Take back the most recent payment (a mistaken tap). */
export function undoLast(b: Bill): Bill {
  if (!b.payments.length || b.cycle === 0) return b;
  const n = clone(b);
  n.payments.shift();
  n.cycle -= 1;
  return n;
}

/** Bills on autopay are marked paid for every due date that has arrived (never more than 400 steps). */
export function applyAutopay(b: Bill, today = todayStr()): Bill {
  if (!b.autopay) return b;
  let cur = b;
  for (let i = 0; i < 400; i++) {
    const d = nextDue(cur);
    if (!d || d > today) break;
    cur = markPaid(cur, { date: d, auto: true });
  }
  return cur;
}

const PER_MONTH: Record<Unit, number> = { day: 30.4375, week: 52.1775 / 12, month: 1, year: 1 / 12 };
/** What it costs per month on average (a yearly 12,000 bill is 1,000 a month). */
export function monthlyCost(b: Bill): number {
  if (!b.repeat || b.archived) return 0;
  const per = b.repeat.unit === "month" ? 1 / b.repeat.every : b.repeat.unit === "year" ? 1 / (12 * b.repeat.every) : PER_MONTH[b.repeat.unit] / b.repeat.every;
  return b.amount * per;
}

export type Summary = {
  overdue: { count: number; total: number };
  next7: { count: number; total: number };
  thisMonth: { due: number; paid: number; left: number };
  monthly: number;
  yearly: number;
  byCategory: { category: string; monthly: number; count: number }[];
};

export function summarize(bills: Bill[], today = todayStr()): Summary {
  const active = bills.filter((b) => !b.archived);
  const month = today.slice(0, 7);
  const s: Summary = { overdue: { count: 0, total: 0 }, next7: { count: 0, total: 0 }, thisMonth: { due: 0, paid: 0, left: 0 }, monthly: 0, yearly: 0, byCategory: [] };
  const cats = new Map<string, { monthly: number; count: number }>();
  for (const b of active) {
    const st = statusOf(b, today);
    if (st.status === "overdue") {
      s.overdue.count++;
      s.overdue.total += b.amount;
    } else if (st.days !== null && st.days <= 7) {
      s.next7.count++;
      s.next7.total += b.amount;
    }
    // Everything due in the current month: paid ones count from the payment log.
    for (const p of b.payments) if (p.due.slice(0, 7) === month && p.amount > 0) s.thisMonth.paid += p.amount;
    // Unpaid dates this month (a monthly bill has one; a weekly bill several).
    for (let i = b.cycle; i < b.cycle + 60; i++) {
      const d = dueAt(b.start, b.repeat, i);
      if ((b.end && d > b.end) || d.slice(0, 7) > month || (!b.repeat && i >= 1)) break;
      if (d.slice(0, 7) === month) s.thisMonth.left += b.amount;
    }
    const mc = monthlyCost(b);
    s.monthly += mc;
    const c = cats.get(b.category) ?? { monthly: 0, count: 0 };
    c.monthly += mc;
    c.count++;
    cats.set(b.category, c);
  }
  s.thisMonth.due = s.thisMonth.paid + s.thisMonth.left;
  s.yearly = s.monthly * 12;
  s.byCategory = [...cats].map(([category, v]) => ({ category, ...v })).sort((a, b) => b.monthly - a.monthly);
  return s;
}

/** "₹1,25,000" (Indian grouping) for ₹, otherwise the usual grouping. */
export function money(n: number, currency: string): string {
  const neg = n < 0;
  const fixed = Math.abs(n).toFixed(Math.abs(n) % 1 === 0 ? 0 : 2);
  const [int, dec] = fixed.split(".");
  let grouped: string;
  if (currency === "₹" && int.length > 3) grouped = int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + int.slice(-3);
  else grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${neg ? "−" : ""}${currency}${grouped}${dec ? "." + dec : ""}`;
}

/** Reminder "N days before at HH:MM" as the minutes-before-midnight the calendar stores. */
export function remindMinutes(daysBefore: number, time: string): number {
  const t = +time.slice(0, 2) * 60 + +time.slice(3, 5);
  return daysBefore * 1440 - t;
}

const HORIZON_DAYS = 430;

/** Calendar entries for the due dates ahead (about 14 months): what the calendar shows and the reminders fire from. */
export function billEvents(bills: Bill[], doc: Pick<BillsDoc, "currency" | "remindTime">, today = todayStr()): CalEvent[] {
  const out: CalEvent[] = [];
  const horizon = addDays(today, HORIZON_DAYS);
  for (const b of bills) {
    if (b.archived) continue;
    for (let i = b.cycle; i < b.cycle + 80; i++) {
      const d = dueAt(b.start, b.repeat, i);
      if (!b.repeat && i >= 1) break;
      if (b.end && d > b.end) break;
      if (d > horizon) break;
      const lines = [`${b.category}`, `Amount: ${money(b.amount, doc.currency)}`];
      if (b.payee) lines.push(`Pay to: ${b.payee}`);
      if (b.autopay) lines.push("Paid automatically");
      if (b.notes) lines.push("", b.notes);
      out.push({
        ...blankEvent(d),
        uid: `${b.id}-${d}`,
        title: `${b.name} due (${money(b.amount, doc.currency)})`,
        allDay: true,
        start: d,
        end: null,
        notes: lines.join("\n"),
        member: b.member,
        kind: "bill",
        alarms: [...new Set(b.remind)].sort((x, y) => x - y).map((n) => remindMinutes(n, doc.remindTime)),
      });
    }
  }
  return out;
}

export function newBill(): Bill {
  return {
    id: `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name: "",
    category: "Electricity, water & gas",
    amount: 0,
    payee: "",
    notes: "",
    link: "",
    start: todayStr(),
    repeat: { every: 1, unit: "month" },
    end: null,
    cycle: 0,
    autopay: false,
    remind: [3, 0],
    member: null,
    payments: [],
    archived: false,
  };
}

/** Problems with a bill form, in plain words (empty = fine). */
export function billProblems(b: Bill): string[] {
  const p: string[] = [];
  if (!b.name.trim()) p.push("Give the bill a name.");
  if (!(b.amount >= 0) || !Number.isFinite(b.amount)) p.push("The amount must be a number.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.start)) p.push("Pick the first due date.");
  if (b.repeat && (!Number.isInteger(b.repeat.every) || b.repeat.every < 1 || b.repeat.every > 999)) p.push("“Every …” must be a whole number from 1.");
  if (b.end && b.end < b.start) p.push("The last due date is before the first.");
  return p;
}

export function exportCsv(bills: Bill[], currency: string): string {
  const q = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
  const rows = [["Name", "Category", "Amount", "Repeats", "Next due", "Autopay", "Payee", "Notes"].map(q).join(",")];
  for (const b of bills) rows.push([b.name, b.category, b.amount, repeatText(b.repeat), nextDue(b) ?? "", b.autopay ? "yes" : "no", b.payee, b.notes].map(q).join(","));
  void currency;
  return "﻿" + rows.join("\r\n") + "\r\n";
}
