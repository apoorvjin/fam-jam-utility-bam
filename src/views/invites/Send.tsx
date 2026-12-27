import clsx from "clsx";
import { CalendarPlus, Check, CircleAlert, Copy, FileImage, Mail, MessageCircle, Printer } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Button, Notice, Section, Segmented, Select } from "../../components/ui";
import { openLink } from "../../lib/api";
import { calApi, type CalEvent } from "../../lib/calendar";
import { isEmail, phoneDigits } from "../../lib/invites/guests";
import { title, type Guest, type Invite, type InvitesDoc, type Problem } from "../../lib/invites/model";
import { cardBlob, cardPicture, printPdf, type PrintLayout } from "../../lib/invites/output";
import { calendarUid, emailTo, guestIcs, messageText, toCalendarEvent, whatsappTo } from "../../lib/invites/share";
import { safeName, saveMade } from "../../lib/saveFile";
import { useStore } from "../../lib/store";
import type { Change } from "./Panels";
import { CountryCode } from "./People";

const LAYOUTS: { value: PrintLayout; label: string; hint: string; portraitOnly?: boolean }[] = [
  { value: "card", label: "Card on its own", hint: "One card per page, for a print shop or photo paper. Links in the PDF can be tapped." },
  { value: "large", label: "One large on a sheet", hint: "Fills one sheet. Good for a door or notice board." },
  { value: "two", label: "Two on a sheet", hint: "Side by side, with marks to cut along." },
  { value: "four", label: "Four on a sheet", hint: "Small cards to hand out, with marks to cut along." },
  { value: "folded", label: "Folded card", hint: "Two pages: the outside and the inside. Print on both sides, flip on the short edge, then fold in half." },
];

