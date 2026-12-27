// What goes out with the card: the message, reply and map links, and a calendar file guests can save.
import { addDays, blankEvent, daysBetween, type CalEvent } from "../calendar";
import { phoneDigits } from "./guests";
import { dateLine, dayText, endDay, isHindi, timeLine, title, word, type Guest, type Invite } from "./model";

const flat = (s: string) => s.replace(/\s+/g, " ").trim();
export const place = (i: Pick<Invite, "venue" | "address">) => [i.venue, i.address].map(flat).filter(Boolean).join(", ");

/** The address as pasted if it is a map link, else a map search for it. */
export function mapLink(i: Pick<Invite, "venue" | "address">): string {
  const url = /https?:\/\/\S+/.exec(`${i.address} ${i.venue}`)?.[0];
  if (url) return url;
  const p = place(i);
  return p ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p)}` : "";
}

const chat = (digits: string, text: string) => `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;

/** Opens a chat with the host, with the answer already typed. */
export function rsvpLink(i: Invite, countryCode: string): string {
  const d = phoneDigits(i.rsvpPhone, countryCode);
  if (!d) return "";
  return chat(d, isHindi(i) ? `${title(i)}\nनाम: \nआ रहे हैं: हाँ / नहीं\nकितने लोग: ` : `${title(i)}\nName: \nComing: yes / no\nHow many: `);
}

/** The shortest useful text: every extra letter makes the code denser and harder to scan, and Hindi letters count nine times. */
function rsvpCode(i: Invite, countryCode: string): string {
  const d = phoneDigits(i.rsvpPhone, countryCode);
  const t = title(i);
  return d ? chat(d, /^[\x20-\x7E]{1,40}$/.test(t) ? `RSVP ${t}: ` : "RSVP: ") : "";
}

export function qrTarget(i: Invite, countryCode: string): string {
  return i.qr === "rsvp" ? rsvpCode(i, countryCode) : i.qr === "map" ? mapLink(i) : "";
}

/** The message sent with the card. `guest` starts it with their name. */
export function messageText(i: Invite, countryCode: string, guest?: Pick<Guest, "name">): string {
  const hindi = isHindi(i);
  const hi = guest?.name.trim() ? (hindi ? `नमस्ते ${guest.name.trim()},` : `Hi ${guest.name.trim()},`) : i.kind === "wish" ? flat(word(i, "to")) : "";
  const top = [word(i, "kicker"), word(i, "headline")].map(flat).filter(Boolean).join(" ");
  const parts: string[] = [];
  if (hi) parts.push(hi);
  parts.push([top, flat(word(i, "message"))].filter(Boolean).join("\n"));
  if (i.kind === "invite") {
    const facts = [
      i.date && `📅 ${dateLine(i)}`,
      i.start && `🕒 ${timeLine(i)}`,
      place(i) && `📍 ${place(i)}`,
      place(i) && !/https?:\/\//.test(place(i)) && `🗺️ ${mapLink(i)}`,
      flat(i.extra) && `ℹ️ ${flat(i.extra)}`,
    ].filter(Boolean);
    if (facts.length) parts.push(facts.join("\n"));
    const reply = rsvpLink(i, countryCode);
    const by = i.rsvpBy ? dayText(i.rsvpBy, hindi) : "";
    const whom = flat(i.rsvpName);
    const ask = hindi ? `कृपया ${by ? `${by} तक ` : ""}उत्तर दें` : `Please reply${by ? ` by ${by}` : ""}`;
    if (reply) parts.push(`${ask}${whom ? (hindi ? ` (${whom})` : ` to ${whom}`) : ""}:\n${reply}`);
    else if (whom || i.rsvpPhone.trim() || by) parts.push([ask, [whom, i.rsvpPhone.trim()].filter(Boolean).join(", ")].filter(Boolean).join(": "));
  }
  const from = flat(word(i, "from"));
  if (from) parts.push(`– ${from.replace(/^[-–—]\s*/, "")}`);
  return parts.filter(Boolean).join("\n\n");
}

