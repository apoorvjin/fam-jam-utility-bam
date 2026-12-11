import { beforeAll, describe, expect, it } from "vitest";
import { checkResume } from "../lib/resume/checks";
import { buildResumePdf, resumeText } from "../lib/resume/layout";
import { blankResume, fmtDate, isDateText, isEmail, isPhone, isUrl, newExperience, newSection, rangeText, sampleResume, tidy, uid, type Resume, type TemplateId } from "../lib/resume/model";
import { readPdf, useDiskFonts } from "./helpers";

beforeAll(() => useDiskFonts());

const text = async (r: Resume) => {
  const made = await buildResumePdf(r);
  return { made, pdf: await readPdf(made.bytes) };
};

describe("resume text and dates", () => {
  it("formats dates and ranges", () => {
    expect(fmtDate("2021-04")).toBe("Apr 2021");
    expect(fmtDate("2014")).toBe("2014");
    expect(fmtDate("2021-13")).toBe("");
    expect(rangeText("2021-04", "", true)).toBe("Apr 2021 – Present");
    expect(rangeText("2014-06", "2017-04", false)).toBe("Jun 2014 – Apr 2017");
    expect(rangeText("", "2017", false)).toBe("2017");
    expect(isDateText("2021-4")).toBe(false);
  });
  it("cleans typed text", () => {
    expect(tidy("  Led   a team of  5 ​ ")).toBe("Led a team of 5");
    expect(tidy("a \n  b")).toBe("a\nb");
  });
  it("validates contact details", () => {
    expect(isEmail("meera.rao@example.com")).toBe(true);
    expect(isEmail("meera@example")).toBe(false);
    expect(isPhone("+91 98765-43210")).toBe(true);
    expect(isPhone("12345")).toBe(false);
    expect(isPhone("call me")).toBe(false);
    expect(isUrl("linkedin.com/in/x")).toBe(true);
    expect(isUrl("not a url")).toBe(false);
  });
});

