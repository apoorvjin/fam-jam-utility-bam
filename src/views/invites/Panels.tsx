import clsx from "clsx";
import { ImagePlus, Search, SlidersHorizontal, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Field, Notice, Section, Segmented, Select, Slider, TextInput, Toggle } from "../../components/ui";
import { pickFiles } from "../../lib/api";
import { STICKERS } from "../../lib/invites/art";
import { DESIGNS, designById } from "../../lib/invites/designs";
import { FONTS } from "../../lib/invites/fonts";
import { findDesigns, STYLES, type StyleId } from "../../lib/invites/catalog";
import { paletteOf } from "../../lib/invites/palette";
import { fillName, rawWord, shapeFor, SHAPES, swapPhoto, word, type FontId, type FrameShape, type Invite, type InvitesDoc, type OwnColours, type Photo, type WordKey } from "../../lib/invites/model";
import { occasionById, wordings } from "../../lib/invites/occasions";
import { loadCardPhoto } from "../../lib/invites/output";
import { drawSticker } from "../../lib/invites/render";
import { newId } from "../../lib/ids";
import { CardCanvas } from "./CardCanvas";

export type Change = (fn: (i: Invite) => Invite, group?: string) => void;
type PanelProps = { i: Invite; change: Change; doc: InvitesDoc };

const area = "w-full resize-y rounded-xl border border-line bg-bg px-3 py-2 text-sm text-text placeholder:text-faint outline-none focus:border-accent";

const NOT_OWN = { colours: undefined, hue: undefined };

