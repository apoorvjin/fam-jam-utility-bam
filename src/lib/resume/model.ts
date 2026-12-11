// Resume data: what a person types. Layout and checks work from this.

export type Link = { label: string; url: string };

export type Experience = { id: string; role: string; org: string; location: string; start: string; end: string; current: boolean; bullets: string[] };
export type Education = { id: string; degree: string; school: string; location: string; start: string; end: string; current: boolean; details: string[] };
export type Project = { id: string; name: string; link: string; start: string; end: string; bullets: string[] };
export type SkillGroup = { id: string; label: string; items: string };

export type SectionKind = "summary" | "experience" | "education" | "projects" | "skills" | "certifications" | "awards" | "languages" | "custom";

export type Section =
  | { id: string; kind: "summary"; title: string; text: string }
  | { id: string; kind: "experience"; title: string; items: Experience[] }
  | { id: string; kind: "education"; title: string; items: Education[] }
  | { id: string; kind: "projects"; title: string; items: Project[] }
  | { id: string; kind: "skills"; title: string; groups: SkillGroup[] }
  | { id: string; kind: "certifications" | "awards" | "languages" | "custom"; title: string; lines: string[] };

export type TemplateId = "classic" | "modern" | "compact";

export type Resume = {
  id: string;
  /** Name of this version in the list ("For banks", "Teaching"). */
  label: string;
  template: TemplateId;
  accent: string;
  paper: "a4" | "letter";
  /** Shrink the type a little (never below 80%) so it fits on one page. */
  onePage: boolean;
  basics: { name: string; title: string; email: string; phone: string; location: string; links: Link[]; photo: string | null };
  sections: Section[];
  updated: number;
};

export type ResumesDoc = { version: 1; resumes: Resume[]; activeId: string | null };

export const uid = () => Math.random().toString(36).slice(2, 10);

export const SECTION_INFO: Record<SectionKind, { title: string; blurb: string }> = {
  summary: { title: "Summary", blurb: "Two or three lines about you" },
  experience: { title: "Experience", blurb: "Jobs, internships, volunteering" },
  education: { title: "Education", blurb: "Schools, degrees, courses" },
  projects: { title: "Projects", blurb: "Things you built or led" },
  skills: { title: "Skills", blurb: "Grouped, like Languages: Python, Java" },
  certifications: { title: "Certifications", blurb: "Licences and certificates" },
  awards: { title: "Awards", blurb: "Prizes and recognition" },
  languages: { title: "Languages", blurb: "Spoken languages and level" },
  custom: { title: "Other", blurb: "Anything else, as short lines" },
};

export function newSection(kind: SectionKind): Section {
  const title = SECTION_INFO[kind].title;
  const id = uid();
  switch (kind) {
    case "summary": return { id, kind, title, text: "" };
    case "experience": return { id, kind, title, items: [] };
    case "education": return { id, kind, title, items: [] };
    case "projects": return { id, kind, title, items: [] };
    case "skills": return { id, kind, title, groups: [] };
    default: return { id, kind, title, lines: [] };
  }
}

export const newExperience = (): Experience => ({ id: uid(), role: "", org: "", location: "", start: "", end: "", current: false, bullets: [""] });
export const newEducation = (): Education => ({ id: uid(), degree: "", school: "", location: "", start: "", end: "", current: false, details: [] });
export const newProject = (): Project => ({ id: uid(), name: "", link: "", start: "", end: "", bullets: [""] });
export const newGroup = (): SkillGroup => ({ id: uid(), label: "", items: "" });

export function blankResume(): Resume {
  return {
    id: uid(),
    label: "My resume",
    template: "classic",
    accent: "#1f4e79",
    paper: "a4",
    onePage: false,
    basics: { name: "", title: "", email: "", phone: "", location: "", links: [], photo: null },
    sections: [newSection("summary"), newSection("experience"), newSection("education"), newSection("skills")],
    updated: Date.now(),
  };
}

