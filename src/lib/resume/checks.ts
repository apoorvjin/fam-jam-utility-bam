// "Resume check": things a careful reader (or an applicant-tracking system) would trip over.
// Every message says what is wrong, where, and what to do.
import { fmtDate, isDateText, isEmail, isPhone, isUrl, monthNumber, tidy, type Resume } from "./model";

export type Issue = { level: "fix" | "improve" | "tip"; where: string; text: string };

const WEAK_START = /^(responsible for|worked on|helped|assisted with|duties included|tasked with|in charge of)\b/i;
const PLACEHOLDER = /(lorem ipsum|\[(company|name|role|date|your[^\]]*)\]|\bxxx+\b|\bTBD\b|your name here|add (a )?description)/i;

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

export function checkResume(r: Resume, o: { pages?: number; unsupported?: string[]; fitted?: boolean } = {}): Issue[] {
  const out: Issue[] = [];
  const add = (level: Issue["level"], where: string, text: string) => out.push({ level, where, text });
  const b = r.basics;

  // ---- contact
  if (!tidy(b.name)) add("fix", "Name", "Add your name. It is the first thing a recruiter looks for.");
  if (!tidy(b.email)) add("fix", "E-mail", "Add an e-mail address. Employers cannot reply without one.");
  else if (!isEmail(b.email)) add("fix", "E-mail", `“${tidy(b.email)}” is not a valid e-mail address.`);
  else if (/@(.*\.)?(yahoo|rediffmail)\./i.test(b.email) === false && /^[a-z]+\d{4,}@/i.test(tidy(b.email))) add("tip", "E-mail", "An address with many digits can look unprofessional. A name-based one reads better.");
  if (!tidy(b.phone)) add("improve", "Phone", "Add a phone number so recruiters can call you.");
  else if (!isPhone(b.phone)) add("fix", "Phone", `“${tidy(b.phone)}” does not look like a phone number. Use digits, spaces, + and dashes only.`);
  if (!tidy(b.location)) add("tip", "Location", "Add your city (and country). Many employers filter by it.");
  b.links.forEach((l, i) => {
    if (tidy(l.url) && !isUrl(l.url)) add("fix", `Link ${i + 1}`, `“${tidy(l.url)}” is not a web address that will open. Check for typos or spaces.`);
    if (!tidy(l.url) && tidy(l.label)) add("improve", `Link ${i + 1}`, "This link has a label but no address.");
  });
  if (b.photo) add("tip", "Photo", "Most employers in the US, UK and Canada do not want a photo, and system software ignores it. In India and much of Asia and Europe it is common. Keep it if the employer expects one.");

  // ---- structure
  const kinds = r.sections.map((s) => s.kind);
  if (!kinds.includes("experience") && !kinds.includes("projects") && !kinds.includes("education")) add("fix", "Sections", "Add at least an Experience, Projects or Education section.");
  const titles = r.sections.map((s) => tidy(s.title).toLowerCase());
  titles.forEach((t, i) => {
    if (!t) add("fix", "Sections", "A section has no title.");
    else if (titles.indexOf(t) !== i) add("improve", "Sections", `There are two sections called “${r.sections[i].title}”. Merge them or rename one.`);
  });
  const summary = r.sections.find((s) => s.kind === "summary");
  if (summary && summary.kind === "summary") {
    const n = tidy(summary.text).length;
    if (!n) add("improve", "Summary", "The summary is empty. Write 2–3 lines, or remove the section.");
    else if (n > 600) add("improve", "Summary", `The summary is ${n} characters. Aim for under 450 (about 3 lines).`);
    if (/\b(hard[- ]?working|team player|results[- ]oriented|self[- ]motivated|go-getter)\b/i.test(summary.text)) add("tip", "Summary", "Phrases like “hard-working” or “team player” say little. Show it with a result instead.");
  }

  // ---- dates, entries and bullets
  const now = new Date();
  const nowM = now.getFullYear() * 12 + now.getMonth();
  const spans: { label: string; a: number; b: number }[] = [];
  let numbers = 0;
  let bulletsTotal = 0;
  for (const sec of r.sections) {
    const t = tidy(sec.title) || "Section";
    if (sec.kind === "experience" || sec.kind === "education" || sec.kind === "projects") {
      const entries = sec.kind === "projects" ? sec.items.map((p) => ({ id: p.id, name: p.name, start: p.start, end: p.end, current: false, bullets: p.bullets, kind: "p" as const })) : sec.kind === "experience"
        ? sec.items.map((e) => ({ id: e.id, name: e.role || e.org, start: e.start, end: e.end, current: e.current, bullets: e.bullets, kind: "e" as const }))
        : sec.items.map((e) => ({ id: e.id, name: e.degree || e.school, start: e.start, end: e.end, current: e.current, bullets: e.details, kind: "d" as const }));
      if (!entries.length && sec.kind !== "projects") add("improve", t, `The ${t} section is empty. Add an entry or remove the section.`);
      entries.forEach((e, i) => {
        const where = `${t} · ${tidy(e.name) || `entry ${i + 1}`}`;
        if (sec.kind === "experience") {
          const x = sec.items[i];
          if (!tidy(x.role)) add("fix", where, "Add the job title.");
          if (!tidy(x.org)) add("fix", where, "Add the employer's name.");
        }
        if (sec.kind === "education") {
          const x = sec.items[i];
          if (!tidy(x.school)) add("fix", where, "Add the school or college.");
          if (!tidy(x.degree)) add("improve", where, "Add the degree or course.");
        }
        if (sec.kind === "projects" && sec.items[i].link && !isUrl(sec.items[i].link)) add("fix", where, `The link “${tidy(sec.items[i].link)}” will not open. Check it for typos.`);
        for (const [label, v] of [["start", e.start], ["end", e.end]] as const) if (v && !isDateText(v)) add("fix", where, `The ${label} date “${v}” is not valid.`);
        const a = monthNumber(e.start);
        const z = e.current ? nowM : monthNumber(e.end, true);
        if (sec.kind !== "projects" && !e.start && (e.end || e.current)) add("improve", where, "There is an end date but no start date.");
        if (sec.kind === "experience" && !e.start) add("fix", where, "Add when you started. Employers expect dates for every job.");
        if (a !== null && z !== null && z < a) add("fix", where, `It ends (${fmtDate(e.end)}) before it starts (${fmtDate(e.start)}).`);
        if (a !== null && a > nowM + (sec.kind === "education" ? 60 : 0)) add("improve", where, `It starts in the future (${fmtDate(e.start)}). Check the year.`);
        if (e.current && a === null && sec.kind === "experience") add("improve", where, "Marked as current but has no start date.");
        if (sec.kind === "experience" && a !== null && z !== null && z >= a) spans.push({ label: tidy(e.name), a, b: z });
        if (sec.kind === "education" && z !== null && z > nowM && !e.current) add("tip", where, "The end date is in the future. If you are still studying, tick “current”.");

        const bl = e.bullets.map(tidy).filter(Boolean);
        if (sec.kind === "experience" && !bl.length) add("improve", where, "Add 2–4 bullet points saying what you did and what came of it.");
        if (bl.length > 7) add("improve", where, `${plural(bl.length, "bullet")}. Keep the best 4–6; long lists are skimmed.`);
        bl.forEach((x, j) => {
          const w = `${where} · bullet ${j + 1}`;
          if (x.length > 260) add("improve", w, `This bullet is ${x.length} characters long. Split it, or cut it to one or two lines.`);
          if (x.length < 18 && sec.kind === "experience") add("tip", w, "Very short. Say what you did and the result.");
          if (WEAK_START.test(x)) add("tip", w, "Starting with “responsible for / worked on / helped” is weak. Start with what you did: “Led…”, “Built…”, “Cut…”.");
          if (/^(i|my|we)\s/i.test(x)) add("tip", w, "Leave out “I” and “my”. Start with the action.");
          if (/^[a-z]/.test(x)) add("improve", w, "Start with a capital letter.");
          if (PLACEHOLDER.test(x)) add("fix", w, "This still has placeholder text.");
          if (/\d/.test(x)) numbers++;
          bulletsTotal++;
        });
        const ends = bl.filter((x) => /[.!]$/.test(x)).length;
        if (bl.length >= 2 && ends > 0 && ends < bl.length) add("tip", where, "Some bullets end with a full stop and some do not. Pick one style.");
      });
    }
    if (sec.kind === "skills") {
      const all = sec.groups.flatMap((g) => g.items.split(/[,;]/).map((x) => tidy(x).toLowerCase()).filter(Boolean));
      const seen = new Set<string>();
      for (const x of all) {
        if (seen.has(x)) add("improve", t, `“${x}” is listed more than once.`);
        seen.add(x);
      }
      if (!all.length) add("improve", t, "The skills section is empty. Add skills or remove the section.");
      if (all.length > 30) add("tip", t, `${all.length} skills is a lot. Keep the ones that matter for the job.`);
      sec.groups.forEach((g) => !tidy(g.label) && tidy(g.items) && add("tip", t, "A group of skills has no heading (like “Tools”). Headings help readers scan."));
    }
    if ((sec.kind === "certifications" || sec.kind === "awards" || sec.kind === "languages" || sec.kind === "custom") && !sec.lines.map(tidy).filter(Boolean).length) add("improve", t, `The ${t} section is empty. Add lines or remove the section.`);
    if (sec.kind === "summary" && PLACEHOLDER.test(sec.text)) add("fix", t, "The summary still has placeholder text.");
  }
  if (bulletsTotal >= 4 && numbers / bulletsTotal < 0.25) add("tip", "Experience", `Only ${numbers} of ${plural(bulletsTotal, "bullet")} contain a number. Add figures where you can truthfully (team size, % saved, money handled, customers served).`);

  // gaps between jobs
  spans.sort((x, y) => x.a - y.a);
  let reach = -Infinity;
  let prev = "";
  for (const s of spans) {
    if (reach !== -Infinity && s.a - reach > 6) add("tip", "Experience", `There is a gap of ${plural(s.a - reach - 1, "month")} between “${prev}” and “${s.label}”. That is fine, but be ready to explain it, or mention it (career break, study, caring).`);
    if (s.b > reach) {
      reach = s.b;
      prev = s.label;
    }
  }

  // text that no field would catch
  const everyText = JSON.stringify(r.sections) + JSON.stringify(b);
  if (PLACEHOLDER.test(everyText) && !out.some((x) => /placeholder/.test(x.text))) add("fix", "Text", "There is placeholder text (like “Lorem ipsum” or “[Company]”) left in the resume.");
  if (/ {2,}/.test(everyText.replace(/\\n/g, " "))) add("tip", "Text", "Some text had double spaces. They are cleaned up automatically in the PDF.");

  // ---- the PDF itself
  if (o.unsupported?.length) add("fix", "Characters", `These characters cannot be shown in the PDF fonts: ${o.unsupported.slice(0, 12).join(" ")}. Replace them with Latin, Greek or Cyrillic letters.`);
  if (o.pages !== undefined) {
    if (o.pages > 2) add("improve", "Length", `The resume is ${o.pages} pages. Recruiters read one or two. Cut the oldest or weakest entries.`);
    else if (o.pages === 2 && spans.reduce((t, x) => t + (x.b - x.a + 1), 0) < 120) add("tip", "Length", "The resume runs to two pages. With under 10 years of experience, one page is usually better.");
    if (r.onePage && o.fitted === false) add("improve", "Length", "It does not fit on one page even at the smallest comfortable type size. Shorten the text.");
  }
  const order = { fix: 0, improve: 1, tip: 2 } as const;
  return out.sort((a, c) => order[a.level] - order[c.level]);
}

export function summarizeIssues(issues: Issue[]) {
  return { fix: issues.filter((i) => i.level === "fix").length, improve: issues.filter((i) => i.level === "improve").length, tip: issues.filter((i) => i.level === "tip").length };
}
