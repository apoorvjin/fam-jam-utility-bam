import { describe, expect, it } from "vitest";
import { blankEvent } from "../lib/calendar";
import { DESIGNS } from "../lib/invites/designs";
import { addGuests, countGuests, guestsCsv, guestsFromCsv, guestsFromVcf, newGuest, parseGuests, phoneDigits } from "../lib/invites/guests";
import { fitCard, wrapEven, type Look, type Measure } from "../lib/invites/layout";
import { checkInvite, copyInvite, dateLine, endDay, guessCountryCode, keepName, newInvite, ratioOf, setWord, SHAPES, timeLine, word, type Invite } from "../lib/invites/model";
import { OCCASIONS, occasionOf } from "../lib/invites/occasions";
import { emailTo, guestIcs, mapLink, messageText, qrTarget, rsvpLink, toCalendarEvent, whatsappTo } from "../lib/invites/share";

const party = (more: Partial<Invite> = {}): Invite =>
  newInvite("invite", "birthday", "balloons", { who: "Riya", date: "2027-01-16", start: "17:00", end: "21:00", venue: "Lakeview Clubhouse", address: "12 Palm Grove Road, Bengaluru", rsvpName: "Priya", rsvpPhone: "98765 43210", rsvpBy: "2027-01-10", ...more });
const measure: Measure = (t, size, role, sp) => [...t].length * size * (role === "head" ? 0.52 : 0.47) + sp * Math.max(0, [...t].length - 1);

describe("occasions and designs", () => {
  it("every occasion points to designs that exist, and every design is used", () => {
    const ids = new Set(DESIGNS.map((d) => d.id));
    const used = new Set(OCCASIONS.flatMap((o) => o.designs));
    for (const o of OCCASIONS) for (const d of o.designs) expect(ids.has(d), `${o.id} → ${d}`).toBe(true);
    for (const id of ids) expect(used.has(id), `${id} unused`).toBe(true);
    expect(new Set(OCCASIONS.map((o) => o.id)).size).toBe(OCCASIONS.length);
  });
  it("wording that uses a name belongs to an occasion that asks for one", () => {
    for (const o of OCCASIONS) for (const w of [...(o.invite ?? []), ...(o.wish ?? [])]) if (/\{name\}/.test(w.kicker + w.headline + w.message)) expect(o.who, o.id).not.toBe("");
  });
  it("recognises calendar entries", () => {
    expect(occasionOf({ title: "Riya's birthday 🎂" })).toEqual({ occasion: "birthday", who: "Riya" });
    expect(occasionOf({ title: "Nani", kind: "birthday" })).toEqual({ occasion: "birthday", who: "" });
    expect(occasionOf({ title: "Mom & Dad’s 25th wedding anniversary" })).toEqual({ occasion: "anniversary", who: "Mom & Dad" });
    expect(occasionOf({ title: "Diwali/Deepavali" })?.occasion).toBe("diwali");
    expect(occasionOf({ title: "Holi" })?.occasion).toBe("holi");
    expect(occasionOf({ title: "Holiday homework due" })).toBeNull();
    expect(occasionOf({ title: "New Year's Eve party" })?.occasion).toBe("newyear");
    expect(occasionOf({ title: "Dentist" })).toBeNull();
  });
});