describe("resume PDF", () => {
  for (const t of ["classic", "modern", "compact"] as TemplateId[]) {
    it(`${t}: every word is real text, in reading order, with working links`, async () => {
      const r = { ...sampleResume(), template: t };
      const { made, pdf } = await text(r);
      expect(made.pages).toBe(1);
      expect(made.unsupported).toEqual([]);
      const all = pdf.text.join("\n");
      const flat = all.replace(/\s+/g, " ");
      for (const must of ["Meera Rao", "Operations Manager", "meera.rao@example.com", "+91 98765 43210", "Pune, India", "SUMMARY", "EXPERIENCE", "EDUCATION", "SKILLS", "Sunrise Logistics", "Apr 2021 – Present", "Jun 2017 – Mar 2021", "₹4.2 crore", "B.Com, Commerce", "Inventory control, Route planning, Vendor negotiation", "Tools:", "English (fluent)"])
        expect(flat, must).toContain(must);
      // reading order: header, then sections in the order given
      const at = (s: string) => flat.indexOf(s);
      expect(at("Meera Rao")).toBeLessThan(at("SUMMARY"));
      expect(at("SUMMARY")).toBeLessThan(at("EXPERIENCE"));
      expect(at("EXPERIENCE")).toBeLessThan(at("EDUCATION"));
      expect(at("Sunrise Logistics")).toBeLessThan(at("Metro Retail"));
      // links: mail, tel and the website
      const uris = pdf.links.map((l) => l.url);
      expect(uris).toContain("mailto:meera.rao@example.com");
      expect(uris).toContain("https://linkedin.com/in/meerarao");
      expect(pdf.info.Title).toBe("Meera Rao – Resume");
      expect(pdf.info.Author).toBe("Meera Rao");
    });
  }

  it("keeps everything inside the margins and uses the chosen paper", async () => {
    for (const paper of ["a4", "letter"] as const) {
      const { pdf } = await text({ ...sampleResume(), paper });
      const [w, h] = pdf.sizes[0];
      expect(Math.round(w)).toBe(paper === "a4" ? 595 : 612);
      for (const it of pdf.items) {
        expect(it.x).toBeGreaterThanOrEqual(30);
        expect(it.x + it.w).toBeLessThanOrEqual(w - 30);
        expect(it.y).toBeGreaterThanOrEqual(20);
        expect(it.y).toBeLessThanOrEqual(h - 20);
      }
    }
  });

  it("runs onto a second page without splitting a bullet, and numbers the pages", async () => {
    const r = sampleResume();
    const exp = r.sections.find((s) => s.kind === "experience")!;
    if (exp.kind !== "experience") throw new Error();
    for (let i = 0; i < 9; i++) exp.items.push({ ...newExperience(), role: `Role ${i}`, org: `Company ${i}`, start: "2010-01", end: "2012-01", bullets: [`Delivered result number ${i} with a long sentence that takes up some room on the line so that it wraps once at least or twice maybe even three times over.`, "Second bullet for this role."] });
    const { made, pdf } = await text(r);
    expect(made.pages).toBe(2);
    const t2 = pdf.text[1];
    expect(t2).toContain("Page 2 of 2");
    expect(pdf.text[0]).toContain("Page 1 of 2");
    // every bullet appears exactly once overall
    const all = pdf.text.join(" ").replace(/\s+/g, " ");
    for (let i = 0; i < 9; i++) expect(all.split(`Role ${i}`).length - 1).toBe(1);
  });

  it("'fit on one page' shrinks the type, never below 80%, and says when it cannot", async () => {
    const r = sampleResume();
    const exp = r.sections.find((s) => s.kind === "experience")!;
    if (exp.kind !== "experience") throw new Error();
    exp.items[0].bullets.push("Extra bullet one with some more words in it for length.", "Extra bullet two with some more words in it for length.", "Extra bullet three with some more words in it for length.", "Extra bullet four with some more words in it for length.");
    r.template = "classic";
    const natural = await text(r);
    expect(natural.made.pages).toBe(1);
    // make it a little too long for one page
    for (let i = 0; i < 6; i++) exp.items.push({ ...newExperience(), role: `Extra ${i}`, org: "Org", start: "2009-01", end: "2010-01", bullets: ["One line of text here for the bullet.", "Another bullet that is also short."] });
    const long = await text(r);
    expect(long.made.pages).toBe(2);
    const fitted = await text({ ...r, onePage: true });
    expect(fitted.made.scale).toBeLessThan(1);
    expect(fitted.made.scale).toBeGreaterThanOrEqual(0.79);
    if (fitted.made.fits) expect(fitted.made.pages).toBe(1);
    // far too long: stays at the floor and reports it
    for (let i = 0; i < 30; i++) exp.items.push({ ...newExperience(), role: `Many ${i}`, org: "Org", start: "2000-01", end: "2001-01", bullets: ["A bullet.", "Another bullet."] });
    const huge = await text({ ...r, onePage: true });
    expect(huge.made.fits).toBe(false);
    expect(huge.made.pages).toBeGreaterThan(1);
  });

  it("reports characters the fonts cannot draw, and handles accents, rupee and Cyrillic", async () => {
    const r = sampleResume();
    r.basics.name = "José Łukasz Nguyễn Иван";
    const ok = await text(r);
    expect(ok.made.unsupported).toEqual([]);
    expect(ok.pdf.text.join(" ")).toContain("José Łukasz Nguyễn Иван");
    r.basics.title = "इंजीनियर 日本語";
    const bad = await text(r);
    expect(bad.made.unsupported.join("")).toContain("इ");
    const issues = checkResume(r, { unsupported: bad.made.unsupported });
    expect(issues.find((i) => i.where === "Characters")?.level).toBe("fix");
  });

  it("embeds a photo as an image and leaves room for it", async () => {
    const jpg = Buffer.from("/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAj/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AL+AB//Z", "base64").toString("base64");
    const r = { ...sampleResume(), template: "modern" as const };
    r.basics.photo = `data:image/jpeg;base64,${jpg}`;
    const { made, pdf } = await text(r);
    expect(made.pages).toBe(1);
    const nameItem = pdf.items.find((i) => i.str.includes("Meera"))!;
    expect(nameItem.x + nameItem.w).toBeLessThan(500);
  });

  it("plain-text version has the same facts", () => {
    const t = resumeText(sampleResume());
    expect(t).toContain("Meera Rao");
    expect(t).toContain("EXPERIENCE");
    expect(t).toContain("Operations Manager, Sunrise Logistics  (Apr 2021 – Present)");
    expect(t).toContain("- Cut order errors by 31%");
    expect(t).toContain("Operations: Inventory control");
    expect(t).not.toMatch(/\n{3,}/);
  });
});