export function DesignPanel({ i, change, doc }: PanelProps) {
  const [all, setAll] = useState(false);
  const [query, setQuery] = useState("");
  const [style, setStyle] = useState<StyleId | "">("");
  const [own, setOwn] = useState(!!i.colours || !!i.hue);
  const mine = occasionById(i.occasion).designs;
  const d = designById(i.design);
  const list = all ? findDesigns({ query, style, first: mine }).map((p) => p.design) : mine.map(designById);
  // A design picked from the full list stays visible after the list is folded again.
  if (!all && !list.some((x) => x.id === d.id)) list.unshift(d);
  const p = paletteOf(i, d);
  const full = i.photo?.frame === "full";
  const paint = (key: keyof OwnColours, v: string) => change((x) => ({ ...x, colours: { ...x.colours, [key]: v } }), `colour-${key}`);
  const colour = (key: keyof OwnColours, label: string, value: string) => <label key={key} className="flex items-center justify-between gap-2 text-[13px] text-muted"><span>{label}</span><input type="color" aria-label={label} value={value} onChange={(e) => paint(key, e.target.value)} className="h-8 w-12 cursor-pointer rounded-lg border border-line bg-bg p-1" /></label>;
  return (
    <div className="space-y-6">
      <Section title="Colours" actions={<button aria-expanded={own} className="flex items-center gap-1 text-xs text-accent hover:underline" onClick={() => setOwn(!own)}><SlidersHorizontal size={12} /> Choose my own</button>}>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colours">
          {d.palettes.map((x, n) => (
            <button key={x.name} role="radio" aria-checked={i.palette === n} title={x.name} aria-label={x.name} onClick={() => change((v) => ({ ...v, palette: n, ...NOT_OWN }))}
              className={clsx("flex h-9 items-center gap-1 rounded-full border px-2", i.palette === n ? "border-accent" : "border-line hover:border-line-strong")}>
              {[x.bg, x.c[0], x.c[1] ?? x.accent, x.ink].map((c, k) => <span key={k} className="h-4 w-4 rounded-full border border-black/15" style={{ background: c }} />)}
            </button>
          ))}
        </div>
        {own && (
          <div className="space-y-2.5 rounded-xl border border-line p-3" data-testid="own-colours">
            {!full && <label className="flex items-center gap-3 text-[13px] text-muted"><span className="w-24 shrink-0">Shift all</span><Slider min={-180} max={180} step={5} value={i.hue ?? 0} onChange={(hue) => change((x) => ({ ...x, hue: hue || undefined }), "hue")} /></label>}
            {!full && colour("bg", "Paper", p.bg)}
            {colour("head", "Main line", i.colours?.head ?? (full ? (i.photo!.tone === "light" ? "#1f1f26" : "#ffffff") : (p.head ?? p.ink)))}
            {colour("ink", "Other words", i.colours?.ink ?? (full ? (i.photo!.tone === "light" ? "#1f1f26" : "#ffffff") : p.ink))}
            {colour("accent", "Small headings", p.accent)}
            {!full && p.c.slice(0, 5).map((c, n) => colour(`c${n}` as keyof OwnColours, `Drawing colour ${n + 1}`, c))}
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-faint">Words are made a little darker or lighter if they would be hard to read.</p>
              <Button size="sm" disabled={!i.colours && !i.hue} onClick={() => change((x) => ({ ...x, ...NOT_OWN }))}>Reset</Button>
            </div>
          </div>
        )}
      </Section>
      <Section title="Shape">
        <Segmented value={i.shape} onChange={(shape) => change((x) => ({ ...x, shape }))} options={SHAPES.map((s) => ({ value: s.value, label: s.label, title: s.hint }))} />
        <p className="text-xs text-faint">{SHAPES.find((s) => s.value === i.shape)!.hint}</p>
      </Section>
      <Section title="Lettering">
        <Select<FontId> value={i.font} onChange={(font) => change((x) => ({ ...x, font }))} options={[{ value: "design", label: "Best for this design" }, ...Object.entries(FONTS).map(([value, f]) => ({ value: value as FontId, label: f.label }))]} />
        <label className="flex items-center gap-3 text-[13px] text-muted"><span className="shrink-0">Text size</span><Slider min={0.75} max={1.25} step={0.05} value={i.textScale} onChange={(textScale) => change((x) => ({ ...x, textScale }), "textScale")} /></label>
      </Section>
      <Section title="Design" actions={<button className="text-xs text-accent hover:underline" onClick={() => setAll(!all)}>{all ? `Best for ${occasionById(i.occasion).label.toLowerCase()}` : `All ${DESIGNS.length} designs`}</button>}>
        {all && (
          <div className="flex gap-2">
            <div className="relative flex-1"><Search size={14} className="absolute left-3 top-3 text-faint" /><TextInput aria-label="Search designs" value={query} placeholder="Search: dinosaur, gold…" className="pl-8" onChange={(e) => setQuery(e.target.value)} /></div>
            <div className="w-[135px] shrink-0"><Select<StyleId | ""> value={style} onChange={setStyle} options={[{ value: "", label: "Any style" }, ...STYLES.map((s) => ({ value: s.id, label: s.label }))]} /></div>
          </div>
        )}
        {all && !list.length && <p className="text-[13px] text-muted">No design matches that. Try a simpler word, or another style.</p>}
        {full && <p className="text-xs text-faint">Choosing a design puts your photo in a frame again.</p>}
        <div className="grid grid-cols-3 gap-2.5">
          {list.map((x) => (
            <button key={x.id} aria-pressed={x.id === i.design && !full} onClick={() => change((v) => ({ ...v, design: x.id, ...(v.design !== x.id && { palette: 0, ...NOT_OWN }), photo: v.photo && inFrame(v.photo) }))} className={clsx("overflow-hidden rounded-lg border-2 text-left", x.id === i.design && !full ? "border-accent" : "border-transparent hover:border-line-strong")}>
              <CardCanvas invite={{ ...i, design: x.id, ...(x.id !== i.design && { palette: 0, ...NOT_OWN }), photo: i.photo && inFrame(i.photo), shape: "portrait", stickers: [], qr: "none" }} width={110} countryCode={doc.countryCode} label={x.name} />
              <div className="truncate bg-card px-1.5 py-1 text-[11px] text-muted">{x.name}</div>
            </button>
          ))}
        </div>
      </Section>
    </div>
  );
}
/** A photo that is the whole card hides the design, so it goes back in a frame when a design is chosen. */
const inFrame = (p: Photo): Photo => (p.frame === "full" ? { ...p, frame: "design", asIs: undefined } : p);

const LABELS: Record<WordKey, string> = { kicker: "Small line on top", headline: "Main line", message: "Message", to: "Greeting", from: "From" };

