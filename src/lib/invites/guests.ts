// The guest list: reading names from pasted text or a contacts file, counting heads, and a spreadsheet export.
import { newId } from "../ids";
import type { Guest, GuestStatus } from "./model";

export const STATUS_LABEL: Record<GuestStatus, string> = { waiting: "No reply yet", yes: "Coming", maybe: "Maybe", no: "Can't come" };

export const newGuest = (name = "", contact = "", party = 1): Guest => ({ id: newId(), name, contact, party, status: "waiting", sentAt: 0, note: "" });

const EMAIL = /[^\s<>()[\]\\,;:"@]+@[^\s<>()[\]\\,;:"@]+\.[^\s<>()[\]\\,;:"@]{2,}/;
const PHONE = /(?:\+|00)?\(?\d[\d\s().-]{5,}\d/;
export const isEmail = (s: string) => new RegExp(`^${EMAIL.source}$`).test(s.trim());

/** Digits with the country code, as WhatsApp wants them, or "" when it can't be a phone number. */
export function phoneDigits(raw: string, countryCode: string): string {
  const t = raw.trim();
  if (!t || t.includes("@")) return "";
  let d = t.replace(/\D/g, "");
  const cc = countryCode.replace(/\D/g, "");
  if (t.startsWith("+")) { /* complete */ }
  else if (t.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = cc + d.replace(/^0+/, "");
  else if (cc && d.length <= 10) d = cc + d;
  return d.length >= 8 && d.length <= 15 ? d : "";
}

/**
 * One guest per line: "Anita Rao, 98765 43210, 4". The number of people is optional
 * and can also be written "x4", "(4)" or "+3" (the guest and three more).
 */
export function parseGuests(text: string): Guest[] {
  const out: Guest[] = [];
  for (const raw of text.split(/\r?\n/)) {
    let line = raw.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim();
    if (!line) continue;
    let contact = "";
    const mail = EMAIL.exec(line);
    if (mail) {
      contact = mail[0];
      line = line.replace(/<[^>]*>/, " ").replace(mail[0], " ");
    }
    const tel = PHONE.exec(line);
    if (tel && tel[0].replace(/\D/g, "").length >= 7) {
      if (!contact) contact = tel[0].trim();
      line = line.replace(tel[0], " ");
    }
    let party = 1;
    const n = /(?:^|[\s,;\t(])(?:x\s*(\d{1,2})|\((\d{1,2})\)|\+\s*(\d{1,2})|(\d{1,2}))\s*\)?\s*(?:people|persons|pax)?\s*[,;]?\s*$/i.exec(line);
    if (n) {
      party = n[3] ? +n[3] + 1 : +(n[1] ?? n[2] ?? n[4]);
      line = line.slice(0, n.index);
    }
    const name = line.replace(/["\t;,]+/g, " ").replace(/\s+/g, " ").replace(/^[\s-]+|[\s:-]+$/g, "").trim();
    if (!name && !contact) continue;
    out.push(newGuest(name || contact, contact, Math.max(1, Math.min(99, party))));
  }
  return out;
}

/** Quoted CSV cells, with commas or semicolons. */
function csvRows(text: string): string[][] {
  const sep = (text.split(/\r?\n/)[0].match(/;/g)?.length ?? 0) > (text.split(/\r?\n/)[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}

export function guestsFromCsv(text: string): Guest[] {
  const rows = csvRows(text.replace(/^\uFEFF/, ""));
  if (!rows.length) return [];
  const head = rows[0].map((h) => h.toLowerCase());
  const find = (...res: RegExp[]) => { for (const re of res) { const i = head.findIndex((h) => re.test(h)); if (i >= 0) return i; } return -1; };
  const first = find(/^(first|given) name$/);
  const last = find(/^(last|family) name$/, /^surname$/);
  const name = find(/^(full |display )?name$/, /^guest$/, /^guest name$/);
  if (name < 0 && first < 0) return parseGuests(rows.map((r) => r.join(", ")).join("\n"));
  const phone = find(/^phone 1 - value$/, /mobile/, /phone(?!.*(type|label))/, /whatsapp/, /^contact$/);
  const mail = find(/^e-?mail 1 - value$/, /e-?mail(?!.*(type|label))/);
  const party = find(/^(party|people|guests|count|pax|number of people|group size)$/);
  return rows.slice(1).flatMap((r) => {
    const get = (i: number) => (i >= 0 ? (r[i] ?? "") : "");
    const who = get(name) || `${get(first)} ${get(last)}`.trim();
    // Google puts several numbers in one cell, split by " ::: ".
    const contact = (get(phone) || get(mail)).split(" ::: ")[0];
    return who || contact ? [newGuest(who || contact, contact, Math.max(1, Math.min(99, parseInt(get(party)) || 1)))] : [];
  });
}

export function guestsFromVcf(text: string): Guest[] {
  const lines = text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n");
  const un = (s: string) => s.replace(/\\n/gi, " ").replace(/\\([\\,;])/g, "$1").trim();
  const out: Guest[] = [];
  let c: { fn: string; n: string; tel: string; cell: boolean; mail: string } | null = null;
  for (const l of lines) {
    if (/^BEGIN:VCARD/i.test(l)) c = { fn: "", n: "", tel: "", cell: false, mail: "" };
    else if (/^END:VCARD/i.test(l)) {
      const name = c && (c.fn || c.n);
      if (c && name) out.push(newGuest(name, c.tel || c.mail));
      c = null;
    } else if (c) {
      const m = /^(?:[\w-]+\.)?([A-Z-]+)((?:;[^:]*)?):(.*)$/i.exec(l);
      if (!m) continue;
      const key = m[1].toUpperCase();
      if (key === "FN") c.fn = un(m[3]);
      else if (key === "N") c.n = m[3].split(/(?<!\\);/).slice(0, 2).reverse().map(un).join(" ").trim();
      else if (key === "EMAIL" && !c.mail) c.mail = un(m[3]);
      else if (key === "TEL") {
        const cell = /cell|mobile|iphone/i.test(m[2]);
        if (!c.tel || (cell && !c.cell)) { c.tel = un(m[3]).replace(/^tel:/i, ""); c.cell = cell; }
      }
    }
  }
  return out;
}

const keyOf = (g: Guest) => (g.contact.includes("@") ? g.contact.toLowerCase() : g.contact.replace(/\D/g, "").slice(-9)) || g.name.toLowerCase();

/** Add people who aren't on the list yet (same number, e-mail, or name when there is neither). */
export function addGuests(list: Guest[], more: Guest[]): { list: Guest[]; added: number; already: number } {
  const seen = new Set(list.map(keyOf));
  const names = new Set(list.map((g) => g.name.toLowerCase()));
  const fresh = more.filter((g) => {
    const k = keyOf(g);
    if (seen.has(k) || (!g.contact && names.has(g.name.toLowerCase()))) return false;
    seen.add(k);
    names.add(g.name.toLowerCase());
    return true;
  });
  return { list: [...list, ...fresh], added: fresh.length, already: more.length - fresh.length };
}

export function countGuests(list: Guest[]) {
  const sum = (s: GuestStatus) => list.filter((g) => g.status === s).reduce((n, g) => n + g.party, 0);
  return { invited: list.reduce((n, g) => n + g.party, 0), groups: list.length, yes: sum("yes"), maybe: sum("maybe"), no: sum("no"), waiting: sum("waiting"), sent: list.filter((g) => g.sentAt).length };
}

export function guestsCsv(list: Guest[]): string {
  const cell = (s: string) => {
    // A leading =, +, - or @ would run as a formula in a spreadsheet; phone numbers keep their +.
    const safe = /^[=@\t]|^[+-](?![\d\s().-]*$)/.test(s) ? `'${s}` : s;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const rows = [["Name", "Contact", "People", "Reply", "Message sent", "Note"], ...list.map((g) => [g.name, g.contact, String(g.party), STATUS_LABEL[g.status], g.sentAt ? "Yes" : "No", g.note])];
  return "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
