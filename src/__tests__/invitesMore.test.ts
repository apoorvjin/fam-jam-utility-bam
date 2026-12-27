import { describe, expect, it } from "vitest";
import { contrast, legible, turnHue } from "../lib/invites/art";
import { findDesigns, homeOf, matches, searchOccasions, STYLES, stylesOf } from "../lib/invites/catalog";
import { DESIGNS, designById } from "../lib/invites/designs";
import { fitCard, type Measure } from "../lib/invites/layout";
import { checkInvite, newInvite, type Photo } from "../lib/invites/model";
import { initialsOf, numberIn } from "../lib/invites/monogram";
import { GROUPS, OCCASIONS, occasionOf, wordingFor, wordings } from "../lib/invites/occasions";
import { COLOURS, colourNames, paletteOf } from "../lib/invites/palette";

const measure: Measure = (t, size, role, sp) => [...t].length * size * (role === "head" ? 0.52 : 0.47) + sp * Math.max(0, [...t].length - 1);
const photo = (more: Partial<Photo> = {}): Photo => ({ data: "", w: 1000, h: 1400, zoom: 1, panX: 0.5, panY: 0.5, frame: "full", size: 1, ...more });

describe("the catalogue", () => {
  it("every design has a style, and every style, colour and group has something in it", () => {
    const known = new Set(STYLES.map((s) => s.id));
    for (const d of DESIGNS) { expect(stylesOf(d.id).length, d.id).toBeGreaterThan(0); for (const s of stylesOf(d.id)) expect(known.has(s), `${d.id} ${s}`).toBe(true); }
    for (const s of STYLES) expect(findDesigns({ style: s.id }).length, s.id).toBeGreaterThan(0);
    for (const c of COLOURS) expect(findDesigns({ colour: c.id }).length, c.id).toBeGreaterThan(5);
    for (const g of GROUPS) expect(OCCASIONS.some((o) => o.group === g.id), g.id).toBe(true);
    expect(new Set(DESIGNS.map((d) => d.id)).size).toBe(DESIGNS.length);
  });
  it("finds designs and occasions by the words people use", () => {
    const names = (query: string) => findDesigns({ query }).map((p) => p.design.id);
    expect(names("dinosaur")).toEqual(["dino"]);
    expect(names("safari")).toContain("jungle");
    expect(names("soccer")).toContain("football");
    expect(names("gold marble")).toEqual(["marble"]);
    expect(names("zzz")).toEqual([]);
    expect(searchOccasions("invite", "bday").map((o) => o.id)).toContain("birthday");
    expect(searchOccasions("invite", "mundan").map((o) => o.id)).toEqual(["mundan"]);
    expect(searchOccasions("wish", "onam").map((o) => o.id)).toEqual(["onam"]);
    expect(matches("Mother's Day", "mothers day")).toBe(true);
    expect(matches("Teddy", "bear")).toBe(false);
  });
  it("a colour search picks a scheme of that colour, and the occasion's own designs come first", () => {
    for (const p of findDesigns({ colour: "green" })) expect(colourNames(p.design.palettes[p.palette]).has("green"), p.design.id).toBe(true);
    expect(findDesigns({ colour: "red", style: "traditional" }).map((p) => p.design.id).slice(0, 8)).toContain("shaadi");
    expect(findDesigns({ first: ["lotus", "om"] }).slice(0, 2).map((p) => p.design.id)).toEqual(["lotus", "om"]);
    expect(findDesigns({}).length).toBe(DESIGNS.length);
    expect(homeOf("clover", "invite")).toBe("stpatrick");
    expect(OCCASIONS.find((o) => o.id === homeOf("moonrise", "wish"))!.wish!.length).toBeGreaterThan(0);
  });
});

