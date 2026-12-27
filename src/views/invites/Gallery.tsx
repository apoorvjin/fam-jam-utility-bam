import clsx from "clsx";
import { ArrowLeft, ImagePlus, Search, X } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Button, Notice, Segmented, TextInput } from "../../components/ui";
import { pickFiles } from "../../lib/api";
import { todayStr } from "../../lib/calendar";
import { findDesigns, homeOf, searchOccasions, STYLES, type Pick, type StyleId } from "../../lib/invites/catalog";
import { DESIGNS } from "../../lib/invites/designs";
import { newInvite, type CardKind, type Invite, type Photo } from "../../lib/invites/model";
import { GROUPS, occasionById, occasionsFor, type GroupId, type Occasion } from "../../lib/invites/occasions";
import { loadCardPhoto } from "../../lib/invites/output";
import { COLOURS, type ColourName } from "../../lib/invites/palette";
import { CardCanvas } from "./CardCanvas";

const grid = "grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4";
const Chip = ({ on, set, children }: { on: boolean; set: () => void; children: ReactNode }) => (
  <button role="radio" aria-checked={on} onClick={set} className={clsx("h-8 rounded-full border px-3 text-[13px]", on ? "border-accent bg-accent-soft text-text" : "border-line text-muted hover:border-line-strong hover:text-text")}>{children}</button>
);

