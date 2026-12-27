import clsx from "clsx";
import { Check, CircleAlert, Download, Pencil, Plus, Receipt, Undo2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button, Field, IconButton, Notice, Segmented, Select, TextInput, Toggle } from "../components/ui";
import {
  billProblems, CATEGORIES, exportCsv, markPaid, money, newBill, nextDue, repeatText, REPEAT_PRESETS, skipDue, statusOf, summarize, undoLast, UNIT_LABEL,
  type Bill, type Unit,
} from "../lib/bills";
import { useBills } from "../lib/billsStore";
import { daysBetween, formatDay, todayStr } from "../lib/calendar";
import { saveMade } from "../lib/saveFile";

const CURRENCIES = ["₹", "$", "€", "£", "¥", "AED", "S$", "A$", "C$"];
const REMIND_CHOICES: { days: number; label: string }[] = [
  { days: 0, label: "On the day" },
  { days: 1, label: "1 day before" },
  { days: 3, label: "3 days before" },
  { days: 7, label: "1 week before" },
  { days: 14, label: "2 weeks before" },
  { days: 30, label: "1 month before" },
];
const QUICK: { name: string; category: string; amount?: number; repeat: Bill["repeat"]; remind?: number[] }[] = [
  { name: "Electricity bill", category: "Electricity, water & gas", repeat: { every: 1, unit: "month" } },
  { name: "Mobile recharge", category: "Phone & internet", repeat: { every: 1, unit: "month" } },
  { name: "Broadband", category: "Phone & internet", repeat: { every: 1, unit: "month" } },
  { name: "Rent", category: "Home & rent", repeat: { every: 1, unit: "month" }, remind: [3, 0] },
  { name: "School fees", category: "School & courses", repeat: { every: 3, unit: "month" } },
  { name: "Insurance premium", category: "Insurance", repeat: { every: 1, unit: "year" }, remind: [30, 7, 0] },
  { name: "Car insurance", category: "Vehicle", repeat: { every: 1, unit: "year" }, remind: [30, 7, 0] },
  { name: "Streaming subscription", category: "Subscriptions", repeat: { every: 1, unit: "month" } },
  { name: "Passport / licence renewal", category: "Documents & licences", repeat: null, remind: [60, 30, 7] },
];

const when = (days: number | null) => (days === null ? "" : days === 0 ? "today" : days === 1 ? "tomorrow" : days === -1 ? "yesterday" : days > 0 ? `in ${days} days` : `${-days} days ago`);