export function WordsPanel({ i, change, doc }: PanelProps) {
  const o = occasionById(i.occasion);
  const all = wordings(i.occasion, i.kind);
  const typed = Object.keys(i.words).some((k) => k !== "from" && k !== "to");
  const set = (key: keyof Invite) => (e: { target: { value: string } }) => { const v = e.target.value; change((x) => ({ ...x, [key]: v }), String(key)); };
  const words = (key: WordKey, more: { long?: boolean; placeholder?: string } = {}) => <WordField key={key} i={i} k={key} change={change} {...more} />;
  return (
    <div className="space-y-6">
      {all.length > 1 && (
        <Section title="Ready wording">
          <div className="space-y-1.5" role="radiogroup" aria-label="Ready wording">
            {all.map((w, n) => (
              <button key={n} role="radio" aria-checked={i.wording === n && !typed} onClick={() => change((x) => { const { from, to } = x.words; return { ...x, wording: n, words: { ...(from !== undefined && { from }), ...(to !== undefined && { to }) } }; })}
                className={clsx("block w-full rounded-xl border px-3 py-2 text-left", i.wording === n && !typed ? "border-accent bg-accent-soft" : "border-line hover:border-line-strong")}>
                <div className="truncate text-[13px] font-medium">{fillName(w.headline, i.who)}</div>
                <div className="truncate text-xs text-faint">{fillName(w.message, i.who)}</div>
              </button>
            ))}
          </div>
          {typed && <p className="text-xs text-faint">Choosing one replaces the words you typed. You can undo it.</p>}
        </Section>
      )}
      <Section title="Words on the card">
        {(o.who || rawWord(i, "headline").includes("{name}")) && <Field label={o.who || "Name"}><TextInput id="inv-who" value={i.who} placeholder={o.whoExample} onChange={set("who")} /></Field>}
        {words("kicker")}
        {words("headline", { long: true })}
        {words("message", { long: true })}
        {words("from", { placeholder: i.kind === "wish" ? "With love, the Sharma family" : "Optional: the Sharma family" })}
      </Section>
      {i.kind === "invite" && (
        <>
          <Section title="When and where">
            <Field label="Date"><TextInput id="inv-date" type="date" value={i.date} onChange={set("date")} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Starts"><TextInput id="inv-start" type="time" value={i.start} onChange={set("start")} /></Field>
              <Field label="Ends (optional)"><TextInput id="inv-end" type="time" value={i.end} onChange={set("end")} /></Field>
            </div>
            <Field label="Place"><TextInput id="inv-venue" value={i.venue} placeholder="Our home, or the hall's name" onChange={set("venue")} /></Field>
            <Field label="Address or map link" hint="A pasted map link goes in the message, not on the card."><TextInput id="inv-address" value={i.address} onChange={set("address")} /></Field>
            <Field label="Anything else"><TextInput id="inv-extra" value={i.extra} placeholder="Dress code, no gifts please…" onChange={set("extra")} /></Field>
          </Section>
          <Section title="Replies">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Reply to"><TextInput id="inv-rsvpName" value={i.rsvpName} placeholder="Name" onChange={set("rsvpName")} /></Field>
              <Field label="Phone"><TextInput id="inv-rsvpPhone" type="tel" value={i.rsvpPhone} onChange={set("rsvpPhone")} /></Field>
            </div>
            <Field label="Reply by (optional)"><TextInput id="inv-rsvpBy" type="date" value={i.rsvpBy} max={i.date || undefined} onChange={set("rsvpBy")} /></Field>
            <Field label="QR code on the card" hint={i.qr === "rsvp" ? "Scanning opens a WhatsApp chat with you, with the reply ready to fill in." : i.qr === "map" ? "Scanning opens the place in Google Maps." : "Handy on printed cards."}>
              <Select value={i.qr} onChange={(qr) => change((x) => ({ ...x, qr }))} options={[{ value: "none", label: "None" }, { value: "rsvp", label: "Reply on WhatsApp" }, { value: "map", label: "Open the map" }]} />
            </Field>
            {i.rsvpPhone.trim() && !doc.countryCode && !/^\s*(\+|00)/.test(i.rsvpPhone) && <Notice kind="warn">Add your country code (like +91) so the reply link works.</Notice>}
          </Section>
        </>
      )}
    </div>
  );
}

/** Keeps what is being typed as typed; the saved text has {name} in place of the name. */
function WordField({ i, k, change, long, placeholder }: { i: Invite; k: WordKey; change: Change; long?: boolean; placeholder?: string }) {
  const value = word(i, k);
  const on = (e: { target: { value: string } }) => { const v = e.target.value; change((x) => ({ ...x, words: { ...x.words, [k]: v } }), `word-${k}`); };
  const tidy = () => change((x) => x, `tidy-${k}`);
  return (
    <Field label={LABELS[k]}>
      {long ? <textarea id={`inv-${k}`} rows={k === "message" ? 3 : 2} value={value} placeholder={placeholder} onChange={on} onBlur={tidy} className={area} /> : <TextInput id={`inv-${k}`} value={value} placeholder={placeholder} onChange={on} onBlur={tidy} />}
    </Field>
  );
}

const EMOJI = ["🎉", "🎈", "🎁", "🥳", "❤️", "✨", "🙏", "🌸", "🎶", "🍕", "🍰", "🥂", "🐶", "🦄", "⚽", "👶"];

