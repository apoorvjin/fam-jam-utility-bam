// Invitations and greeting cards: what is saved, the words on the card, and the checks before sending.
import { addDays, formatDay, formatTime } from "../calendar";
import { newId } from "../ids";
import { occasionById, wordings, type Wording } from "./occasions";

export type CardKind = "invite" | "wish";
export type Shape = "portrait" | "square" | "story";
export type FontId = "design" | "classic" | "script" | "brush" | "round" | "caps" | "clean";
/** "full": the photo is the whole card, with the words on top. "top": it fills the upper half. */
export type FrameShape = "design" | "circle" | "arch" | "rounded" | "polaroid" | "full" | "top";

export const SHAPES: { value: Shape; label: string; hint: string; ratio: number }[] = [
  { value: "portrait", label: "Card", hint: "5 × 7, best for printing", ratio: 1.4 },
  { value: "square", label: "Square", hint: "Chats and Instagram", ratio: 1 },
  { value: "story", label: "Phone", hint: "Full phone screen, status and stories", ratio: 16 / 9 },
];
export const ratioOf = (s: Shape) => SHAPES.find((x) => x.value === s)!.ratio;

export type GuestStatus = "waiting" | "yes" | "maybe" | "no";
export type Guest = {
  id: string;
  name: string;
  /** Phone number or e-mail address. */
  contact: string;
  /** People in the group, counting the guest. */
  party: number;
  status: GuestStatus;
  /** When a message was started for this guest (0 = not yet). */
  sentAt: number;
  note: string;
};

/** A sticker or emoji placed on the card. x, y: 0–1 of the card; size: share of the card's width; turn in degrees. */
export type Sticker = { id: string; art: string; x: number; y: number; size: number; turn: number };

export type Photo = { data: string; w: number; h: number; zoom: number; panX: number; panY: number; frame: FrameShape; size: number;
  // For a photo that fills the card. Cards saved before these existed don't have them.
  /** 0–0.9: how much the photo is darkened (or lightened) so the words can be read. */
  shade?: number;
  tone?: "dark" | "light";
  at?: "top" | "middle" | "bottom";
  /** The picture is a finished card with its own words: show it as it is. */
  asIs?: boolean;
};

/** Colours picked by hand, over the chosen palette. c0, c1…: the drawing colours. */
export type OwnColours = Partial<Record<"bg" | "ink" | "head" | "accent" | "c0" | "c1" | "c2" | "c3" | "c4", string>>;

export type WordKey = "kicker" | "headline" | "message" | "to" | "from";

export type Invite = {
  id: string;
  kind: CardKind;
  occasion: string;
  design: string;
  palette: number;
  colours?: OwnColours;
  /** −180…180: turns every colour of the palette around the colour wheel. */
  hue?: number;
  shape: Shape;
  font: FontId;
  /** 0.8–1.25 */
  textScale: number;
  /** Which ready wording is used for anything not typed by hand. */
  wording: number;
  /** Person or thing the card is about ("Riya"). In saved text it is written {name}. */
  who: string;
  /** Text typed by hand; anything missing comes from the ready wording. */
  words: Partial<Record<WordKey, string>>;
  date: string;
  start: string;
  end: string;
  venue: string;
  address: string;
  /** Dress code, "no gifts please"… */
  extra: string;
  rsvpName: string;
  rsvpPhone: string;
  rsvpBy: string;
  qr: "none" | "rsvp" | "map";
  photo: Photo | null;
  stickers: Sticker[];
  guests: Guest[];
  created: number;
  updated: number;
};

export type InvitesDoc = { version: 1; invites: Invite[]; /** Added to phone numbers typed without one, e.g. "91". */ countryCode: string; /** Host's name and phone, and how greetings are signed, filled in on the next card. */ from: string; phone: string; sign: string };
export const emptyInvites = (): InvitesDoc => ({ version: 1, invites: [], countryCode: guessCountryCode(), from: "", phone: "", sign: "" });