describe("words", () => {
  it("changing the name changes it everywhere, including in edited text", () => {
    let i = party();
    expect(word(i, "headline")).toBe("Riya's Birthday Party");
    i = setWord(i, "headline", "Riya turns 7, hooray for Riya!");
    expect(word({ ...i, who: "Aarav" }, "headline")).toBe("Aarav turns 7, hooray for Aarav!");
  });
  it("only replaces whole names", () => {
    expect(keepName("Ann and Annie, Ann's cake", "Ann")).toBe("{name} and Annie, {name}'s cake");
    expect(keepName("A big day for A", "A")).toBe("A big day for A");
    expect(keepName("रिया का जन्मदिन", "रिया")).toBe("{name} का जन्मदिन");
    expect(keepName("Tom (Jr.) wins", "Tom (Jr.)")).toBe("{name} wins");
  });
  it("Hindi wording has Hindi dates", () => {
    const i = party({ wording: 3, who: "रिया" });
    expect(word(i, "headline")).toBe("रिया का जन्मदिन");
    expect(dateLine(i)).toMatch(/शनिवार.*16.*जनवरी.*2027/);
    expect(timeLine(i)).toBe("शाम 5 बजे से रात 9 बजे");
  });
  it("an end after midnight is the next day", () => {
    expect(endDay({ date: "2026-12-31", start: "20:00", end: "01:00" })).toBe("2027-01-01");
    expect(endDay({ date: "2026-12-31", start: "20:00", end: "23:00" })).toBe("2026-12-31");
  });
  it("a copy starts with a fresh guest list state", () => {
    const c = copyInvite(party({ guests: [{ ...newGuest("Anita"), status: "yes", sentAt: 5 }] }));
    expect(c.guests[0]).toMatchObject({ name: "Anita", status: "waiting", sentAt: 0 });
    expect(guessCountryCode("en-IN", "UTC")).toBe("91");
    expect(guessCountryCode("en-US", "Asia/Kolkata")).toBe("91");
    expect(guessCountryCode("fr", "UTC")).toBe("");
  });
});

describe("checks", () => {
  const texts = (i: Invite, today = "2026-12-27") => checkInvite(i, today).map((p) => `${p.level}:${p.field}`);
  it("a complete invite has nothing to fix", () => expect(texts(party())).toEqual([]));
  it("finds what is missing or wrong", () => {
    expect(texts(party({ who: "", date: "", venue: "", address: "" }))).toEqual(["fix:who", "fix:date", "fix:venue"]);
    expect(texts(party({ date: "2026-12-01", rsvpBy: "" }))).toContain("fix:date");
    expect(texts(party({ rsvpBy: "2027-01-16" }))).toContain("fix:rsvpBy");
    expect(texts(party({ start: "20:00", end: "01:00" }))).toEqual(["look:end"]);
    expect(texts(party({ qr: "rsvp", rsvpPhone: "" }))).toContain("fix:rsvpPhone");
    expect(texts(newInvite("wish", "diwali", "diyas"))).toEqual(["look:from"]);
  });
});

describe("fitting text", () => {
  const box = { x: 130, y: 385, w: 740, h: 920 };
  const look: Look = { headSize: 100, headLine: 1.12, headUpper: false, headSpacing: 0, kickerUpper: true, kickerSpacing: 5, align: "middle" };
  it("evens out lines without cutting words or using more lines", () => {
    const width = (s: string) => s.length * 10;
    expect(wrapEven("Thanksgiving Dinner", 150, width)).toEqual(["Thanksgiving", "Dinner"]);
    const lines = wrapEven("one two three four five six seven eight nine ten", 300, width);
    expect(lines.join(" ")).toBe("one two three four five six seven eight nine ten");
    expect(lines.length).toBe(2);
    expect(Math.abs(lines[0].length - lines[1].length)).toBeLessThan(8);
    expect(wrapEven("x".repeat(70), 300, width).join("")).toBe("x".repeat(70));
  });
  it("stays inside the box for every design and shape", () => {
    for (const d of DESIGNS) for (const s of SHAPES) {
      const H = 1000 * ratioOf(s.value);
      const k = H < 1250 ? Math.max(0.62, H / 1400) : 1;
      const b = d.safe(1000, H, k);
      expect(b.h, d.id).toBeGreaterThan(300);
      const f = fitCard(party({ design: d.id, shape: s.value }), b, d.look, measure, { qrCaption: "Scan to reply" });
      expect(f.fits, `${d.id} ${s.value} ${f.scale}`).toBe(true);
      for (const a of f.areas) {
        expect(a.box.x, `${d.id} ${a.field}`).toBeGreaterThanOrEqual(b.x - 0.5);
        expect(a.box.x + a.box.w, `${d.id} ${a.field}`).toBeLessThanOrEqual(b.x + b.w + 0.5);
        expect(a.box.y).toBeGreaterThanOrEqual(b.y - 0.5);
        expect(a.box.y + a.box.h).toBeLessThanOrEqual(b.y + b.h + 0.5);
      }
    }
  });
  it("breaks a short main line after the comma", () => {
    const f = fitCard(newInvite("wish", "mothers", "bloom", { who: "Grandmother" }), box, look, measure);
    expect(f.lines.filter((l) => l.field === "headline").map((l) => l.text)).toEqual(["Thank you,", "Grandmother"]);
  });
  it("says so when there is far too much text", () => {
    expect(fitCard(setWord(party(), "message", "very long message ".repeat(200)), box, look, measure).fits).toBe(false);
  });
  it("keeps map links off the card, and Hindi letters unspaced", () => {
    const f = fitCard(party({ address: "https://maps.app.goo.gl/abc" }), box, look, measure);
    expect(f.lines.some((l) => l.text.includes("http"))).toBe(false);
    const h = fitCard(party({ wording: 3 }), box, look, measure);
    expect(h.lines.find((l) => l.field === "kicker")!.spacing).toBe(0);
  });
  it("a folded card has the greeting outside and the details inside", () => {
    const fields = (part: "front" | "inside") => new Set(fitCard(party(), box, look, measure, { part }).lines.map((l) => l.field));
    expect([...fields("front")]).toEqual(["kicker", "headline"]);
    expect(fields("inside").has("headline")).toBe(false);
    expect(fields("inside").has("date")).toBe(true);
  });
});

