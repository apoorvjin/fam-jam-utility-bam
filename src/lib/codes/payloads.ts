// What goes inside a QR code, for the things people actually make codes for.
// Each kind checks its input and says what is wrong in plain words.
import { CodeError } from "./common";

export type QrKind = "text" | "url" | "wifi" | "contact" | "email" | "phone" | "sms" | "whatsapp" | "location" | "upi";

export type FieldSpec = {
  key: string;
  label: string;
  placeholder?: string;
  hint?: string;
  required?: boolean;
  multiline?: boolean;
  options?: { value: string; label: string }[];
  type?: "text" | "password" | "checkbox";
};

export const QR_KINDS: { id: QrKind; label: string; blurb: string; fields: FieldSpec[]; caption?: (f: Fields) => string }[] = [
  { id: "url", label: "Website", blurb: "Opens a web page", fields: [{ key: "url", label: "Web address", placeholder: "example.com/menu", required: true }], caption: () => "Scan to open" },
  { id: "text", label: "Text", blurb: "Any words or numbers", fields: [{ key: "text", label: "Text", placeholder: "Type or paste anything", required: true, multiline: true }] },
  {
    id: "wifi",
    label: "Wi-Fi",
    blurb: "Guests join without typing the password",
    fields: [
      { key: "ssid", label: "Network name", placeholder: "Home Wi-Fi", required: true },
      { key: "security", label: "Security", options: [{ value: "WPA", label: "WPA / WPA2 / WPA3 (most routers)" }, { value: "WEP", label: "WEP (old)" }, { value: "nopass", label: "No password" }] },
      { key: "password", label: "Password", type: "password" },
      { key: "hidden", label: "Hidden network", type: "checkbox" },
    ],
    caption: (f) => `Wi-Fi: ${f.ssid ?? ""}`.trim(),
  },
  {
    id: "contact",
    label: "Contact card",
    blurb: "Saves a person to the phone's contacts",
    fields: [
      { key: "first", label: "First name", required: true },
      { key: "last", label: "Last name" },
      { key: "phone", label: "Mobile phone", placeholder: "+91 98765 43210" },
      { key: "workPhone", label: "Work phone" },
      { key: "email", label: "E-mail" },
      { key: "org", label: "Company / school" },
      { key: "title", label: "Job title" },
      { key: "url", label: "Website" },
      { key: "address", label: "Address", multiline: true },
      { key: "note", label: "Note", multiline: true },
    ],
    caption: (f) => `${f.first ?? ""} ${f.last ?? ""}`.trim(),
  },
  {
    id: "email",
    label: "E-mail",
    blurb: "Starts a new e-mail",
    fields: [
      { key: "to", label: "To", placeholder: "name@example.com", required: true },
      { key: "subject", label: "Subject" },
      { key: "body", label: "Message", multiline: true },
    ],
  },
  { id: "phone", label: "Phone call", blurb: "Dials a number", fields: [{ key: "phone", label: "Phone number", placeholder: "+91 98765 43210", required: true }] },
  {
    id: "sms",
    label: "Text message",
    blurb: "Starts an SMS",
    fields: [
      { key: "phone", label: "Phone number", placeholder: "+91 98765 43210", required: true },
      { key: "message", label: "Message", multiline: true },
    ],
  },
  {
    id: "whatsapp",
    label: "WhatsApp chat",
    blurb: "Opens a chat with you",
    fields: [
      { key: "phone", label: "Phone number with country code", placeholder: "91 98765 43210", required: true, hint: "Start with the country code (91 for India, 1 for the US)." },
      { key: "message", label: "First message", multiline: true },
    ],
  },
  {
    id: "location",
    label: "Location",
    blurb: "Opens a place on the map",
    fields: [
      { key: "lat", label: "Latitude", placeholder: "28.6139", required: true },
      { key: "lon", label: "Longitude", placeholder: "77.2090", required: true },
    ],
  },
  {
    id: "upi",
    label: "UPI payment",
    blurb: "Lets people pay you from any UPI app (India)",
    fields: [
      { key: "vpa", label: "UPI ID", placeholder: "name@bank", required: true },
      { key: "name", label: "Name shown to the payer", required: true },
      { key: "amount", label: "Amount (₹)", hint: "Leave empty to let the payer type it." },
      { key: "note", label: "Note" },
    ],
    caption: (f) => `Pay ${f.name ?? ""}`.trim(),
  },
];

export type Fields = Record<string, string>;

const enc = (s: string) => encodeURIComponent(s);
const clean = (s: string | undefined) => (s ?? "").trim();
const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

/** Phone numbers keep a leading + and digits only. */
export function normalizePhone(s: string): string {
  const t = s.trim();
  const digits = t.replace(/[^0-9]/g, "");
  return (t.startsWith("+") || t.startsWith("00") ? "+" : "") + (t.startsWith("00") ? digits.slice(2) : digits);
}

function phoneOrThrow(s: string, what = "phone number"): string {
  const p = normalizePhone(s);
  if (p.replace("+", "").length < 5 || p.replace("+", "").length > 15) throw new CodeError(`That ${what} doesn't look right. Use digits only, like +91 98765 43210.`);
  return p;
}