/** Choose what the card is for, or start from a look. */
export function Gallery({ start, own }: { start: (kind: CardKind, occasion: string, design: string, more?: Partial<Invite>) => void; own: (kind: CardKind, occasion: string, photo: Photo) => void }) {
  const [kind, setKind] = useState<CardKind>("invite");
  const [group, setGroup] = useState<GroupId | "">("");
  const [occasion, setOccasion] = useState("");
  const [query, setQuery] = useState("");
  const [style, setStyle] = useState<StyleId | "">("");
  const [colour, setColour] = useState<ColourName | "">("");
  const [error, setError] = useState("");
  const list = useMemo(() => occasionsFor(kind), [kind]);
  const o = occasion ? occasionById(occasion) : null;
  const looking = !!(query.trim() || style || colour);
  const found = useMemo(() => (o || looking ? findDesigns({ query, style, colour, first: o?.designs }) : []), [o, looking, query, style, colour]);
  const hits = !o && query.trim() ? searchOccasions(kind, query) : [];
  const clear = () => { setQuery(""); setStyle(""); setColour(""); };
  const open = (id: string) => { setOccasion(id); clear(); };

  const pick = async () => {
    const [path] = await pickFiles("image", false);
    if (!path) return;
    setError("");
    try { own(kind, occasion || "other", await loadCardPhoto(path)); } catch (e: any) { setError(String(e?.message ?? e)); }
  };

  const tile = (p: Pick, occ: Occasion) => (
    <li key={p.design.id}>
      <button className="group block w-full text-left" onClick={() => start(kind, occ.id, p.design.id, p.palette ? { palette: p.palette } : {})} data-testid="design-card" data-design={p.design.id}>
        <div className="overflow-hidden rounded-xl border border-line transition-transform group-hover:-translate-y-0.5 group-hover:border-line-strong">
          <CardCanvas invite={{ ...sample(kind, occ, p.design.id), palette: p.palette }} width={240} countryCode="91" label={`${occ.label}, ${p.design.name}`} />
        </div>
        <div className="mt-2 truncate text-sm font-medium">{p.design.name}</div>
        {!o && <div className="truncate text-xs text-faint">{occ.emoji} {occ.label}</div>}
      </button>
    </li>
  );
  const occasionTile = (x: Occasion) => (
    <li key={x.id}>
      <button className="group block w-full text-left" onClick={() => open(x.id)} data-testid="occasion-card" data-occasion={x.id}>
        <div className="overflow-hidden rounded-xl border border-line transition-transform group-hover:-translate-y-0.5 group-hover:border-line-strong">
          <CardCanvas invite={sample(kind, x, x.designs[0])} width={240} countryCode="91" label={x.label} />
        </div>
        <div className="mt-2 truncate text-sm font-medium">{x.emoji} {x.label}</div>
        <div className="text-xs text-faint">{x.designs.length === 1 ? "1 design made for this" : `${x.designs.length} designs made for this`}</div>
      </button>
    </li>
  );
  const best = o ? found.filter((p) => o.designs.includes(p.design.id)) : [];
  const rest = o ? found.filter((p) => !o.designs.includes(p.design.id)) : [];

  return (
    <section className="mt-9">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-[200px] flex-1">
          <h2 className="text-xl font-bold tracking-tight">Make a new card</h2>
          <p className="text-[13px] text-muted">{list.length} occasions, {DESIGNS.length} designs. Any design works for any occasion.</p>
        </div>
        <Button icon={<ImagePlus size={16} />} onClick={pick}>Use my own picture</Button>
        <Segmented value={kind} onChange={(k) => { setKind(k); if (o && !o[k]?.length) setOccasion(""); }} options={[{ value: "invite", label: "Invitations" }, { value: "wish", label: "Wishes" }]} />
      </div>
      {error && <div className="mt-3"><Notice kind="error">{error}</Notice></div>}

      <div className="mt-4 space-y-3 rounded-2xl border border-line bg-panel p-4">
        <div className="relative"><Search size={16} className="absolute left-3 top-3 text-faint" /><TextInput id="inv-search" aria-label="Search cards" value={query} placeholder={o ? "Search designs: gold, flowers, elephant…" : "Search: wedding, dinosaur, Onam, thank you…"} className="pl-9" onChange={(e) => setQuery(e.target.value)} /></div>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Style">
          <Chip on={!style} set={() => setStyle("")}>Any style</Chip>
          {STYLES.map((s) => <Chip key={s.id} on={style === s.id} set={() => setStyle(style === s.id ? "" : s.id)}>{s.label}</Chip>)}
        </div>
        <div className="flex items-center gap-2" role="radiogroup" aria-label="Colour">
          <Chip on={!colour} set={() => setColour("")}>Any colour</Chip>
          {COLOURS.map((c) => <button key={c.id} role="radio" aria-checked={colour === c.id} aria-label={c.label} title={c.label} onClick={() => setColour(colour === c.id ? "" : c.id)} className={clsx("h-7 w-7 rounded-full border-2", colour === c.id ? "border-accent ring-2 ring-accent-soft" : "border-line-strong hover:border-accent")} style={{ background: c.swatch }} />)}
          {looking && <button onClick={clear} className="ml-auto flex items-center gap-1 text-xs text-accent hover:underline"><X size={13} /> Clear</button>}
        </div>
      </div>

      {o ? (
        <div className="mt-6">
          <button onClick={() => { setOccasion(""); clear(); }} className="flex items-center gap-1.5 text-[13px] text-accent hover:underline"><ArrowLeft size={14} /> All occasions</button>
          <h3 className="mt-2 text-lg font-semibold">{o.emoji} {o.label}</h3>
          {best.length > 0 && <ul className={clsx("mt-4", grid)}>{best.map((p) => tile(p, o))}</ul>}
          {rest.length > 0 && <><h3 className="mt-9 text-[13px] font-semibold uppercase tracking-wide text-faint">More designs</h3><ul className={clsx("mt-4", grid)}>{rest.map((p) => tile(p, o))}</ul></>}
          {!found.length && <Nothing clear={clear} />}
        </div>
      ) : looking ? (
        <div className="mt-6 space-y-9">
          {hits.length > 0 && <div><h3 className="text-[13px] font-semibold uppercase tracking-wide text-faint">Occasions</h3><ul className={clsx("mt-4", grid)}>{hits.map(occasionTile)}</ul></div>}
          {found.length > 0 && <div><h3 className="text-[13px] font-semibold uppercase tracking-wide text-faint">Designs ({found.length})</h3><ul className={clsx("mt-4", grid)}>{found.map((p) => tile(p, occasionById(homeOf(p.design.id, kind))))}</ul></div>}
          {!hits.length && !found.length && <Nothing clear={clear} />}
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Kind of occasion">
            <Chip on={!group} set={() => setGroup("")}>All occasions</Chip>
            {GROUPS.filter((g) => list.some((x) => x.group === g.id)).map((g) => <Chip key={g.id} on={group === g.id} set={() => setGroup(g.id)}>{g.label}</Chip>)}
          </div>
          {GROUPS.filter((g) => !group || g.id === group).map((g) => {
            const here = list.filter((x) => x.group === g.id);
            return here.length > 0 && <div key={g.id} className="mt-7"><h3 className="text-lg font-semibold">{g.label}</h3><ul className={clsx("mt-4", grid)}>{here.map(occasionTile)}</ul></div>;
          })}
        </>
      )}
    </section>
  );
}

const Nothing = ({ clear }: { clear: () => void }) => <p className="mt-4 text-sm text-muted">Nothing matches that. Try a simpler word, or <button className="text-accent hover:underline" onClick={clear}>clear the search</button>.</p>;

/** A filled-in example, so the thumbnails look like the real thing. */
function sample(kind: CardKind, o: Occasion, design: string): Invite {
  const year = +todayStr().slice(0, 4) + 1;
  return { ...newInvite(kind, o.id, design, { who: o.whoExample ?? "" }), id: "sample", created: 0, updated: 0, ...(kind === "invite" ? { date: `${year}-03-20`, start: "18:00", venue: "Our home" } : { words: { from: "With love from all of us" } }) };
}