const CODES: Record<string, string> = { IN: "91", US: "1", CA: "1", GB: "44", AU: "61", NZ: "64", AE: "971", SG: "65", MY: "60", ZA: "27", IE: "353", DE: "49", FR: "33", PK: "92", BD: "880", LK: "94", NP: "977", SA: "966", QA: "974", OM: "968", KW: "965", BH: "973" };
const ZONES: Record<string, string> = { "Asia/Kolkata": "91", "Asia/Calcutta": "91", "Asia/Dubai": "971", "Asia/Singapore": "65", "Asia/Kuala_Lumpur": "60", "Europe/London": "44", "Europe/Dublin": "353", "Asia/Karachi": "92", "Asia/Dhaka": "880", "Asia/Colombo": "94", "Asia/Kathmandu": "977", "Asia/Katmandu": "977", "Asia/Riyadh": "966", "Asia/Qatar": "974", "Asia/Muscat": "968", "Asia/Kuwait": "965", "Asia/Bahrain": "973", "Africa/Johannesburg": "27", "Pacific/Auckland": "64", "Europe/Berlin": "49", "Europe/Paris": "33" };
/** The time zone says more about where a family lives than the language: many computers in India are set to US English. */
export function guessCountryCode(lang = typeof navigator === "undefined" ? "" : navigator.language, zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""): string {
  const byZone = ZONES[zone] ?? (zone.startsWith("Australia/") ? "61" : "");
  if (byZone) return byZone;
  const region = /-([A-Z]{2})\b/i.exec(lang)?.[1]?.toUpperCase() ?? "";
  return CODES[region] ?? "";
}

export function newInvite(kind: CardKind, occasion: string, design: string, more: Partial<Invite> = {}): Invite {
  const now = Date.now();
  return {
    id: newId(), kind, occasion, design, palette: 0, shape: "portrait", font: "design", textScale: 1, wording: 0, who: "", words: {},
    date: "", start: "", end: "", venue: "", address: "", extra: "", rsvpName: "", rsvpPhone: "", rsvpBy: "",
    qr: "none", photo: null, stickers: [], guests: [], created: now, updated: now, ...more,
  };
}

export const copyInvite = (i: Invite): Invite => {
  const now = Date.now();
  return { ...i, id: newId(), stickers: i.stickers.map((s) => ({ ...s })), guests: i.guests.map((g) => ({ ...g, id: newId(), status: "waiting", sentAt: 0 })), created: now, updated: now };
};

// ----------------------------------------------------------------- words

export const NAME_BLANK = "Name";
const reEscape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** "{name}'s birthday" → "Riya's birthday". */
export const fillName = (text: string, who: string) => text.replaceAll("{name}", who.trim() || NAME_BLANK);

/** The other way round, so the name can be changed later in one place. */
export function keepName(text: string, who: string): string {
  const w = who.trim() || NAME_BLANK;
  if (w.length < 2) return text;
  return text.replace(new RegExp(`(?<![\\p{L}\\p{N}{])${reEscape(w)}(?![\\p{L}\\p{N}\\p{M}}])`, "gu"), "{name}");
}

export function currentWording(i: Invite): Wording {
  const all = wordings(i.occasion, i.kind);
  return all[i.wording] ?? all[0];
}

/** The text as saved: typed by hand, else from the ready wording (still with {name}). */
export const rawWord = (i: Invite, key: WordKey): string => i.words[key] ?? currentWording(i)[key] ?? "";
export const word = (i: Invite, key: WordKey): string => fillName(rawWord(i, key), i.who);
export const setWord = (i: Invite, key: WordKey, text: string): Invite => ({ ...i, words: { ...i.words, [key]: keepName(text, i.who) } });

export function title(i: Invite): string {
  const h = word(i, "headline").replace(/\s+/g, " ").trim();
  return h || occasionById(i.occasion).label;
}

// ----------------------------------------------------------------- date and time

/** An end time earlier than the start means it goes past midnight. */
export const endDay = (i: Pick<Invite, "date" | "start" | "end">) => (i.date && i.start && i.end && i.end < i.start ? addDays(i.date, 1) : i.date);

/** Hindi wording gets Hindi dates; everything else follows the computer's own format. */
export const isHindi = (i: Invite) => currentWording(i).lang === "hi" || /[\u0900-\u097F]/.test(rawWord(i, "headline"));