export function SendPanel({ i, change, doc, problems, goTo, setCode }: { i: Invite; change: Change; doc: InvitesDoc; problems: Problem[]; goTo: (field: string) => void; setCode: (v: string) => void }) {
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [layout, setLayout] = useState<PrintLayout>("card");
  const [paper, setPaper] = useState<"a4" | "letter">(doc.countryCode === "1" ? "letter" : "a4");
  const events = useStore((s) => s.events);
  const setEvents = useStore((s) => s.setEvents);
  const openCalendar = useStore((s) => s.openCalendar);
  const invite = i.kind === "invite";
  const cc = doc.countryCode;
  const name = safeName(title(i), "card");
  const existing = events.find((e) => e.uid === calendarUid(i));
  const wanted = i.date ? toCalendarEvent(i, cc, existing) : null;
  const same = !!existing && !!wanted && (["title", "start", "end", "allDay", "location", "notes"] as (keyof CalEvent)[]).every((k) => (existing[k] || null) === (wanted[k] || null));
  const lock = useRef(false);
  const run = async (fn: () => Promise<string | null | void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setMsg(null);
    try { const t = await fn(); if (t) setMsg({ kind: "ok", text: t }); } catch (e: any) { setMsg({ kind: "error", text: String(e?.message ?? e) }); }
    lock.current = false; setBusy(false);
  };
  const save = (kind: string, ext: string, filter: string, bytes: Uint8Array | (() => Promise<Uint8Array>), suffix = "") =>
    run(async () => { const p = await saveMade({ toolId: "invites", defaultName: `${name}${suffix}.${ext}`, filter: { name: filter, extensions: [ext] }, title: `${title(i)} (${kind})`, bytes }); return p && `Saved ${p.split(/[\\/]/).pop()}.`; });
  const copyPicture = () => run(async () => {
    if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) throw new Error("This computer can't copy pictures from here. Save it as a picture instead.");
    try { await navigator.clipboard.write([new ClipboardItem({ "image/png": cardBlob(i, cc) })]); } catch { throw new Error("The picture could not be copied. Save it as a picture instead."); }
    return "Picture copied. Paste it into a chat or e-mail.";
  });
  const copyMessage = () => run(async () => {
    try { await navigator.clipboard.writeText(messageText(i, cc)); } catch { throw new Error("The message could not be copied. Select the text below and copy it."); }
    return "Message copied.";
  });
  const go = (url: string, g?: Guest) => run(async () => {
    await openLink(url);
    if (g) change((x) => ({ ...x, guests: x.guests.map((y) => (y.id === g.id ? { ...y, sentAt: Date.now() } : y)) }), "sent");
  });
  const unsent = i.guests.filter((g) => !g.sentAt).length;
  const L = LAYOUTS.find((l) => l.value === layout)!;

  return (
    <div className="space-y-6">
      {problems.length > 0 ? (
        <div className="space-y-1.5" data-testid="invite-problems">
          {problems.map((p) => (
            <button key={p.text} onClick={() => goTo(p.field)} className="flex w-full items-start gap-2 rounded-xl border border-line bg-card px-3 py-2 text-left text-[13px] hover:border-line-strong">
              <CircleAlert size={15} className={clsx("mt-0.5 shrink-0", p.level === "fix" ? "text-danger" : "text-warn")} /><span>{p.text}</span>
            </button>
          ))}
        </div>
      ) : <div className="flex items-center gap-2 text-sm text-ok" data-testid="invite-ready"><Check size={16} /> Ready to send</div>}
      {msg && <div role="status"><Notice kind={msg.kind}>{msg.text}</Notice></div>}

      <Section title="1. Get the picture">
        <div className="grid grid-cols-2 gap-2">
          <Button disabled={busy} icon={<Copy size={15} />} onClick={copyPicture}>Copy picture</Button>
          <Button disabled={busy} icon={<FileImage size={15} />} onClick={() => save("picture", "png", "PNG picture", () => cardPicture(i, cc, "png"))}>Save PNG</Button>
        </div>
        <button disabled={busy} className="text-xs text-muted hover:text-text" onClick={() => save("picture", "jpg", "JPG picture", () => cardPicture(i, cc, "jpg"))}>Save a smaller JPG instead</button>
      </Section>

      <Section title="2. Send it">
        <p className="text-xs text-faint">Each button opens a chat or e-mail with the message already written. Paste the picture in and press send.</p>
        {i.guests.length ? (
          <>
            <div className="text-xs text-muted">{unsent ? `${unsent} of ${i.guests.length} still to send` : "Everyone has been messaged"}</div>
            <ul className="max-h-72 space-y-1 overflow-y-auto">
              {i.guests.map((g) => {
                const mail = isEmail(g.contact); const chat = !mail && !!phoneDigits(g.contact, cc);
                return (
                  <li key={g.id} className="flex items-center gap-2 rounded-lg px-1 py-1" data-testid="send-row">
                    <span className={clsx("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", g.sentAt ? "border-ok text-ok" : "border-line text-transparent")}><Check size={12} /></span>
                    <span className="min-w-0 flex-1 truncate text-sm">{g.name}</span>
                    {mail ? <Small icon={<Mail size={13} />} onClick={() => go(emailTo(i, cc, g), g)}>E-mail</Small> : chat ? <Small icon={<MessageCircle size={13} />} onClick={() => go(whatsappTo(i, cc, g), g)}>WhatsApp</Small> : <button className="text-xs text-faint hover:text-text" onClick={() => goTo("guests")}>{g.contact.trim() ? "Check the number" : "Add a number"}</button>}
                  </li>
                );
              })}
            </ul>
          </>
        ) : <button className="text-xs text-accent hover:underline" onClick={() => goTo("guests")}>Add people to message them one by one</button>}
        <div className="grid grid-cols-2 gap-2">
          <Button size="sm" disabled={busy} icon={<MessageCircle size={14} />} onClick={() => go(whatsappTo(i, cc))}>Pick in WhatsApp</Button>
          <Button size="sm" disabled={busy} icon={<Mail size={14} />} onClick={() => go(emailTo(i, cc))}>New e-mail</Button>
        </div>
        <details className="rounded-xl border border-line bg-card px-3 py-2">
          <summary className="cursor-pointer text-[13px] text-muted">See the message</summary>
          <pre className="mt-2 select-text whitespace-pre-wrap break-words font-sans text-[13px]" data-testid="invite-message">{messageText(i, cc)}</pre>
          <Button size="sm" className="mt-2" disabled={busy} icon={<Copy size={13} />} onClick={copyMessage}>Copy message</Button>
        </details>
        <CountryCode value={cc} onChange={setCode} />
      </Section>

      <Section title="Print">
        <Select value={layout} onChange={setLayout} options={LAYOUTS.map((l) => ({ value: l.value, label: l.label }))} />
        <p className="text-xs text-faint">{L.hint}</p>
        {layout !== "card" && <Segmented value={paper} onChange={setPaper} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }]} />}
        <Button className="w-full" disabled={busy} icon={<Printer size={15} />} onClick={() => save("print PDF", "pdf", "PDF", () => printPdf(i, cc, layout, paper, title(i)), layout === "card" ? "" : `-${layout}`)}>{busy ? "Working…" : "Save PDF to print"}</Button>
      </Section>

      {invite && (
        <Section title="Calendar">
          {!i.date ? <p className="text-xs text-faint">Add a date first.</p> : (
            <>
              {same ? <div className="flex items-center gap-2 text-sm text-ok"><Check size={15} /> On the family calendar <button className="ml-auto text-xs text-muted hover:text-text" onClick={() => openCalendar(i.date)}>Show</button></div>
                : <Button className="w-full" disabled={busy} icon={<CalendarPlus size={15} />} onClick={() => run(async () => { setEvents(await calApi.save({ ...wanted!, modified: Date.now() })); return existing ? "Calendar updated." : "Added to the family calendar, with reminders."; })}>{existing ? "Update the family calendar" : "Add to the family calendar"}</Button>}
              <Button className="w-full" size="sm" disabled={busy} onClick={() => save("calendar file", "ics", "Calendar file", new TextEncoder().encode(guestIcs(i, cc)))}>Save a calendar file for guests</Button>
            </>
          )}
        </Section>
      )}
    </div>
  );
}

function Small({ icon, children, onClick }: { icon: ReactNode; children: ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-line bg-card px-2.5 text-xs text-muted hover:border-line-strong hover:text-text">{icon}{children}</button>;
}
