import clsx from "clsx";
import { Copy, PartyPopper, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { upcoming } from "../components/MiniCalendar";
import { Button, IconButton, Notice, Segmented } from "../components/ui";
import { dayOf, daysBetween, formatDay, todayStr } from "../lib/calendar";
import { designById } from "../lib/invites/designs";
import { countGuests } from "../lib/invites/guests";
import { copyInvite, newInvite, title, type CardKind, type Invite } from "../lib/invites/model";
import { occasionById, occasionOf, occasionsFor } from "../lib/invites/occasions";
import { countdown } from "../lib/invites/share";
import { useInvites } from "../lib/invites/store";
import { useStore } from "../lib/store";
import { CardCanvas } from "./invites/CardCanvas";
import { Editor } from "./invites/Editor";

export default function Invites() {
  const { doc, loaded, error, load, upsert, remove } = useInvites();
  const events = useStore((s) => s.events);
  const [kind, setKind] = useState<CardKind>("invite");
  const [occasion, setOccasion] = useState<string>("");
  const [open, setOpen] = useState<{ i: Invite; isNew: boolean } | null>(null);
  const [gone, setGone] = useState<Invite | null>(null);
  const today = todayStr();
  useEffect(() => { load(); }, [load]);

  const list = useMemo(() => occasionsFor(kind), [kind]);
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
  const shown = occasion ? list.filter((o) => o.id === occasion) : list;
  const cards = occasion && shown.length ? shown[0].designs.map((d) => ({ o: shown[0], d })) : shown.map((o) => ({ o, d: o.designs[0] }));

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
                        {o.invite?.length && <button className="hover:underline" onClick={() => start("invite", o.id, o.designs[0], { who: s.who, date: s.day })}>Invite</button>}
                        {o.wish?.length && <button className="hover:underline" onClick={() => start("wish", o.id, o.designs[0], { who: s.who })}>Send wishes</button>}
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

        <section className="mt-9">
          <div className="flex items-center gap-4">
            <h2 className="flex-1 text-xl font-bold tracking-tight">Make a new card</h2>
            <Segmented value={kind} onChange={(k) => { setKind(k); if (occasion && !occasionById(occasion)[k]?.length) setOccasion(""); }} options={[{ value: "invite", label: "Invitations" }, { value: "wish", label: "Wishes" }]} />
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Occasion">
            {[{ id: "", label: "All", emoji: "" }, ...list].map((o) => (
              <button key={o.id} role="radio" aria-checked={occasion === o.id} onClick={() => setOccasion(o.id)} className={clsx("h-8 rounded-full border px-3 text-[13px]", occasion === o.id ? "border-accent bg-accent-soft text-text" : "border-line text-muted hover:border-line-strong hover:text-text")}>{o.emoji} {o.label}</button>
            ))}
          </div>
          <ul className="mt-5 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {cards.map(({ o, d }) => (
              <li key={`${kind}${o.id}${d}`}>
                <button className="group block w-full text-left" onClick={() => start(kind, o.id, d)} data-testid="design-card">
                  <div className="overflow-hidden rounded-xl border border-line transition-transform group-hover:-translate-y-0.5 group-hover:border-line-strong">
                    <CardCanvas invite={sample(kind, o.id, d, o.whoExample)} width={240} countryCode="91" label={`${o.label}, ${designById(d).name}`} />
                  </div>
                  <div className="mt-2 text-sm font-medium">{occasion ? designById(d).name : `${o.emoji} ${o.label}`}</div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

/** A filled-in example, so the thumbnails look like the real thing. */
function sample(kind: CardKind, occasion: string, design: string, who = ""): Invite {
  const year = +todayStr().slice(0, 4) + 1;
  return { ...newInvite(kind, occasion, design, { who }), id: "sample", created: 0, updated: 0, ...(kind === "invite" ? { date: `${year}-03-20`, start: "18:00", venue: "Our home" } : { words: { from: "With love from all of us" } }) };
}