const DAY_FULL: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long", year: "numeric" };
export function dayText(day: string, hindi: boolean, opts: Intl.DateTimeFormatOptions = DAY_FULL): string {
  if (!day) return "";
  return hindi ? new Date(`${day}T00:00:00Z`).toLocaleDateString("hi-IN-u-nu-latn", { ...opts, timeZone: "UTC" }) : formatDay(day, opts);
}
function clock(t: string, hindi: boolean): string {
  if (!hindi) return formatTime(t);
  const h = +t.slice(0, 2);
  const part = h < 4 ? "रात" : h < 12 ? "सुबह" : h < 16 ? "दोपहर" : h < 20 ? "शाम" : "रात";
  return `${part} ${h % 12 || 12}${t.slice(3, 5) === "00" ? "" : `:${t.slice(3, 5)}`} बजे`;
}
export const dateLine = (i: Invite) => dayText(i.date, isHindi(i));
export function timeLine(i: Invite): string {
  if (!i.start) return "";
  const hi = isHindi(i);
  return i.end ? `${clock(i.start, hi)}${hi ? " से " : " – "}${clock(i.end, hi)}` : clock(i.start, hi);
}

// ----------------------------------------------------------------- checks

/** A new picture in place of the old one, shown the same way. */
export const swapPhoto = (old: Photo | null, next: Photo): Photo => (old ? { ...next, frame: old.frame, size: old.size, shade: old.shade, tone: old.tone, at: old.at, asIs: old.asIs } : next);
/** The card shape closest to a picture's own. */
export const shapeFor = (p: Pick<Photo, "w" | "h">): Shape => SHAPES.reduce((a, b) => (Math.abs(Math.log(b.ratio / (p.h / p.w))) < Math.abs(Math.log(a.ratio / (p.h / p.w))) ? b : a)).value;

/** The photo is a finished card, so none of our own words are drawn on it. */
export const isAsIs = (i: Invite) => !!i.photo?.asIs && i.photo.frame === "full";

export type Problem = { level: "fix" | "look"; text: string; field: string };

export function checkInvite(i: Invite, today: string, fit?: { fits: boolean; smallest: number }): Problem[] {
  const out: Problem[] = [];
  const add = (level: Problem["level"], field: string, text: string) => out.push({ level, field, text });
  const usesName = (["kicker", "headline", "message"] as WordKey[]).some((k) => rawWord(i, k).includes("{name}"));
  if (usesName && !i.who.trim()) add("fix", "who", `The card still says “${NAME_BLANK}”. Fill in who it is for.`);
  if (!word(i, "headline").trim()) add("fix", "headline", "The main line is empty.");
  if (i.kind === "invite") {
    if (!i.date) add("fix", "date", "There is no date. Guests won't know when to come.");
    else if (i.date < today) add("fix", "date", "The date is in the past.");
    if (i.date && !i.start) add("look", "start", "There is no start time.");
    if (!i.venue.trim() && !i.address.trim()) add("fix", "venue", "There is no place.");
    if (i.rsvpBy && i.date && i.rsvpBy >= i.date) add("fix", "rsvpBy", "The reply-by date is not before the event.");
    if (i.rsvpBy && i.rsvpBy < today) add("look", "rsvpBy", "The reply-by date has passed.");
    if (i.end && !i.start) add("fix", "start", "There is an end time but no start time.");
    if (i.start && i.end && i.end === i.start) add("fix", "end", "The start and end times are the same.");
    if (i.start && i.end && i.end < i.start) add("look", "end", `It ends the next day, at ${formatTime(i.end)}. Check that is right.`);
    if (!i.rsvpPhone.trim() && !i.rsvpName.trim()) add("look", "rsvpPhone", "Guests have no one to reply to. Add a name or number.");
    if (i.qr === "rsvp" && i.rsvpPhone.replace(/\D/g, "").length < 7) add("fix", "rsvpPhone", "The reply QR code needs your phone number.");
    if (i.qr === "map" && !i.venue.trim() && !i.address.trim()) add("fix", "address", "The map QR code needs a place.");
  } else if (!word(i, "from").trim()) add("look", "from", "The card isn't signed. Add who it is from.");
  if (isAsIs(i)) {
    if (i.stickers.length === 0 && i.kind === "invite") add("look", "photo", "The picture is sent as it is. Check that its date and place match the ones here, which go in the message.");
    return out;
  }
  if (fit && !fit.fits) add("fix", "message", "There is more text than fits on the card. Shorten it, or remove the photo.");
  else if (fit && fit.smallest < 17) add("look", "message", "Some text is very small. Shorten the message to make it larger.");
  return out;
}