describe("wording", () => {
  it("each occasion has wording, examples and no repeats", () => {
    for (const o of OCCASIONS) {
      expect((o.invite?.length ?? 0) + (o.wish?.length ?? 0), o.id).toBeGreaterThan(0);
      if (o.who) expect(o.whoExample, o.id).toBeTruthy();
      for (const k of ["invite", "wish"] as const) { const t = (o[k] ?? []).map((x) => x.kicker + x.headline + x.message); expect(new Set(t).size, o.id).toBe(t.length); for (const x of o[k] ?? []) { expect(x.headline.trim(), o.id).not.toBe(""); expect(/[\u0900-\u097F]/.test(x.headline + x.message), `${o.id}: ${x.headline}`).toBe(x.lang === "hi"); } }
    }
  });
  it("the calendar's own words choose the wording, not just the occasion", () => {
    const opens = (title: string, kind: "invite" | "wish" = "wish") => { const o = occasionOf({ title })!; return wordings(o.occasion, kind)[wordingFor(o.occasion, kind, title)].headline; };
    expect(opens("Gudi Padwa")).toBe("Happy Gudi Padwa");
    expect(opens("Ugadi")).toBe("Happy Ugadi");
    expect(opens("Dussehra (Vijaya Dashami)")).toBe("Happy Dussehra");
    expect(opens("Hanuman Jayanti")).toBe("Happy Hanuman Jayanti");
    expect(opens("Mahavir Jayanti")).toBe("Happy Mahavir Jayanti");
    expect(opens("Eli's Bat Mitzvah", "invite")).toBe("{name}'s Bat Mitzvah");
    expect(opens("Golden jubilee", "invite")).toBe("50 Years of {name}");
    expect(opens("Riya's birthday", "invite")).toBe("{name}'s Birthday Party");
  });
  it("recognises the new occasions without disturbing the old ones", () => {
    const id = (title: string) => occasionOf({ title })?.occasion;
    expect(id("Riya's first birthday")).toBe("first");
    expect(id("Papa's 60th birthday")).toBe("birthday");
    expect(id("Janmashtami")).toBe("janmashtami");
    expect(id("Karva Chauth")).toBe("karwachauth");
    expect(id("Vaisakhi")).toBe("baisakhi");
    expect(id("Patrick's birthday")).toBe("birthday");
    expect(id("Vishu's birthday")).toBe("birthday");
    expect(id("St Patrick's Day")).toBe("stpatrick");
    expect(id("Dinner at Meera's")).toBe("dinner");
    for (const t of ["Team standup", "Pay electricity bill", "Parent-teacher meeting", "Maths exam", "Gym", "Swimming", "Yoga", "Memorial Day", "Science fair", "Sports day", "Discount ends", "Reception class starts"]) expect(id(t), t).toBeUndefined();
  });
});

describe("numbers and initials for the designs that draw them", () => {
  it("finds an age but not a year", () => {
    const i = (headline: string) => numberIn(newInvite("invite", "milestone", "number", { who: "Papa", words: { headline, kicker: "" } }));
    expect(i("Papa turns 50!")).toBe("50");
    expect(i("New Year 2027")).toBe("");
  });
  it("takes initials from names", () => {
    const i = (who: string) => initialsOf(newInvite("invite", "wedding", "monogram", { who }));
    expect(i("Ananya & Rohan")).toEqual(["A", "R"]);
    expect(i("The Sharmas")).toEqual(["S"]);
    expect(i("")).toEqual([]);
  });
});

describe("colours", () => {
  it("turning the colours keeps black, white and greys, and comes back round", () => {
    expect(turnHue("#ffffff", 120)).toBe("#ffffff");
    expect(turnHue("#c8322f", 0)).toBe("#c8322f");
    const near = (a: string, b: string) => [1, 3, 5].every((n) => Math.abs(parseInt(a.slice(n, n + 2), 16) - parseInt(b.slice(n, n + 2), 16)) <= 2);
    expect(near(turnHue("#6a8fb0", 360), "#6a8fb0")).toBe(true);
    expect(turnHue("#c8322f", 180)).not.toBe("#c8322f");
  });
  it("text is always readable, whatever colours are picked", () => {
    for (const bg of ["#ffffff", "#000000", "#ff0000", "#808080", "#f7c948", "#12857f"]) for (const c of ["#ffffff", "#000000", "#ff0000", "#777777", bg]) expect(contrast(legible(c, bg, 4.5), bg), `${c} on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });
  it("every scheme of every design has readable words", () => {
    for (const d of DESIGNS) for (const p of d.palettes) { const on = d.behind?.(p) ?? p.bg; expect(contrast(p.ink, on), `${d.id} ${p.name}`).toBeGreaterThan(4); }
  });
  it("own colours go over the design's, and an old card without them is unchanged", () => {
    const d = designById("balloons");
    expect(paletteOf({ palette: 0 }, d)).toBe(d.palettes[0]);
    const p = paletteOf({ palette: 0, colours: { bg: "#112233", c1: "#abcdef" } }, d);
    expect([p.bg, p.c[1], p.c[0]]).toEqual(["#112233", "#abcdef", d.palettes[0].c[0]]);
  });
});

describe("a photo as the card", () => {
  const box = { x: 100, y: 110, w: 800, h: 1180 };
  const card = (p: Photo) => newInvite("invite", "birthday", "classic", { who: "Riya", date: "2027-01-16", start: "17:00", venue: "Home", rsvpName: "Priya", rsvpPhone: "98765 43210", photo: p });
  it("leaves the words all the room, and a finished card gets none of ours", () => {
    const full = fitCard(card(photo()), box, designById("classic").look, measure);
    expect(full.photo).toBeNull();
    expect(full.lines.length).toBeGreaterThan(4);
    const done = fitCard(card(photo({ asIs: true })), box, designById("classic").look, measure);
    expect(done.lines).toEqual([]);
    expect(done.fits).toBe(true);
    // The inside of a folded card still has the details.
    expect(fitCard(card(photo({ asIs: true })), box, designById("classic").look, measure, { part: "inside" }).lines.length).toBeGreaterThan(2);
  });
  it("reminds you to check a finished card's own date", () => {
    expect(checkInvite(card(photo({ asIs: true })), "2026-12-27").map((p) => `${p.level}:${p.field}`)).toEqual(["look:photo"]);
  });
});