export default function Bills() {
  const { doc, loaded, error, load, update, upsert, remove } = useBills();
  const [editing, setEditing] = useState<Bill | null>(null);
  const [tab, setTab] = useState<"due" | "costs" | "paid">("due");
  const [showDone, setShowDone] = useState(false);
  const today = todayStr();

  useEffect(() => {
    load();
  }, [load]);

  const sum = useMemo(() => summarize(doc.bills, today), [doc.bills, today]);
  const rows = useMemo(
    () =>
      doc.bills
        .filter((b) => !b.archived)
        .map((b) => ({ b, st: statusOf(b, today) }))
        .filter((r) => showDone || r.st.status !== "done")
        .sort((x, y) => (x.st.due ?? "9999").localeCompare(y.st.due ?? "9999") || x.b.name.localeCompare(y.b.name)),
    [doc.bills, today, showDone],
  );
  const history = useMemo(
    () => doc.bills.flatMap((b) => b.payments.map((p) => ({ b, p }))).sort((a, c) => c.p.date.localeCompare(a.p.date) || c.p.due.localeCompare(a.p.due)),
    [doc.bills],
  );
  const m = (n: number) => money(n, doc.currency);
  const hasBills = doc.bills.some((b) => !b.archived);

  if (!loaded) return null;
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-10 pb-16 pt-9">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: "color-mix(in srgb, var(--warn) 16%, transparent)", color: "var(--warn)" }}>
            <Receipt size={24} />
          </div>
          <div className="flex-1">
            <h1 className="text-[30px] font-bold tracking-tight">Bills & renewals</h1>
            <p className="mt-0.5 text-[15px] text-muted">Never miss a due date. Every bill is put on your calendar with reminders.</p>
          </div>
          <Button variant="primary" icon={<Plus size={16} />} onClick={() => setEditing(newBill())}>Add a bill</Button>
        </div>

        {error && <div className="mt-4"><Notice kind="error">{error}</Notice></div>}

        <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Overdue" value={sum.overdue.count ? m(sum.overdue.total) : "None"} sub={sum.overdue.count ? `${sum.overdue.count} bill${sum.overdue.count === 1 ? "" : "s"}` : "All caught up"} tone={sum.overdue.count ? "danger" : "ok"} />
          <Stat label="Next 7 days" value={m(sum.next7.total)} sub={`${sum.next7.count} bill${sum.next7.count === 1 ? "" : "s"}`} />
          <Stat label="This month" value={m(sum.thisMonth.left)} sub={`left to pay · ${m(sum.thisMonth.paid)} paid`} />
          <Stat label="Average per month" value={m(Math.round(sum.monthly))} sub={`${m(Math.round(sum.yearly))} a year`} />
        </div>

        <div className="mt-8 flex items-center gap-3">
          <Segmented className="w-72 shrink-0" value={tab} onChange={setTab} options={[{ value: "due", label: "To pay" }, { value: "costs", label: "Spending" }, { value: "paid", label: "Paid" }]} />
          <div className="flex-1" />
          {tab === "due" && <Toggle checked={showDone} onChange={setShowDone} label="Show finished" />}
          <Button size="sm" icon={<Download size={14} />} disabled={!hasBills} onClick={() => saveMade({ toolId: "bills", defaultName: "bills.csv", filter: { name: "Spreadsheet (CSV)", extensions: ["csv"] }, title: "Bills list (CSV)", bytes: new TextEncoder().encode(exportCsv(doc.bills, doc.currency)) })}>Export list</Button>
        </div>

        {tab === "due" && (
          <div className="mt-4">
            {!hasBills ? (
              <div className="rounded-2xl border border-dashed border-line px-6 py-10 text-center">
                <div className="text-[15px] font-semibold">Add your first bill</div>
                <p className="mx-auto mt-1 max-w-md text-sm text-muted">Pick one to start, then fill in the amount and the date it is due next.</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {QUICK.map((q) => (
                    <button key={q.name} className="h-9 rounded-xl border border-line px-3.5 text-sm text-muted hover:border-line-strong hover:text-text" onClick={() => setEditing({ ...newBill(), name: q.name, category: q.category, repeat: q.repeat, remind: q.remind ?? [3, 0] })}>
                      {q.name}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-line/70 rounded-2xl border border-line bg-panel">
                {rows.map(({ b, st }) => (
                  <li key={b.id} className="group flex items-center gap-3 px-4 py-3" data-testid="bill-row">
                    <StatusChip status={st.status} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14.5px] font-medium">{b.name}</div>
                      <div className="mt-0.5 truncate text-xs text-faint">
                        {b.category} · {repeatText(b.repeat)}{b.autopay ? " · autopay" : ""}{b.payee ? ` · ${b.payee}` : ""}
                      </div>
                    </div>
                    <div className="w-36 text-right text-sm">
                      {st.due ? (
                        <>
                          <div className={clsx("font-medium", st.status === "overdue" && "text-danger")}>{formatDay(st.due, { day: "numeric", month: "short", year: "numeric" })}</div>
                          <div className="text-xs text-faint">{when(st.days)}</div>
                        </>
                      ) : (
                        <span className="text-xs text-faint">Finished</span>
                      )}
                    </div>
                    <div className="w-24 text-right text-[14.5px] font-semibold tabular-nums">{m(b.amount)}</div>
                    <div className="flex w-[150px] items-center justify-end gap-1">
                      {st.due && (
                        <Button size="sm" variant={st.status === "overdue" || st.status === "today" ? "primary" : "secondary"} icon={<Check size={14} />} onClick={() => upsert(markPaid(b))}>
                          Paid
                        </Button>
                      )}
                      <IconButton label="Edit" onClick={() => setEditing(b)}><Pencil size={15} /></IconButton>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === "costs" && (
          <div className="mt-4 space-y-2">
            {sum.byCategory.length === 0 && <div className="rounded-2xl border border-dashed border-line px-6 py-10 text-center text-sm text-faint">Add bills to see where the money goes.</div>}
            {sum.byCategory.map((c) => (
              <div key={c.category} className="rounded-2xl border border-line bg-panel px-4 py-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{c.category} <span className="text-xs text-faint">· {c.count} bill{c.count === 1 ? "" : "s"}</span></span>
                  <span className="font-semibold tabular-nums">{m(Math.round(c.monthly))} <span className="text-xs font-normal text-faint">a month</span></span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-bg">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${sum.monthly ? Math.max(2, (c.monthly / sum.monthly) * 100) : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "paid" && (
          <div className="mt-4">
            {history.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line px-6 py-10 text-center text-sm text-faint">Bills you mark as paid are listed here.</div>
            ) : (
              <ul className="divide-y divide-line/70 rounded-2xl border border-line bg-panel">
                {history.slice(0, 200).map(({ b, p }, i) => (
                  <li key={b.id + p.date + p.due + i} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <span className="w-28 text-xs text-faint">{formatDay(p.date, { day: "numeric", month: "short", year: "numeric" })}</span>
                    <span className="min-w-0 flex-1 truncate">{b.name} <span className="text-xs text-faint">due {formatDay(p.due, { day: "numeric", month: "short" })}{p.auto ? " · automatic" : ""}{p.note ? ` · ${p.note}` : ""}</span></span>
                    <span className="w-24 text-right font-medium tabular-nums">{p.amount ? m(p.amount) : "—"}</span>
                    {i === history.findIndex((h) => h.b.id === b.id) ? <IconButton label="Take back this payment" onClick={() => upsert(undoLast(b))}><Undo2 size={15} /></IconButton> : <span className="w-8" />}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="mt-10 flex flex-wrap items-end gap-6 rounded-2xl border border-line bg-panel px-5 py-4">
          <Field label="Currency" className="w-32">
            <Select value={doc.currency} onChange={(v) => update((d) => ({ ...d, currency: v }))} options={CURRENCIES.map((c) => ({ value: c, label: c }))} />
          </Field>
          <Field label="Reminder time" className="w-36">
            <TextInput type="time" value={doc.remindTime} onChange={(e) => e.target.value && update((d) => ({ ...d, remindTime: e.target.value }))} />
          </Field>
          <p className="max-w-md text-xs leading-relaxed text-faint">Due dates appear in your calendar as “Bills & renewals” and are included in the .ics file when you export with that option. Reminders are shown while Fam Jam is open.</p>
        </div>
      </div>

      {editing && (
        <Editor
          bill={editing}
          isNew={!doc.bills.some((b) => b.id === editing.id)}
          currency={doc.currency}
          onClose={() => setEditing(null)}
          onSave={(b) => {
            upsert(b);
            setEditing(null);
          }}
          onDelete={() => {
            remove(editing.id);
            setEditing(null);
          }}
          onArchive={() => {
            upsert({ ...editing, archived: true });
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: "danger" | "ok" }) {
  return (
    <div className="rounded-2xl border border-line bg-panel px-4 py-3.5">
      <div className="text-xs font-medium text-faint">{label}</div>
      <div className={clsx("mt-1 text-[22px] font-bold tabular-nums tracking-tight", tone === "danger" && "text-danger", tone === "ok" && "text-ok")}>{value}</div>
      <div className="mt-0.5 text-xs text-muted">{sub}</div>
    </div>
  );
}

function StatusChip({ status }: { status: "overdue" | "today" | "soon" | "later" | "done" }) {
  const map = {
    overdue: ["Overdue", "var(--danger)"],
    today: ["Due today", "var(--warn)"],
    soon: ["This week", "var(--warn)"],
    later: ["Later", "var(--faint)"],
    done: ["Done", "var(--ok)"],
  } as const;
  const [text, color] = map[status];
  return (
    <span className="inline-flex h-6 w-[78px] shrink-0 items-center justify-center rounded-md text-[11px] font-semibold" style={{ color, background: `color-mix(in srgb, ${color} 15%, transparent)` }}>
      {status === "overdue" && <CircleAlert size={12} className="mr-1" />}
      {text}
    </span>
  );
}

function Editor({ bill, isNew, currency, onClose, onSave, onDelete, onArchive }: { bill: Bill; isNew: boolean; currency: string; onClose: () => void; onSave: (b: Bill) => void; onDelete: () => void; onArchive: () => void }) {
  const [b, setB] = useState<Bill>(bill);
  const [amountText, setAmountText] = useState(bill.amount ? String(bill.amount) : "");
  const [shown, setShown] = useState(false);
  const preset = REPEAT_PRESETS.find((p) => JSON.stringify(p.freq) === JSON.stringify(b.repeat))?.id ?? "custom";
  const set = <K extends keyof Bill>(k: K, v: Bill[K]) => setB((x) => ({ ...x, [k]: v }));
  const parsed = Number(amountText.replace(/[,\s₹$€£]/g, "")) || 0;
  const draft: Bill = { ...b, amount: parsed };
  const problems = billProblems(draft);
  const next = nextDue(draft);
  const toggleRemind = (d: number) => set("remind", b.remind.includes(d) ? b.remind.filter((x) => x !== d) : [...b.remind, d].sort((x, y) => y - x));

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/50" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="flex h-full w-[460px] flex-col border-l border-line bg-panel shadow-2xl" role="dialog" aria-label={isNew ? "Add a bill" : "Edit bill"}>
        <div className="flex items-center gap-2 border-b border-line px-5 py-4">
          <h2 className="flex-1 text-[17px] font-semibold">{isNew ? "Add a bill" : "Edit bill"}</h2>
          <IconButton label="Close" onClick={onClose}><X size={18} /></IconButton>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          <Field label="Name"><TextInput autoFocus value={b.name} onChange={(e) => set("name", e.target.value)} placeholder="Electricity bill" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={`Amount (${currency})`}><TextInput inputMode="decimal" value={amountText} onChange={(e) => setAmountText(e.target.value)} placeholder="1,250" /></Field>
            <Field label="Kind"><Select value={b.category} onChange={(v) => set("category", v)} options={CATEGORIES.map((c) => ({ value: c, label: c }))} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label={b.cycle > 0 ? "Next due date" : "First due date"} hint={b.cycle > 0 ? "Counted from the date it first fell due." : undefined}>
              <TextInput type="date" value={b.start} onChange={(e) => set("start", e.target.value)} disabled={b.cycle > 0} />
            </Field>
            <Field label="Repeats">
              <Select
                value={preset}
                onChange={(v) => set("repeat", v === "custom" ? { every: 2, unit: "month" } : REPEAT_PRESETS.find((p) => p.id === v)!.freq)}
                options={[...REPEAT_PRESETS.map((p) => ({ value: p.id, label: p.label })), { value: "custom", label: "Other…" }]}
              />
            </Field>
          </div>
          {preset === "custom" && b.repeat && (
            <div className="flex items-center gap-2 text-sm text-muted">
              Every
              <TextInput className="w-20" type="number" min={1} max={999} value={b.repeat.every} onChange={(e) => set("repeat", { ...b.repeat!, every: Math.max(1, Math.floor(Number(e.target.value)) || 1) })} />
              <Select className="w-32" value={b.repeat.unit} onChange={(v) => set("repeat", { ...b.repeat!, unit: v as Unit })} options={(Object.keys(UNIT_LABEL) as Unit[]).map((u) => ({ value: u, label: UNIT_LABEL[u][1] }))} />
            </div>
          )}
          {b.repeat && (
            <Field label="Last due date (optional)" hint="For a loan or a course that ends, like the final EMI.">
              <TextInput type="date" value={b.end ?? ""} onChange={(e) => set("end", e.target.value || null)} />
            </Field>
          )}
          <Field label="Remind me">
            <div className="flex flex-wrap gap-2">
              {REMIND_CHOICES.map((r) => (
                <button key={r.days} onClick={() => toggleRemind(r.days)} className={clsx("h-8 rounded-lg border px-3 text-[13px] transition-colors", b.remind.includes(r.days) ? "border-accent bg-accent/15 text-text" : "border-line text-muted hover:text-text")}>
                  {r.label}
                </button>
              ))}
            </div>
          </Field>
          <Toggle checked={b.autopay} onChange={(v) => set("autopay", v)} label="Paid automatically" hint="Marked as paid on the due date (bank standing instruction, auto-debit). You can still take it back." />
          <Field label="Pay to (optional)"><TextInput value={b.payee} onChange={(e) => set("payee", e.target.value)} placeholder="Company, account or UPI ID" /></Field>
          <Field label="Notes (optional)"><textarea value={b.notes} onChange={(e) => set("notes", e.target.value)} rows={2} placeholder="Account number, customer ID…" className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-accent" /></Field>
          {shown && <Notice kind="warn">{problems.join(" ")}</Notice>}
          {!problems.length && next && <p className="text-xs text-faint">Next due {formatDay(next, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} ({when(daysBetween(todayStr(), next))}).</p>}
        </div>
        <div className="flex items-center gap-2 border-t border-line p-4">
          {!isNew && (
            <>
              <Button variant="danger" size="sm" onClick={() => confirm(`Delete “${b.name}” and its payment history?`) && onDelete()}>Delete</Button>
              <Button size="sm" onClick={onArchive}>Archive</Button>
            </>
          )}
          <div className="flex-1" />
          {!isNew && b.cycle > 0 && b.repeat && nextDue(b) && <Button size="sm" variant="ghost" onClick={() => onSave(skipDue(b))}>Skip next</Button>}
          <Button variant="primary" onClick={() => (problems.length ? setShown(true) : onSave(draft))}>Save</Button>
        </div>
      </div>
    </div>
  );
}

