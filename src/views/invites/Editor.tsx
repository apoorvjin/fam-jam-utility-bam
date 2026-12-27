import clsx from "clsx";
import { ArrowLeft, CircleAlert, Image as Img, Palette, Send, Type, Undo2, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, IconButton } from "../../components/ui";
import { useDropTarget } from "../../components/useJob";
import { todayStr } from "../../lib/calendar";
import type { Field, Fitted } from "../../lib/invites/layout";
import { checkInvite, setWord, swapPhoto, title, type Invite, type Sticker, type WordKey } from "../../lib/invites/model";
import { loadCardPhoto } from "../../lib/invites/output";
import { addGuests } from "../../lib/invites/guests";
import { useInvites } from "../../lib/invites/store";
import { DesignPanel, ExtrasPanel, WordsPanel, type Change } from "./Panels";
import { addedText, GuestsPanel, readGuestFile } from "./People";
import { Preview, StickerBar } from "./Preview";
import { SendPanel } from "./Send";

type Tab = "design" | "words" | "extras" | "guests" | "send";

export function Editor({ start, isNew, close }: { start: Invite; isNew: boolean; close: () => void }) {
  const { doc, upsert, update, error } = useInvites();
  const [i, setI] = useState(start);
  const [tab, setTab] = useState<Tab>(isNew ? (start.photo ? "extras" : "words") : "design");
  const [fit, setFit] = useState<Fitted | null>(null);
  const [sticker, setSticker] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const steps = useRef<Invite[]>([]);
  const last = useRef({ group: "", at: 0 });
  const live = useRef(i);

  /** One step of undo per change; quick changes to the same thing (typing, dragging) count as one. */
  const change = useCallback<Change>((fn, group = "") => {
    const before = live.current;
    let next = fn(before);
    if (group.startsWith("tidy-")) { const k = group.slice(5) as WordKey; if (before.words[k] === undefined) return; next = setWord(before, k, before.words[k]!.replaceAll("{name}", before.who.trim() || "{name}")); if (next.words[k] === before.words[k]) return; }
    if (next === before) return;
    const now = Date.now();
    const joined = group !== "" && group === last.current.group && now - last.current.at < 1500;
    last.current = { group, at: now };
    if (!joined && group !== "sent" && !group.startsWith("tidy-")) steps.current = [...steps.current.slice(-60), before];
    live.current = next;
    setI(next);
    upsert(next);
    // Remember the host for the next card.
    const keep = group === "rsvpPhone" ? { phone: next.rsvpPhone } : group === "rsvpName" ? { from: next.rsvpName } : group === "word-from" && next.kind === "wish" ? { sign: next.words.from ?? "" } : null;
    if (keep) update((d) => ({ ...d, ...keep }));
  }, [upsert, update]);
  const undo = useCallback(() => {
    const prev = steps.current.pop();
    if (!prev) return;
    // Messages already sent stay marked as sent.
    const sent = new Map(live.current.guests.map((g) => [g.id, g.sentAt]));
    const back = { ...prev, guests: prev.guests.map((g) => ({ ...g, sentAt: sent.get(g.id) || g.sentAt })) };
    last.current = { group: "", at: 0 };
    live.current = back;
    setI(back);
    upsert(back);
  }, [upsert]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName);
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); undo(); }
      if ((e.key === "Delete" || e.key === "Backspace") && !typing && sticker) { change((x) => ({ ...x, stickers: x.stickers.filter((s) => s.id !== sticker) })); setSticker(null); }
      if (e.key === "Escape") setSticker(null);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [undo, sticker, change]);

  useDropTarget(async (paths) => {
    const list = paths.filter((p) => /\.(vcf|csv)$/i.test(p));
    const pic = paths.find((p) => /\.(jpe?g|png|webp|heic|heif|bmp|gif|tiff?)$/i.test(p));
    try {
      if (list.length) {
        const more = (await Promise.all(list.map(readGuestFile))).flat();
        const r = addGuests(live.current.guests, more);
        change((x) => ({ ...x, guests: r.list }));
        setTab("guests"); setNote(more.length ? addedText(r) : "No names found in that file.");
      } else if (pic) {
        const p = await loadCardPhoto(pic);
        change((x) => ({ ...x, photo: swapPhoto(x.photo, p) }));
        setTab("extras"); setNote("");
      } else setNote("Drop a photo, or a guest list (.vcf or .csv).");
    } catch (e: any) { setNote(String(e?.message ?? e)); }
  });

  const goTo = (field: string) => {
    if (field === "guests") return setTab("guests");
    if (field === "photo") return setTab("extras");
    setTab("words");
    const id = field === "qr" ? "inv-rsvpPhone" : `inv-${field}`;
    // After the panel is on screen.
    setTimeout(() => { const el = document.getElementById(id) as HTMLInputElement | null; el?.scrollIntoView({ block: "center" }); el?.focus(); if (el && /^(text|textarea)$/.test(el.type)) el.select(); }, 30);
  };
  const problems = useMemo(() => checkInvite(i, todayStr(), fit ?? undefined), [i, fit]);
  const fixes = problems.filter((p) => p.level === "fix").length;
  const stick = (id: string, c: Partial<Sticker>) => change((x) => ({ ...x, stickers: x.stickers.map((s) => (s.id === id ? { ...s, ...c } : s)) }), `sticker-${id}`);
  const cur = i.stickers.find((s) => s.id === sticker);
  const tabs: { id: Tab; label: string; icon: typeof Send }[] = [{ id: "design", label: "Design", icon: Palette }, { id: "words", label: "Words", icon: Type }, { id: "extras", label: "Photo", icon: Img }, { id: "guests", label: i.kind === "invite" ? "Guests" : "People", icon: Users }, { id: "send", label: "Send", icon: Send }];
  const panel = { i, change, doc };

  return (
    <div className="flex h-full flex-col" data-testid="invite-editor">
      <header className="flex items-center gap-3 border-b border-line px-5 py-3">
        <IconButton label="Back to all cards" onClick={close}><ArrowLeft size={18} /></IconButton>
        <h1 className="min-w-0 flex-1 truncate text-[17px] font-semibold">{title(i)}</h1>
        <span className={clsx("text-xs", error ? "text-danger" : "text-faint")}>{error ?? (doc.invites.some((x) => x.id === i.id) ? "Saved" : "Not saved yet")}</span>
        <Button size="sm" icon={<Undo2 size={14} />} disabled={!steps.current.length} onClick={undo}>Undo</Button>
        <Button size="sm" variant="primary" icon={fixes ? <CircleAlert size={14} /> : <Send size={14} />} onClick={() => setTab("send")}>{fixes ? `${fixes} to fix` : "Send"}</Button>
      </header>
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-6">
          <div className="min-h-0 flex-1">
            <Preview invite={i} countryCode={doc.countryCode} onField={goTo as (f: Field) => void} onSticker={stick} onStickerDone={() => { last.current = { group: "", at: 0 }; }} selected={sticker} select={setSticker} onFit={setFit} />
          </div>
          {cur ? <StickerBar s={cur} change={(c) => stick(cur.id, c)} done={() => { last.current = { group: "", at: 0 }; }} remove={() => { change((x) => ({ ...x, stickers: x.stickers.filter((s) => s.id !== cur.id) })); setSticker(null); }} /> : <p className="text-center text-xs text-faint">{i.photo?.asIs && i.photo.frame === "full" ? "Your picture is used as it is. The Words tab fills in the message and calendar file." : "Click any words on the card to change them."}</p>}
        </div>
        <aside className="flex w-[380px] shrink-0 flex-col border-l border-line bg-panel">
          <div role="tablist" className="flex border-b border-line px-2">
            {tabs.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={clsx("flex flex-1 flex-col items-center gap-1 border-b-2 py-2.5 text-[11.5px] font-medium", tab === t.id ? "border-accent text-text" : "border-transparent text-muted hover:text-text")}><t.icon size={16} />{t.label}</button>
            ))}
          </div>
          <div key={tab} className="min-h-0 flex-1 overflow-y-auto p-5" role="tabpanel">
            {tab === "design" && <DesignPanel {...panel} />}
            {tab === "words" && <WordsPanel {...panel} />}
            {tab === "extras" && <ExtrasPanel {...panel} select={setSticker} />}
            {tab === "guests" && <GuestsPanel {...panel} note={note} setNote={setNote} />}
            {tab === "send" && <SendPanel {...panel} problems={problems} goTo={goTo} setCode={(countryCode) => update((d) => ({ ...d, countryCode }))} />}
          </div>
        </aside>
      </div>
    </div>
  );
}