function wifiEscape(s: string) {
  const e = s.replace(/([\\;,:"])/g, "\\$1");
  // Names and passwords made only of 0-9 a-f would be mistaken for hexadecimal; quote them.
  return /^[0-9a-fA-F]+$/.test(s) ? `"${e}"` : e;
}

function vEscape(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

export function normalizeUrl(input: string): string {
  let t = input.trim();
  if (!t) throw new CodeError("Type a web address.");
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) t = `https://${t}`;
  let u: URL;
  try {
    u = new URL(t);
  } catch {
    throw new CodeError("That doesn't look like a web address. Try something like example.com/page.");
  }
  if (!/^https?:$/.test(u.protocol)) throw new CodeError("Only web addresses (http or https) can go in a website code. Use “Text” for anything else.");
  if (!u.hostname.includes(".") && u.hostname !== "localhost") throw new CodeError("That web address is missing its ending, like .com or .in.");
  // Keep it as typed when the only difference is the slash added after a bare host.
  return u.href === `${t}/` ? t : u.href;
}

/** The text to put in the code, or a CodeError saying what is missing. */
export function buildPayload(kind: QrKind, f: Fields): string {
  const need = (key: string, label: string) => {
    const v = clean(f[key]);
    if (!v) throw new CodeError(`Fill in “${label}”.`);
    return v;
  };
  switch (kind) {
    case "text":
      if (!(f.text ?? "").trim()) throw new CodeError("Type some text.");
      return f.text.replace(/\r\n?/g, "\n");
    case "url":
      return normalizeUrl(need("url", "Web address"));
    case "wifi": {
      const ssid = need("ssid", "Network name");
      const sec = f.security || "WPA";
      if (sec !== "nopass" && !clean(f.password)) throw new CodeError("Fill in the Wi-Fi password, or choose “No password”.");
      if (sec === "WPA" && f.password.length < 8) throw new CodeError("A WPA password has at least 8 characters.");
      return `WIFI:T:${sec};S:${wifiEscape(ssid)};${sec === "nopass" ? "" : `P:${wifiEscape(f.password)};`}${f.hidden === "true" ? "H:true;" : ""};`;
    }
    case "contact": {
      const first = need("first", "First name");
      const last = clean(f.last);
      const email = clean(f.email);
      if (email && !EMAIL.test(email)) throw new CodeError("That e-mail address doesn't look right.");
      const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:${vEscape(last)};${vEscape(first)};;;`, `FN:${vEscape(`${first} ${last}`.trim())}`];
      if (clean(f.org)) lines.push(`ORG:${vEscape(clean(f.org))}`);
      if (clean(f.title)) lines.push(`TITLE:${vEscape(clean(f.title))}`);
      if (clean(f.phone)) lines.push(`TEL;TYPE=CELL:${phoneOrThrow(f.phone, "mobile number")}`);
      if (clean(f.workPhone)) lines.push(`TEL;TYPE=WORK:${phoneOrThrow(f.workPhone, "work number")}`);
      if (email) lines.push(`EMAIL:${email}`);
      if (clean(f.url)) lines.push(`URL:${normalizeUrl(f.url)}`);
      if (clean(f.address)) lines.push(`ADR;TYPE=WORK:;;${vEscape(clean(f.address))};;;;`);
      if (clean(f.note)) lines.push(`NOTE:${vEscape(clean(f.note))}`);
      lines.push("END:VCARD");
      return lines.join("\n");
    }
    case "email": {
      const to = need("to", "To");
      if (!EMAIL.test(to)) throw new CodeError("That e-mail address doesn't look right.");
      const q = [clean(f.subject) && `subject=${enc(clean(f.subject))}`, clean(f.body) && `body=${enc(f.body.trim())}`].filter(Boolean).join("&");
      return `mailto:${to}${q ? `?${q}` : ""}`;
    }
    case "phone":
      return `tel:${phoneOrThrow(need("phone", "Phone number"))}`;
    case "sms": {
      const p = phoneOrThrow(need("phone", "Phone number"));
      return `SMSTO:${p}:${clean(f.message)}`;
    }
    case "whatsapp": {
      const digits = need("phone", "Phone number").replace(/[^0-9]/g, "");
      if (digits.length < 8 || digits.length > 15) throw new CodeError("Use the full number with the country code, like 91 98765 43210.");
      return `https://wa.me/${digits}${clean(f.message) ? `?text=${enc(f.message.trim())}` : ""}`;
    }
    case "location": {
      const lat = Number(need("lat", "Latitude").replace(",", "."));
      const lon = Number(need("lon", "Longitude").replace(",", "."));
      if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new CodeError("Latitude is a number from -90 to 90.");
      if (!Number.isFinite(lon) || lon < -180 || lon > 180) throw new CodeError("Longitude is a number from -180 to 180.");
      return `geo:${lat},${lon}`;
    }
    case "upi": {
      const vpa = need("vpa", "UPI ID");
      if (!/^[a-zA-Z0-9.\-_]{1,256}@[a-zA-Z][a-zA-Z0-9]{0,63}$/.test(vpa)) throw new CodeError("A UPI ID looks like name@bank (letters, numbers, dots and dashes before the @).");
      const name = need("name", "Name shown to the payer");
      const parts = [`pa=${vpa}`, `pn=${enc(name)}`];
      const amount = clean(f.amount).replace(/[,\s₹]/g, "");
      if (amount) {
        if (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) throw new CodeError("The amount is a number like 250 or 99.50.");
        parts.push(`am=${amount}`);
      }
      parts.push("cu=INR");
      if (clean(f.note)) parts.push(`tn=${enc(clean(f.note))}`);
      return `upi://pay?${parts.join("&")}`;
    }
  }
}