export function ExtrasPanel({ i, change, select }: PanelProps & { select: (id: string) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const add = (art: string) => {
    const n = i.stickers.length;
    const s = { id: newId(), art, x: n % 2 ? 0.82 : 0.18, y: 0.5 + ((n % 5) - 2) * 0.09, size: 0.16, turn: n % 2 ? 8 : -8 };
    change((x) => ({ ...x, stickers: [...x.stickers, s] }));
    select(s.id);
  };
  const pick = async () => {
    const [path] = await pickFiles("image", false);
    if (!path) return;
    setBusy(true); setError("");
    try { const p = await loadCardPhoto(path); change((x) => ({ ...x, photo: swapPhoto(x.photo, p) })); }
    catch (e: any) { setError(String(e?.message ?? e)); }
    setBusy(false);
  };
  const p = i.photo;
  const set = (c: Partial<Photo>, group: string) => change((x) => (x.photo ? { ...x, photo: { ...x.photo, ...c } } : x), group);
  const slider = (label: string, key: "size" | "zoom" | "panX" | "panY", min: number, max: number) => (
    <label className="flex items-center gap-3 text-[13px] text-muted"><span className="w-24 shrink-0">{label}</span><Slider min={min} max={max} step={0.01} value={p![key]} onChange={(v) => set({ [key]: v }, `photo-${key}`)} /></label>
  );
  return (
    <div className="space-y-6">
      <Section title="Photo">
        <div className="flex gap-2">
          <Button className="flex-1" disabled={busy} icon={<ImagePlus size={16} />} onClick={pick}>{busy ? "Opening…" : p ? "Change photo" : "Add a photo"}</Button>
          {p && <Button variant="danger" icon={<Trash2 size={15} />} onClick={() => change((x) => ({ ...x, photo: null }))}>Remove</Button>}
        </div>
        {!p && <p className="text-xs text-faint">Or drop a picture anywhere on this window.</p>}
        {error && <Notice kind="error">{error}</Notice>}
        {p && (
          <div className="space-y-2.5">
            <Select<FrameShape> value={p.frame} onChange={(frame) => set({ frame }, "frame")} options={[{ value: "design", label: "In a frame: best for this design" }, { value: "circle", label: "Circle" }, { value: "arch", label: "Arch" }, { value: "rounded", label: "Rounded" }, { value: "polaroid", label: "Instant photo" }, { value: "top", label: "Across the top" }, { value: "full", label: "The whole card" }]} />
            {p.frame === "full" && <Toggle checked={!!p.asIs} onChange={(asIs) => change((x) => ({ ...x, photo: { ...x.photo!, asIs, zoom: 1 }, ...(asIs && { shape: shapeFor(x.photo!) }) }))} label="The picture already has the words" hint="For a card finished in Canva or another app. Nothing is written on it; you can still send, print and keep a guest list here." />}
            {p.frame === "full" && !p.asIs && (
              <>
                <Segmented value={p.at ?? "bottom"} onChange={(at) => set({ at }, "photo-at")} options={[{ value: "top", label: "Words on top" }, { value: "middle", label: "Middle" }, { value: "bottom", label: "Below" }]} />
                <Segmented value={p.tone ?? "dark"} onChange={(tone) => change((x) => ({ ...x, colours: undefined, photo: { ...x.photo!, tone } }))} options={[{ value: "dark", label: "White words" }, { value: "light", label: "Dark words" }]} />
                <label className="flex items-center gap-3 text-[13px] text-muted"><span className="w-24 shrink-0">Shading</span><Slider min={0} max={0.9} step={0.05} value={p.shade ?? 0.6} onChange={(shade) => set({ shade }, "photo-shade")} /></label>
              </>
            )}
            {p.frame !== "full" && p.frame !== "top" && slider("Size", "size", 0.6, 1.6)}{slider("Zoom in", "zoom", 1, 3)}{slider("Left / right", "panX", 0, 1)}{slider("Up / down", "panY", 0, 1)}
          </div>
        )}
      </Section>
      <Section title="Stickers">
        <div className="grid grid-cols-6 gap-1.5">
          {STICKERS.map((s) => <button key={s.id} aria-label={`Add ${s.label}`} title={s.label} onClick={() => add(s.id)} className="flex aspect-square items-center justify-center rounded-lg border border-line bg-card hover:border-line-strong"><StickerIcon art={s.id} /></button>)}
          {EMOJI.map((e) => <button key={e} aria-label={`Add ${e}`} onClick={() => add(e)} className="flex aspect-square items-center justify-center rounded-lg border border-line bg-card text-xl hover:border-line-strong">{e}</button>)}
        </div>
        <EmojiBox add={add} />
        <p className="text-xs text-faint">Drag a sticker on the card to move it. Click it to change its size or remove it.</p>
      </Section>
    </div>
  );
}

function EmojiBox({ add }: { add: (s: string) => void }) {
  const [v, setV] = useState("");
  const go = () => { const t = v.trim(); if (t) add([...t].slice(0, 8).join("")); setV(""); };
  return (
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); go(); }}>
      <TextInput value={v} placeholder="Or paste any emoji" aria-label="Any emoji" onChange={(e) => setV(e.target.value)} />
      <Button type="submit" disabled={!v.trim()}>Add</Button>
    </form>
  );
}

function StickerIcon({ art }: { art: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 72, 72); c.translate(36, 36); drawSticker(c, art, 62);
  }, [art]);
  return <canvas ref={ref} width={72} height={72} className="h-9 w-9" />;
}