describe("guests", () => {
  it("reads names, numbers and group sizes from pasted text", () => {
    const g = parseGuests("1. Anita Rao, 98765 43210, 4\n- Kabir +2\nSunita Aunty <sunita@example.com>\n\nThe Mehtas (5)\nDadi\n+44 20 7946 0958\nTom x3");
    expect(g.map((x) => [x.name, x.contact, x.party])).toEqual([
      ["Anita Rao", "98765 43210", 4], ["Kabir", "", 3], ["Sunita Aunty", "sunita@example.com", 1], ["The Mehtas", "", 5], ["Dadi", "", 1], ["+44 20 7946 0958", "+44 20 7946 0958", 1], ["Tom", "", 3],
    ]);
  });
  it("reads spreadsheets, including Google Contacts", () => {
    expect(guestsFromCsv('Name,Phone,People\n"Rao, Anita",9876543210,4\n').map((x) => [x.name, x.contact, x.party])).toEqual([["Rao, Anita", "9876543210", 4]]);
    expect(guestsFromCsv("First Name,Last Name,E-mail 1 - Value,Phone 1 - Label,Phone 1 - Value\nKabir,Rao,k@x.org,Mobile,+91 98 ::: +91 99\nMeera,,m@x.org,,\n").map((x) => [x.name, x.contact])).toEqual([["Kabir Rao", "+91 98"], ["Meera", "m@x.org"]]);
    expect(guestsFromCsv("Anita,9876543210\nKabir,\n").map((x) => x.name)).toEqual(["Anita", "Kabir"]);
  });
  it("reads contacts files and prefers the mobile number", () => {
    const v = "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Anita Rao\r\nTEL;TYPE=HOME:0801234567\r\nitem1.TEL;TYPE=CELL:+91 98765\r\n  43210\r\nEND:VCARD\r\nBEGIN:VCARD\r\nN:Rao;Kabir;;;\r\nEMAIL:k@x.org\r\nEND:VCARD\r\n";
    expect(guestsFromVcf(v).map((x) => [x.name, x.contact])).toEqual([["Anita Rao", "+91 98765 43210"], ["Kabir Rao", "k@x.org"]]);
  });
  it("doesn't add the same person twice", () => {
    const r = addGuests([newGuest("Anita", "+91 98765 43210")], [newGuest("Anita Rao", "09876543210"), newGuest("anita"), newGuest("Kabir")]);
    expect([r.added, r.already]).toEqual([1, 2]);
  });
  it("counts people, not lines", () => {
    const l = [{ ...newGuest("A", "", 4), status: "yes" as const }, { ...newGuest("B", "", 2), status: "no" as const }, newGuest("C", "", 1)];
    expect(countGuests(l)).toMatchObject({ invited: 7, groups: 3, yes: 4, no: 2, waiting: 1 });
  });
  it("turns numbers into the form WhatsApp needs", () => {
    expect(phoneDigits("98765 43210", "91")).toBe("919876543210");
    expect(phoneDigits("098765-43210", "91")).toBe("919876543210");
    expect(phoneDigits("+1 (415) 555-0100", "91")).toBe("14155550100");
    expect(phoneDigits("0044 20 7946 0958", "91")).toBe("442079460958");
    expect(phoneDigits("919876543210", "91")).toBe("919876543210");
    expect(phoneDigits("anita@example.com", "91")).toBe("");
    expect(phoneDigits("123", "91")).toBe("");
  });
  it("exports a list that is safe to open in a spreadsheet", () => {
    const csv = guestsCsv([{ ...newGuest('=HYPERLINK("x")', "+91 98765"), note: "a, b" }]);
    expect(csv).toContain("'=HYPERLINK");
    expect(csv).toContain(",+91 98765,");
    expect(csv).toContain('"a, b"');
  });
});

