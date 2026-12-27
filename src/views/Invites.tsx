import { Copy, PartyPopper, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { upcoming } from "../components/MiniCalendar";
import { Button, IconButton, Notice } from "../components/ui";
import { dayOf, daysBetween, formatDay, todayStr } from "../lib/calendar";
import { countGuests } from "../lib/invites/guests";
import { copyInvite, newInvite, shapeFor, title, type CardKind, type Invite, type Photo } from "../lib/invites/model";
import { occasionById, occasionOf, wordingFor } from "../lib/invites/occasions";
import { countdown } from "../lib/invites/share";
import { useInvites } from "../lib/invites/store";
import { useStore } from "../lib/store";
import { CardCanvas } from "./invites/CardCanvas";
import { Editor } from "./invites/Editor";
import { Gallery } from "./invites/Gallery";

export default function Invites() {
  const { doc, loaded, error, load, upsert, remove } = useInvites();
  const events = useStore((s) => s.events);
  const [open, setOpen] = useState<{ i: Invite; isNew: boolean } | null>(null);
  const [gone, setGone] = useState<Invite | null>(null);
  const today = todayStr();
  useEffect(() => { load(); }, [load]);

  const soon = useMemo(() => {
    const seen = new Set<string>();
    return upcoming(events, today, 60, 80).flatMap((o) => {
      if (o.event.uid.startsWith("invite-")) return [];
      const m = occasionOf({ title: o.event.title, kind: o.event.kind ?? undefined });
      const key = `${m?.occasion}|${m?.who}`;
      if (!m || seen.has(key)) return [];
      seen.add(key);
      const day = dayOf(o.start);
      return [{ ...m, title: o.event.title, day: day < today ? today : day, days: Math.max(0, daysBetween(today, day)) }];
    }).slice(0, 6);
  }, [events, today]);

  if (error && !loaded) return <div className="p-10"><Notice kind="error">{error}</Notice></div>;
  if (!loaded) return null;
  if (open) return <Editor key={open.i.id} start={open.i} isNew={open.isNew} close={() => setOpen(null)} />;

  const start = (k: CardKind, occ: string, design: string, more: Partial<Invite> = {}) =>
    setOpen({ isNew: true, i: newInvite(k, occ, design, { ...(k === "invite" && { rsvpName: doc.from, rsvpPhone: doc.phone }), ...(k === "wish" && doc.sign && { words: { from: doc.sign } }), ...more }) });
  /** A card made from a picture of your own. */
  const own = (k: CardKind, occ: string, photo: Photo) => start(k, occ, "classic", { photo: { ...photo, frame: "full" }, shape: shapeFor(photo) });

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-10 pb-16 pt-9">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent"><PartyPopper size={24} /></div>
          <div className="flex-1">
            <h1 className="text-[30px] font-bold tracking-tight">Invites</h1>
            <p className="mt-0.5 text-[15px] text-muted">Invitations and greeting cards to send on WhatsApp, e-mail or print. No watermark, no account.</p>
          </div>
        </div>
        {error && <div className="mt-4"><Notice kind="error">{error}</Notice></div>}
        {gone && <div className="mt-4"><Notice><span className="flex items-center gap-3"><span className="flex-1">Deleted “{title(gone)}”.</span><Button size="sm" onClick={() => { upsert(gone); setGone(null); }}>Undo</Button></span></Notice></div>}

        {soon.length > 0 && (
          <section className="mt-7">
            <h2 className="text-[13px] font-semibold uppercase tracking-wide text-faint">Coming up on your calendar</h2>
            <ul className="mt-3 grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
              {soon.map((s) => {
                const o = occasionById(s.occasion);
                return (
                  <li key={`${s.title}${s.day}`} className="flex items-center gap-3 rounded-2xl border border-line bg-panel px-4 py-3" data-testid="coming-up">
                    <span className="text-2xl">{o.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{s.title}</div>
                      <div className="text-xs text-faint">{formatDay(s.day, { day: "numeric", month: "short" })} · {countdown(s.day, today)}</div>
                      <div className="mt-1.5 flex gap-3 text-xs font-medium text-accent">
                        {o.invite?.length && <button className="hover:underline" onClick={() => start("invite", o.id, o.designs[0], { who: s.who, date: s.day, wording: wordingFor(o.id, "invite", s.title) })}>Invite</button>}
                        {o.wish?.length && <button className="hover:underline" onClick={() => start("wish", o.id, o.designs[0], { who: s.who, wording: wordingFor(o.id, "wish", s.title) })}>Send wishes</button>}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {doc.invites.length > 0 && (
          <section className="mt-8">
            <h2 className="text-[13px] font-semibold uppercase tracking-wide text-faint">My cards</h2>
            <ul className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
              {[...doc.invites].sort((a, b) => b.updated - a.updated).map((i) => {
                const c = countGuests(i.guests);
                return (
                  <li key={i.id} className="group relative" data-testid="my-card">
                    <button className="block w-full text-left" onClick={() => setOpen({ i, isNew: false })}>
                      <div className="flex aspect-[1/1.4] items-center overflow-hidden rounded-xl border border-line bg-card group-hover:border-line-strong"><div className={i.shape === "story" ? "mx-auto w-[79%]" : "w-full"}><CardCanvas invite={i} width={i.shape === "story" ? 130 : 165} countryCode={doc.countryCode} label={title(i)} /></div></div>
                      <div className="mt-1.5 truncate text-[13px] font-medium">{title(i)}</div>
                      <div className="truncate text-xs text-faint">{i.kind === "wish" ? (c.groups ? `${c.sent} of ${c.groups} sent` : "Greeting") : [i.date ? `${formatDay(i.date, { day: "numeric", month: "short" })}, ${countdown(i.date, today)}` : "No date yet", c.invited && `${c.yes} coming`].filter(Boolean).join(" · ")}</div>
                    </button>
                    <div className="absolute right-1.5 top-1.5 flex gap-1 rounded-lg bg-panel/90 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                      <IconButton label={`Make a copy of ${title(i)}`} onClick={() => { const c2 = copyInvite(i); upsert(c2); setOpen({ i: c2, isNew: false }); }}><Copy size={14} /></IconButton>
                      <IconButton label={`Delete ${title(i)}`} onClick={() => { remove(i.id); setGone(i); }}><Trash2 size={14} /></IconButton>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <Gallery start={start} own={own} />
      </div>
    </div>
  );
}