describe("resume check", () => {
  const find = (r: Resume, re: RegExp) => checkResume(r).filter((i) => re.test(i.text));
  it("a good resume has nothing to fix", () => {
    const issues = checkResume(sampleResume(), { pages: 1 });
    expect(issues.filter((i) => i.level === "fix")).toEqual([]);
  });
  it("finds missing and wrong contact details", () => {
    const r = blankResume();
    expect(checkResume(r).map((i) => i.where)).toEqual(expect.arrayContaining(["Name", "E-mail"]));
    r.basics = { ...r.basics, name: "A", email: "a@b", phone: "abc", links: [{ label: "Site", url: "no spaces allowed" }] };
    const t = checkResume(r).map((i) => i.text).join("|");
    expect(t).toContain("not a valid e-mail");
    expect(t).toContain("does not look like a phone number");
    expect(t).toContain("will open");
  });
  it("finds date problems", () => {
    const r = sampleResume();
    const exp = r.sections[1];
    if (exp.kind !== "experience") throw new Error();
    exp.items[1].end = "2016-01"; // before its start (2017-06)
    expect(find(r, /ends \(Jan 2016\) before it starts \(Jun 2017\)/)).toHaveLength(1);
    exp.items[1].end = "2021-03";
    exp.items[0].start = "";
    expect(find(r, /Add when you started/)).toHaveLength(1);
    exp.items[0].start = "2999-01";
    expect(find(r, /starts in the future/)).toHaveLength(1);
  });
  it("reports gaps between jobs in months, exactly", () => {
    const r = sampleResume();
    const exp = r.sections[1];
    if (exp.kind !== "experience") throw new Error();
    exp.items[1].end = "2020-03"; // job 2 ends Mar 2020, job 1 starts Apr 2021: 12 months in between
    const gap = find(r, /gap of/);
    expect(gap).toHaveLength(1);
    expect(gap[0].text).toContain("12 months");
    exp.items[1].end = "2021-02"; // one month: no gap warning
    expect(find(r, /gap of/)).toHaveLength(0);
  });
  it("gives bullet advice", () => {
    const r = sampleResume();
    const exp = r.sections[1];
    if (exp.kind !== "experience") throw new Error();
    exp.items[0].bullets = ["responsible for the team", "I led the move", "Cut costs by 10%.", "x".repeat(300)];
    const t = checkResume(r).map((i) => i.text).join("|");
    expect(t).toContain("weak");
    expect(t).toContain("Leave out “I”");
    expect(t).toContain("Start with a capital letter");
    expect(t).toContain("Some bullets end with a full stop");
    expect(t).toContain("300 characters");
  });
  it("catches placeholders, duplicates and empty sections", () => {
    const r = sampleResume();
    r.sections.push({ ...newSection("skills"), id: uid(), kind: "skills", title: "Skills", groups: [{ id: "g", label: "", items: "Excel, excel, Tally" }] } as any);
    const t = checkResume(r).map((i) => i.text).join("|");
    expect(t).toContain("listed more than once");
    expect(t).toContain("two sections called");
    const q = sampleResume();
    q.basics.name = "[Name]";
    q.sections[0] = { id: "s", kind: "summary", title: "Summary", text: "Lorem ipsum dolor" };
    expect(checkResume(q).some((i) => i.level === "fix" && /placeholder/.test(i.text))).toBe(true);
    const e = sampleResume();
    e.sections.push(newSection("awards"));
    expect(checkResume(e).some((i) => /Awards section is empty/.test(i.text))).toBe(true);
  });
  it("orders fixes before improvements before tips and counts pages", () => {
    const r = blankResume();
    r.basics.photo = "data:image/jpeg;base64,AAAA";
    const levels = checkResume(r, { pages: 3 }).map((i) => i.level);
    expect(levels).toEqual([...levels].sort((a, b) => ["fix", "improve", "tip"].indexOf(a) - ["fix", "improve", "tip"].indexOf(b)));
    expect(checkResume(r, { pages: 3 }).some((i) => /3 pages/.test(i.text))).toBe(true);
  });
});
