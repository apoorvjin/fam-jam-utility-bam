import clsx from "clsx";
import { Download, FileUp, Trash2, Users } from "lucide-react";
import { useState } from "react";
import { Button, Field, IconButton, Notice, Section, Select, TextInput } from "../../components/ui";
import { pickFiles, readFileBytes } from "../../lib/api";
import { addGuests, countGuests, guestsCsv, guestsFromCsv, guestsFromVcf, isEmail, parseGuests, phoneDigits, STATUS_LABEL } from "../../lib/invites/guests";
import { title, type Guest, type GuestStatus, type Invite, type InvitesDoc } from "../../lib/invites/model";
import { safeName, saveMade } from "../../lib/saveFile";
import type { Change } from "./Panels";

export async function readGuestFile(path: string): Promise<Guest[]> {
  const text = new TextDecoder().decode(await readFileBytes(path)).replace(/^\uFEFF/, "");
  return /\.vcf$/i.test(path) ? guestsFromVcf(text) : guestsFromCsv(text);
}
export const addedText = (r: { added: number; already: number }) => `${r.added ? `Added ${r.added}.` : "No one new."}${r.already ? ` ${r.already} already on the list.` : ""}`;

type Filter = "all" | GuestStatus;

export function GuestsPanel({ i, change, doc, note, setNote }: { i: Invite; change: Change; doc: InvitesDoc; note: string; setNote: (s: string) => void }) {
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const invite = i.kind === "invite";
  const c = countGuests(i.guests);
  const others = doc.invites.filter((x) => x.id !== i.id && x.guests.length);
  const add = (more: Guest[]) => {
    const r = addGuests(i.guests, more);
    change((x) => ({ ...x, guests: addGuests(x.guests, more).list }));
    setNote(more.length ? addedText(r) : "No names found.");
  };
  const file = async () => {
    const paths = await pickFiles("contacts");
    try { for (const p of paths) add(await readGuestFile(p)); } catch (e: any) { setNote(String(e?.message ?? e)); }
  };
  const edit = (id: string, g: Partial<Guest>, group?: string) => change((x) => ({ ...x, guests: x.guests.map((y) => (y.id === id ? { ...y, ...g } : y)) }), group && `${group}-${id}`);
  const shown = i.guests.filter((g) => filter === "all" || g.status === filter);
  const stats: [Filter, string, number][] = [["all", "Invited", c.invited], ["yes", "Coming", c.yes], ["maybe", "Maybe", c.maybe], ["no", "Declined", c.no], ["waiting", "No reply", c.waiting]];
  return (
    <div className="space-y-6">
      {invite && i.guests.length > 0 && (
        <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Show guests">
          {stats.map(([f, label, n]) => (
            <button key={f} role="radio" aria-checked={filter === f} onClick={() => setFilter(f)} className={clsx("rounded-xl border px-1 py-2 text-center", filter === f ? "border-accent bg-accent-soft" : "border-line bg-card hover:border-line-strong")} data-testid={`count-${f}`}>
              <div className="text-lg font-bold tabular-nums">{n}</div><div className="text-[10.5px] text-muted">{label}</div>
            </button>
          ))}
        </div>
      )}
      <Section title={invite ? "Add guests" : "Who to send it to"}>
        <textarea rows={3} value={text} aria-label="Add people" onChange={(e) => setText(e.target.value)} placeholder={"One per line:\nAnita Rao, 98765 43210, 4\nKabir, kabir@example.com"} className="w-full resize-y rounded-xl border border-line bg-bg px-3 py-2 text-sm text-text placeholder:text-faint outline-none focus:border-accent" />
        <div className="flex gap-2">
          <Button variant="primary" size="sm" className="flex-1" disabled={!text.trim()} onClick={() => { add(parseGuests(text)); setText(""); }}>Add to the list</Button>
          <Button size="sm" icon={<FileUp size={14} />} onClick={file}>Contacts file</Button>
        </div>
        <p className="text-xs text-faint">{invite ? "The last number is how many people are coming together. " : ""}You can also drop a .vcf or .csv file here.</p>
        {others.length > 0 && !i.guests.length && (
          <Select value="" onChange={(id) => { const o = others.find((x) => x.id === id); if (o) add(o.guests.map((g) => ({ ...g, id: `${g.id}-${i.id}`, status: "waiting", sentAt: 0 }))); }} options={[{ value: "", label: "Copy the list from another card…" }, ...others.map((o) => ({ value: o.id, label: `${title(o)} (${o.guests.length})` }))]} />
        )}
        {note && <Notice>{note}</Notice>}
      </Section>
      {i.guests.length > 0 && (
        <Section title={filter === "all" ? "The list" : STATUS_LABEL[filter]} actions={<button className="flex items-center gap-1 text-xs text-muted hover:text-text" onClick={() => saveMade({ toolId: "invites", defaultName: `${safeName(title(i), "guests")}-guests.csv`, filter: { name: "Spreadsheet (CSV)", extensions: ["csv"] }, title: `Guest list: ${title(i)}`, bytes: new TextEncoder().encode(guestsCsv(i.guests)) }).catch((e) => setNote(String(e?.message ?? e)))}><Download size={13} /> Export</button>}>
          <ul className="space-y-2">
            {shown.map((g) => {
              const bad = g.contact.trim() && !isEmail(g.contact) && !phoneDigits(g.contact, doc.countryCode);
              return (
                <li key={g.id} className="rounded-xl border border-line bg-card p-2.5" data-testid="guest-row">
                  <div className="flex items-center gap-1.5">
                    <input aria-label="Name" value={g.name} onChange={(e) => edit(g.id, { name: e.target.value }, "gname")} className="min-w-0 flex-1 rounded-md bg-transparent px-1.5 py-1 text-sm font-medium outline-none hover:bg-bg focus:bg-bg" />
                    {invite && <label title="How many people" className="flex items-center gap-1 text-faint"><Users size={13} /><input aria-label={`People with ${g.name}`} type="number" min={1} max={99} value={g.party} onChange={(e) => edit(g.id, { party: Math.min(99, Math.max(1, Math.round(+e.target.value) || 1)) }, "gparty")} className="w-12 rounded-md border border-line bg-bg px-1.5 py-1 text-center text-xs text-text outline-none focus:border-accent" /></label>}
                    <IconButton label={`Remove ${g.name}`} onClick={() => change((x) => ({ ...x, guests: x.guests.filter((y) => y.id !== g.id) }))}><Trash2 size={14} /></IconButton>
                  </div>
                  <div className="mt-1.5 flex gap-1.5">
                    <input aria-label={`Phone or e-mail for ${g.name}`} value={g.contact} placeholder="Phone or e-mail" onChange={(e) => edit(g.id, { contact: e.target.value }, "gcontact")} className="min-w-0 flex-1 rounded-md border border-line bg-bg px-2 py-1 text-xs text-text placeholder:text-faint outline-none focus:border-accent" />
                    {invite && (
                      <select aria-label={`Reply from ${g.name}`} value={g.status} onChange={(e) => edit(g.id, { status: e.target.value as GuestStatus })} className={clsx("w-[118px] rounded-md border border-line bg-bg px-1.5 text-xs outline-none focus:border-accent", g.status === "yes" ? "text-ok" : g.status === "no" ? "text-danger" : g.status === "maybe" ? "text-warn" : "text-muted")}>
                        {(Object.keys(STATUS_LABEL) as GuestStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                      </select>
                    )}
                  </div>
                  {invite && <input aria-label={`Note about ${g.name}`} value={g.note} placeholder="Note: vegetarian, arriving late…" onChange={(e) => edit(g.id, { note: e.target.value }, "gnote")} className="mt-1.5 w-full rounded-md bg-transparent px-1.5 py-0.5 text-xs text-muted placeholder:text-faint/70 outline-none hover:bg-bg focus:bg-bg" />}
                  {bad && <div className="mt-1 px-1.5 text-xs text-warn">This doesn't look like a full phone number or e-mail.</div>}
                </li>
              );
            })}
            {!shown.length && <li className="py-3 text-center text-sm text-faint">No one here.</li>}
          </ul>
        </Section>
      )}
    </div>
  );
}

export function CountryCode({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <Field label="Your country code" hint="Added to phone numbers saved without one."><div className="flex items-center gap-2"><span className="text-sm text-muted">+</span><TextInput aria-label="Country code" value={value} inputMode="numeric" placeholder="91" onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 4))} className="w-24" /></div></Field>;
}