/** A filled-in example, so the first preview is not blank. */
export function sampleResume(): Resume {
  const r = blankResume();
  r.label = "Example";
  r.basics = { name: "Meera Rao", title: "Operations Manager", email: "meera.rao@example.com", phone: "+91 98765 43210", location: "Pune, India", links: [{ label: "LinkedIn", url: "linkedin.com/in/meerarao" }], photo: null };
  r.sections = [
    { id: uid(), kind: "summary", title: "Summary", text: "Operations manager with 8 years of experience running warehouse and delivery teams. Cut order errors by 31% and delivery time by two days." },
    {
      id: uid(), kind: "experience", title: "Experience",
      items: [
        { id: uid(), role: "Operations Manager", org: "Sunrise Logistics", location: "Pune", start: "2021-04", end: "", current: true, bullets: ["Lead a team of 42 across three warehouses and a fleet of 25 vehicles.", "Cut order errors by 31% by introducing barcode checks at packing.", "Reduced average delivery time from 5 days to 3 days by re-planning routes."] },
        { id: uid(), role: "Assistant Manager", org: "Metro Retail", location: "Mumbai", start: "2017-06", end: "2021-03", current: false, bullets: ["Managed stock worth ₹4.2 crore with under 0.5% yearly loss.", "Trained 60 new staff on billing and customer service."] },
      ],
    },
    { id: uid(), kind: "education", title: "Education", items: [{ id: uid(), degree: "B.Com, Commerce", school: "University of Pune", location: "Pune", start: "2014-06", end: "2017-04", current: false, details: ["First class with distinction"] }] },
    { id: uid(), kind: "skills", title: "Skills", groups: [{ id: uid(), label: "Operations", items: "Inventory control, Route planning, Vendor negotiation" }, { id: uid(), label: "Tools", items: "Excel, Tally, SAP basics" }] },
    { id: uid(), kind: "languages", title: "Languages", lines: ["English (fluent)", "Hindi (native)", "Marathi (native)"] },
  ];
  return r;
}

// ----------------------------------------------------------------- dates ("YYYY" or "YYYY-MM")
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const isDateText = (s: string) => /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(s);

export function fmtDate(s: string): string {
  if (!isDateText(s)) return "";
  return s.length === 4 ? s : `${MONTHS[+s.slice(5) - 1]} ${s.slice(0, 4)}`;
}

/** "Mar 2021 – Present", "2014 – 2017", or just one end. */
export function rangeText(start: string, end: string, current: boolean): string {
  const a = fmtDate(start);
  const b = current ? "Present" : fmtDate(end);
  if (a && b) return `${a} – ${b}`;
  return a || b;
}

/** Months since year 0, for comparing: "2021-04" → number. Year-only means January (start) or December (end). */
export function monthNumber(s: string, asEnd = false): number | null {
  if (!isDateText(s)) return null;
  const y = +s.slice(0, 4);
  const m = s.length === 4 ? (asEnd ? 12 : 1) : +s.slice(5, 7);
  return y * 12 + m - 1;
}

const CONTROL = new RegExp("[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f\\u200b\\u2028\\u2029\\ufeff]", "g");

/** Normalise typed text: one space between words, no stray spaces or control characters. */
export function tidy(s: string): string {
  return s.normalize("NFC").replace(CONTROL, "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").trim();
}

/** A web address as people type it → one with https://. */
export function fullUrl(u: string): string {
  const t = u.trim();
  if (!t) return "";
  if (/^mailto:/i.test(t)) return t;
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}
export const shortUrl = (u: string) => u.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "");
export const isUrl = (u: string) => /^https?:\/\/[^\s/$.?#][^\s]*\.[^\s]{2,}$/i.test(fullUrl(u)) && !/\s/.test(u.trim());
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(s.trim());
/** Digits in a phone number (7–15 allowed, with +, spaces, dashes, brackets). */
export const isPhone = (s: string) => /^[+()\d\s.\-]+$/.test(s.trim()) && (s.match(/\d/g) ?? []).length >= 7 && (s.match(/\d/g) ?? []).length <= 15;