describe("sharing", () => {
  it("writes a message with everything a guest needs", () => {
    const m = messageText(party({ extra: "No gifts please" }), "91", { name: "Anita" });
    for (const s of ["Hi Anita,", "You're invited to Riya's Birthday Party", "2027", "Lakeview Clubhouse, 12 Palm Grove Road, Bengaluru", "google.com/maps", "No gifts please", "https://wa.me/919876543210"]) expect(m).toContain(s);
  });
  it("uses a pasted map link as it is", () => expect(mapLink({ venue: "Home", address: "https://maps.app.goo.gl/abc" })).toBe("https://maps.app.goo.gl/abc"));
  it("makes chat and mail links", () => {
    const u = new URL(whatsappTo(party(), "91", newGuest("Anita", "9812345678")));
    expect(u.pathname).toBe("/919812345678");
    expect(u.searchParams.get("text")).toContain("Hi Anita,");
    expect(whatsappTo(party(), "", newGuest("Anita", ""))).toBe("");
    expect(emailTo(party(), "91", newGuest("A", "a+b@x.org"))).toMatch(/^mailto:a%2Bb@x\.org\?subject=Invitation/);
    expect(new URL(rsvpLink(party(), "91")).searchParams.get("text")).toContain("Coming: yes / no");
    expect(rsvpLink(party({ rsvpPhone: "" }), "91")).toBe("");
  });
  it("keeps the QR code short, whatever the language", () => {
    expect(qrTarget(party({ qr: "rsvp" }), "91")).toBe("https://wa.me/919876543210?text=RSVP%20Riya's%20Birthday%20Party%3A%20");
    expect(qrTarget(party({ qr: "rsvp", wording: 3, who: "रिया" }), "91").length).toBeLessThan(60);
    expect(qrTarget(party({ qr: "none" }), "91")).toBe("");
  });
  it("makes a calendar file for guests", () => {
    const ics = guestIcs(party({ venue: "Hall; Room 2", start: "20:00", end: "01:00" }), "91", new Date("2026-12-27T10:00:00Z"));
    const flat = ics.replace(/\r\n /g, "");
    const utc = (s: string) => new Date(s).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    expect(flat).toContain(`DTSTART:${utc("2027-01-16T20:00")}`);
    expect(flat).toContain(`DTEND:${utc("2027-01-17T01:00")}`);
    expect(flat).toContain("LOCATION:Hall\\; Room 2\\, 12 Palm Grove Road\\, Bengaluru");
    for (const l of ics.split("\r\n")) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(guestIcs(party({ start: "", end: "" }), "91")).toContain("DTSTART;VALUE=DATE:20270116\r\nDTEND;VALUE=DATE:20270117");
  });
  it("puts the event on the family calendar and keeps reminders chosen there", () => {
    const e = toCalendarEvent(party(), "91");
    expect(e).toMatchObject({ title: "Riya's Birthday Party", allDay: false, start: "2027-01-16T17:00", end: "2027-01-16T21:00", alarms: [1440, 120] });
    const again = toCalendarEvent(party({ date: "2027-01-17" }), "91", { ...blankEvent("2027-01-16"), ...e, alarms: [30], member: "Riya" });
    expect(again).toMatchObject({ uid: e.uid, start: "2027-01-17T17:00", alarms: [30], member: "Riya" });
  });
});