/** A chat with this guest (or, with no guest, a list to choose from). "" when the number can't be used. */
export function whatsappTo(i: Invite, countryCode: string, guest?: Guest): string {
  const text = messageText(i, countryCode, guest);
  if (!guest) return `https://wa.me/?text=${encodeURIComponent(text)}`;
  const d = phoneDigits(guest.contact, countryCode);
  return d ? chat(d, text) : "";
}

export function emailTo(i: Invite, countryCode: string, guest?: Guest): string {
  const subject = i.kind === "invite" ? `Invitation: ${title(i)}` : title(i);
  return `mailto:${guest ? encodeURIComponent(guest.contact.trim()).replace("%40", "@") : ""}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(messageText(i, countryCode, guest).replace(/\n/g, "\r\n"))}`;
}

// ----------------------------------------------------------------- calendar

export const calendarUid = (i: Pick<Invite, "id">) => `invite-${i.id}@fam-jam`;

/** The event for the family calendar. An event already there keeps its reminders and family member. */
export function toCalendarEvent(i: Invite, countryCode: string, existing?: CalEvent): CalEvent {
  const allDay = !i.start;
  const base = existing ?? { ...blankEvent(i.date), uid: calendarUid(i), alarms: allDay ? [900] : [1440, 120] };
  const c = i.guests.length ? `${i.guests.length} invited` : "";
  return {
    ...base,
    title: title(i),
    allDay,
    start: allDay ? i.date : `${i.date}T${i.start}`,
    end: allDay || !i.end ? null : `${endDay(i)}T${i.end}`,
    location: place(i),
    notes: [flat(word(i, "message")), flat(i.extra), c && `${c} (see Invites)`, i.rsvpPhone && `Replies to ${[flat(i.rsvpName), phoneDigits(i.rsvpPhone, countryCode) ? i.rsvpPhone.trim() : ""].filter(Boolean).join(", ")}`].filter(Boolean).join("\n"),
  };
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");

/** Lines longer than 75 bytes are folded, never in the middle of a letter. */
function fold(line: string): string {
  const enc = new TextEncoder();
  let out = "";
  let n = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (n + b > 74) { out += "\r\n "; n = 1; }
    out += ch;
    n += b;
  }
  return out;
}

/** A calendar file for guests. Times are stored in UTC, so guests in other time zones see their own time. */
export function guestIcs(i: Invite, countryCode: string, now = new Date()): string {
  const utc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const at = (day: string, time: string) => utc(new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), +time.slice(0, 2), +time.slice(3, 5)));
  const day = (d: string) => d.replace(/-/g, "");
  const reply = rsvpLink(i, countryCode);
  const l = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Fam Jam Utility Bam//Invites//EN", "METHOD:PUBLISH", "BEGIN:VEVENT", `UID:guest-${calendarUid(i)}`, `DTSTAMP:${utc(now)}`, `SEQUENCE:${Math.max(0, Math.floor((i.updated - i.created) / 1000)) % 2147483647}`];
  if (i.start) {
    l.push(`DTSTART:${at(i.date, i.start)}`);
    if (i.end) l.push(`DTEND:${at(endDay(i), i.end)}`);
    else l.push("DURATION:PT2H");
  } else l.push(`DTSTART;VALUE=DATE:${day(i.date)}`, `DTEND;VALUE=DATE:${day(addDays(i.date, 1))}`);
  l.push(`SUMMARY:${esc(title(i))}`);
  if (place(i)) l.push(`LOCATION:${esc(place(i))}`);
  const about = [flat(word(i, "message")), flat(i.extra), reply && `Reply: ${reply}`].filter(Boolean).join("\n");
  if (about) l.push(`DESCRIPTION:${esc(about)}`);
  l.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(title(i))}`, i.start ? "TRIGGER:-PT2H" : "TRIGGER:-PT15H", "END:VALARM", "END:VEVENT", "END:VCALENDAR");
  return l.map(fold).join("\r\n") + "\r\n";
}

/** "in 5 days", for the gallery. */
export function countdown(date: string, today: string): string {
  if (!date) return "";
  const n = daysBetween(today, date);
  return n === 0 ? "today" : n === 1 ? "tomorrow" : n > 1 ? `in ${n} days` : "past";
}
