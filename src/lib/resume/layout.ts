// Resume → PDF. Single column, real text in reading order, standard section names:
// what applicant-tracking systems and screen readers expect. Everything is measured
// with the embedded fonts, so the preview (rendered from the PDF itself) is exactly the file.
import { hex, metrics, PAGE_SIZES, PdfDoc, wrapLines, type RGB, type TextStyle } from "../pdfkit/kit";
import type { FamilyId } from "../pdfkit/fonts";
import { fmtDate, fullUrl, rangeText, shortUrl, tidy, type Education, type Experience, type Project, type Resume, type Section, type SkillGroup, type TemplateId } from "./model";

type Op =
  | { k: "text"; x: number; y: number; s: string; st: TextStyle }
  | { k: "rule"; x1: number; x2: number; y: number; w: number; c: RGB }
  | { k: "link"; x: number; y: number; w: number; h: number; uri: string }
  | { k: "img"; x: number; y: number; w: number; h: number; data: Uint8Array };

type Look = {
  family: FamilyId;
  base: number;
  nameSize: number;
  titleSize: number;
  headSize: number;
  mx: number;
  mt: number;
  mb: number;
  leading: number;
  secGap: number;
  entryGap: number;
  align: "center" | "left";
  head: "rule" | "accent";
  photo: [number, number];
};

const LOOKS: Record<TemplateId, Look> = {
  classic: { family: "serif", base: 10.5, nameSize: 23, titleSize: 11.5, headSize: 10.5, mx: 54, mt: 48, mb: 48, leading: 1.3, secGap: 12, entryGap: 6, align: "center", head: "rule", photo: [62, 78] },
  modern: { family: "sans", base: 10, nameSize: 27, titleSize: 12.5, headSize: 10.5, mx: 50, mt: 46, mb: 46, leading: 1.32, secGap: 13, entryGap: 6.5, align: "left", head: "accent", photo: [66, 82] },
  compact: { family: "sans", base: 9.3, nameSize: 19, titleSize: 10.5, headSize: 9.6, mx: 40, mt: 34, mb: 34, leading: 1.26, secGap: 8.5, entryGap: 4, align: "left", head: "rule", photo: [54, 68] },
};

export const TEMPLATES: { id: TemplateId; label: string; blurb: string }[] = [
  { id: "classic", label: "Classic", blurb: "Serif, centred heading. Traditional and safe for any employer." },
  { id: "modern", label: "Modern", blurb: "Clean sans-serif with an accent colour." },
  { id: "compact", label: "Compact", blurb: "Smaller type and tighter spacing for long careers." },
];

export type Laid = { pages: Op[][]; width: number; height: number; scale: number; unsupported: string[] };

const GRAY: RGB = [0.36, 0.36, 0.4];
const BLACK: RGB = [0.07, 0.07, 0.09];

function photoBytes(dataUrl: string | null): Uint8Array | null {
  const m = /^data:image\/jpeg;base64,(.+)$/.exec(dataUrl ?? "");
  if (!m) return null;
  const bin = atob(m[1]);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function layoutResume(doc: PdfDoc, r: Resume, scale = 1): Promise<Laid> {
  const L = LOOKS[r.template];
  await doc.preload([L.family]);
  const [pw, ph] = PAGE_SIZES[r.paper];
  const s = scale;
  const base = L.base * s;
  const lead = base * L.leading;
  const W = pw - L.mx * 2;
  const accent = hex(r.accent);
  const headColor: RGB = L.head === "accent" ? accent : BLACK;
  const used = new Set<string>();

  const st = (style: TextStyle["style"], size = base, color: RGB = BLACK): TextStyle => ({ family: L.family, style, size, color });
  const width = (t: string, x: TextStyle) => doc.width(t, x);
  const wrap = (t: string, x: TextStyle, w: number) => {
    used.add(t);
    return wrapLines(doc, t, x, Math.max(20, w));
  };
  const baseline = (top: number, size: number, leadH: number) => {
    const m = metrics(L.family, size);
    return top + (leadH - (m.ascent + Math.abs(m.descent))) / 2 + m.ascent;
  };

  // ---- pages
  const pages: Op[][] = [[]];
  let y = L.mt;
  const bottom = ph - L.mb;
  const ops = () => pages[pages.length - 1];
  const newPage = () => {
    pages.push([]);
    y = L.mt;
  };

  /** An unbreakable piece: its height, and how to draw it with its top at `top`. */
  type Chunk = { h: number; draw: (top: number) => void };
  const place = (chunks: Chunk[]) => {
    for (const c of chunks) {
      if (y + c.h > bottom && y > L.mt) newPage();
      c.draw(y);
      y += c.h;
    }
  };
  const fuse = (a: Chunk, b: Chunk): Chunk => ({ h: a.h + b.h, draw: (t) => (a.draw(t), b.draw(t + a.h)) });

  const textLine = (text: string, x: number, top: number, style: TextStyle, leadH = style.size * L.leading) => {
    if (text) ops().push({ k: "text", x, y: baseline(top, style.size, leadH), s: text, st: style });
  };
  const linkBox = (x: number, top: number, w: number, h: number, uri: string) => ops().push({ k: "link", x, y: top, w, h, uri });

  // ---- header
  const b = r.basics;
  const photo = photoBytes(b.photo);
  const [phw, phh] = L.photo;
  const photoW = photo ? phw * s : 0;
  const hw = W - (photo ? photoW + 14 : 0); // width the header text may use
  const cx = L.mx + hw / 2;
  const header: Chunk[] = [];
  const nameStyle = st("bold", L.nameSize * s, L.head === "accent" ? accent : BLACK);
  const nameText = tidy(b.name) || "Your name";
  for (const line of wrap(nameText, nameStyle, hw)) {
    const h = nameStyle.size * 1.18;
    header.push({ h, draw: (t) => textLine(line, L.align === "center" ? cx - width(line, nameStyle) / 2 : L.mx, t, nameStyle, h) });
  }
  if (tidy(b.title)) {
    const ts = st("regular", L.titleSize * s, L.head === "accent" ? accent : GRAY);
    for (const line of wrap(tidy(b.title), ts, hw)) {
      const h = ts.size * 1.35;
      header.push({ h, draw: (t) => textLine(line, L.align === "center" ? cx - width(line, ts) / 2 : L.mx, t, ts, h) });
    }
  }
  type Item = { text: string; uri?: string };
  const items: Item[] = [];
  if (tidy(b.email)) items.push({ text: tidy(b.email), uri: `mailto:${tidy(b.email)}` });
  if (tidy(b.phone)) items.push({ text: tidy(b.phone), uri: `tel:${tidy(b.phone).replace(/[^\d+]/g, "")}` });
  if (tidy(b.location)) items.push({ text: tidy(b.location) });
  for (const l of b.links) if (tidy(l.url)) items.push({ text: tidy(l.label) ? `${tidy(l.label)}: ${shortUrl(l.url)}` : shortUrl(l.url), uri: fullUrl(l.url) });
  const cs = st("regular", base * 0.97, GRAY);
  const sep = "  |  ";
  const sepW = width(sep, cs);
  const rows: Item[][] = [[]];
  let rowW = 0;
  for (const it of items) {
    used.add(it.text);
    const w = width(it.text, cs);
    const cur = rows[rows.length - 1];
    if (cur.length && rowW + sepW + w > hw) {
      rows.push([it]);
      rowW = w;
    } else {
      rowW += (cur.length ? sepW : 0) + w;
      cur.push(it);
    }
  }
  for (const row of rows.filter((x) => x.length)) {
    const total = row.reduce((a, it, i) => a + width(it.text, cs) + (i ? sepW : 0), 0);
    const h = cs.size * 1.5;
    header.push({
      h,
      draw: (t) => {
        let x = L.align === "center" ? cx - total / 2 : L.mx;
        row.forEach((it, i) => {
          if (i) {
            textLine(sep, x, t, cs, h);
            x += sepW;
          }
          textLine(it.text, x, t, cs, h);
          const w = width(it.text, cs);
          if (it.uri) linkBox(x, t, w, h, it.uri);
          x += w;
        });
      },
    });
  }
  const headerH = header.reduce((a, c) => a + c.h, 0);
  const blockH = Math.max(headerH, photo ? phh * s : 0);
  const top0 = y;
  let hy = top0 + (photo && headerH < phh * s ? (phh * s - headerH) / 2 : 0);
  for (const c of header) {
    c.draw(hy);
    hy += c.h;
  }
  if (photo) ops().push({ k: "img", x: pw - L.mx - photoW, y: top0, w: photoW, h: phh * s, data: photo });
  y = top0 + blockH + L.secGap * s * 0.6;

  // ---- sections
  const hs = st("bold", L.headSize * s, headColor);
  const headingChunk = (title: string): Chunk => {
    const text = tidy(title).toUpperCase();
    used.add(text);
    const h = hs.size * 1.25 + 5 * s;
    return {
      h: h + 3 * s,
      draw: (t) => {
        textLine(text, L.mx, t, hs, hs.size * 1.25);
        ops().push({ k: "rule", x1: L.mx, x2: L.mx + W, y: t + h - 1.5 * s, w: L.head === "accent" ? 1.1 : 0.6, c: L.head === "accent" ? accent : [0.25, 0.25, 0.28] });
      },
    };
  };
  const gap = (h: number): Chunk => ({ h: h * s, draw: () => {} });

  const dated = (left: string, right: string, ls: TextStyle, rs: TextStyle): Chunk[] => {
    const rw = right ? width(right, rs) + 12 : 0;
    const lines = wrap(left, ls, W - rw);
    return lines.map((line, i) => {
      const h = ls.size * L.leading;
      return {
        h,
        draw: (t) => {
          textLine(line, L.mx, t, ls, h);
          if (i === 0 && right) textLine(right, L.mx + W - width(right, rs), t, rs, h);
        },
      };
    });
  };

  const bullets = (lines: string[]): Chunk[] => {
    const indent = 11 * s;
    const bs = st("regular", base);
    const out: Chunk[] = [];
    for (const raw of lines) {
      const text = tidy(raw);
      if (!text) continue;
      const wrapped = wrap(text, bs, W - indent - 4);
      const h = lead;
      // One chunk per bullet (kept whole), so a bullet is never split across pages.
      out.push({
        h: h * wrapped.length,
        draw: (t) => {
          textLine("•", L.mx + 2 * s, t, bs, h);
          wrapped.forEach((ln, i) => textLine(ln, L.mx + indent, t + i * h, bs, h));
        },
      });
    }
    return out;
  };

  const experience = (e: Experience): Chunk[] => {
    const role = tidy(e.role);
    const org = tidy(e.org);
    const head = role || org;
    const ch: Chunk[] = dated(head, rangeText(e.start, e.end, e.current), st("bold", base * 1.04), st("regular", base * 0.97, GRAY));
    const sub = role ? org : "";
    if (sub || tidy(e.location)) ch.push(...dated(sub, tidy(e.location), st("italic", base), st("italic", base * 0.97, GRAY)).map((c, i) => (i === 0 && !sub ? c : c)));
    return [...ch, ...bullets(e.bullets)];
  };
  const education = (e: Education): Chunk[] => {
    const head = tidy(e.degree) || tidy(e.school);
    const ch: Chunk[] = dated(head, rangeText(e.start, e.end, e.current), st("bold", base * 1.04), st("regular", base * 0.97, GRAY));
    const sub = tidy(e.degree) ? tidy(e.school) : "";
    if (sub || tidy(e.location)) ch.push(...dated(sub, tidy(e.location), st("italic", base), st("italic", base * 0.97, GRAY)));
    return [...ch, ...bullets(e.details)];
  };
  const project = (p: Project): Chunk[] => {
    const name = tidy(p.name);
    const ps = st("bold", base * 1.04);
    const dates = rangeText(p.start, p.end, false);
    const link = tidy(p.link) ? shortUrl(p.link) : "";
    const ch: Chunk[] = [];
    const rs = st("regular", base * 0.97, GRAY);
    const rw = dates ? width(dates, rs) + 12 : 0;
    const label = link ? `${name}  |  ` : name;
    used.add(label);
    used.add(link);
    const lw = width(label, ps);
    const ls = st("regular", base * 0.97, accent);
    // Name and link on one line when they fit; otherwise the name wraps and the link follows on its own line.
    if (name && lw + width(link, ls) <= W - rw) {
      const h = ps.size * L.leading;
      ch.push({
        h,
        draw: (t) => {
          textLine(label, L.mx, t, ps, h);
          if (link) {
            textLine(link, L.mx + lw, t, ls, h);
            linkBox(L.mx + lw, t, width(link, ls), h, fullUrl(p.link));
          }
          if (dates) textLine(dates, L.mx + W - width(dates, rs), t, rs, h);
        },
      });
    } else {
      ch.push(...dated(name || link, dates, ps, rs));
      if (name && link) {
        const h = ls.size * L.leading;
        ch.push({
          h,
          draw: (t) => {
            textLine(link, L.mx, t, ls, h);
            linkBox(L.mx, t, width(link, ls), h, fullUrl(p.link));
          },
        });
      }
    }
    return [...ch, ...bullets(p.bullets)];
  };
  const skills = (groups: SkillGroup[]): Chunk[] => {
    const live = groups.filter((g) => tidy(g.items));
    const ls = st("bold", base);
    const labels = live.map((g) => (tidy(g.label) ? `${tidy(g.label).replace(/:$/, "")}:` : ""));
    const lw = Math.max(0, ...labels.map((l) => (l ? width(l, ls) : 0)));
    const col = lw ? Math.min(lw + 8 * s, W * 0.32) : 0;
    const bs = st("regular", base);
    return live.map((g, i) => {
      const lines = wrap(tidy(g.items).replace(/\s*,\s*/g, ", "), bs, W - col);
      return {
        h: lines.length * lead,
        draw: (t) => {
          if (labels[i]) textLine(labels[i], L.mx, t, ls, lead);
          lines.forEach((ln, j) => textLine(ln, L.mx + col, t + j * lead, bs, lead));
        },
      };
    });
  };
  const paragraphs = (text: string): Chunk[] => {
    const bs = st("regular", base);
    return tidy(text)
      .split(/\n+/)
      .filter(Boolean)
      .flatMap((para) => {
        const lines = wrap(para, bs, W);
        return lines.map((ln) => ({ h: lead, draw: (t: number) => textLine(ln, L.mx, t, bs, lead) }));
      });
  };

  const body = (sec: Section): Chunk[][] => {
    // Each inner array is one "entry": its chunks are placed in order, with a small gap before the next.
    switch (sec.kind) {
      case "summary": return [paragraphs(sec.text)];
      case "experience": return sec.items.filter((e) => tidy(e.role) || tidy(e.org)).map(experience);
      case "education": return sec.items.filter((e) => tidy(e.degree) || tidy(e.school)).map(education);
      case "projects": return sec.items.filter((p) => tidy(p.name)).map(project);
      case "skills": return [skills(sec.groups)];
      case "languages": return [paragraphs(sec.lines.map(tidy).filter(Boolean).join("  ·  "))];
      default: return [bullets(sec.lines)];
    }
  };

  for (const sec of r.sections) {
    const entries = body(sec).filter((e) => e.length);
    if (!entries.length) continue;
    const flat: Chunk[] = [];
    entries.forEach((e, i) => {
      if (i) flat.push(gap(L.entryGap));
      flat.push(...e);
    });
    // The heading never sits alone at the bottom: it travels with the first lines of the first entry.
    const first = entries[0];
    const lead2 = first.slice(0, Math.min(first.length, first.length > 2 ? 3 : first.length));
    const together = lead2.reduce(fuse, headingChunk(sec.title));
    const rest = flat.slice(lead2.length);
    place([together, ...rest]);
    y += L.secGap * s;
  }

  // ---- footer on later pages
  if (pages.length > 1) {
    const fs = st("regular", 8.5, GRAY);
    pages.forEach((p, i) => {
      const t = `${tidy(b.name) || "Resume"}  ·  Page ${i + 1} of ${pages.length}`;
      p.push({ k: "text", x: pw / 2 - width(t, fs) / 2, y: ph - L.mb / 2 + 3, s: t, st: fs });
      used.add(t);
    });
  }

  // ---- characters the font cannot show
  const set = new Set((await doc.font(L.family, "regular")).getCharacterSet());
  const bad = new Set<string>();
  for (const t of used) for (const ch of t) if (!/\s/.test(ch) && !set.has(ch.codePointAt(0)!)) bad.add(ch);
  return { pages, width: pw, height: ph, scale, unsupported: [...bad] };
}

export type MadeResume = { bytes: Uint8Array; pages: number; scale: number; fits: boolean; unsupported: string[] };

/** Build the PDF. With `onePage`, type shrinks step by step (to 80%) until everything fits on a page. */
export async function buildResumePdf(r: Resume): Promise<MadeResume> {
  const doc = await PdfDoc.create({ title: `${tidy(r.basics.name) || "Resume"} – Resume`, author: tidy(r.basics.name), subject: tidy(r.basics.title), language: "en" });
  let laid = await layoutResume(doc, r, 1);
  let fits = laid.pages.length <= 1;
  if (r.onePage && laid.pages.length > 1) {
    for (let s = 0.98; s >= 0.795; s -= 0.02) {
      const trial = await layoutResume(doc, r, s);
      laid = trial;
      if (trial.pages.length <= 1) {
        fits = true;
        break;
      }
    }
  }
  const out = await PdfDoc.create({ title: `${tidy(r.basics.name) || "Resume"} – Resume`, author: tidy(r.basics.name), subject: tidy(r.basics.title), language: "en" });
  // Lay out again on the document we keep, so only its fonts are embedded.
  const final = await layoutResume(out, r, laid.scale);
  for (const ops of final.pages) {
    const page = out.addPage(final.width, final.height);
    for (const op of ops) {
      if (op.k === "text") page.text(op.s, op.x, op.y, op.st);
      else if (op.k === "rule") page.line(op.x1, op.y, op.x2, op.y, op.w, op.c);
      else if (op.k === "link") page.link(op.x, op.y, op.w, op.h, op.uri);
      else page.image(await out.embedImage(op.data, "jpg"), op.x, op.y, op.w, op.h);
    }
  }
  return { bytes: await out.save(), pages: final.pages.length, scale: final.scale, fits: r.onePage ? fits : final.pages.length <= 1, unsupported: final.unsupported };
}

/** Plain text version (for pasting into online forms). */
export function resumeText(r: Resume): string {
  const out: string[] = [];
  const b = r.basics;
  out.push(tidy(b.name));
  if (tidy(b.title)) out.push(tidy(b.title));
  out.push([b.email, b.phone, b.location, ...b.links.map((l) => (tidy(l.url) ? shortUrl(l.url) : ""))].map(tidy).filter(Boolean).join(" | "));
  const bl = (xs: string[]) => xs.map(tidy).filter(Boolean).map((x) => `- ${x}`);
  for (const sec of r.sections) {
    const lines: string[] = [];
    if (sec.kind === "summary") lines.push(tidy(sec.text));
    else if (sec.kind === "experience")
      for (const e of sec.items) lines.push("", [tidy(e.role), tidy(e.org)].filter(Boolean).join(", ") + (rangeText(e.start, e.end, e.current) ? `  (${rangeText(e.start, e.end, e.current)})` : ""), ...(tidy(e.location) ? [tidy(e.location)] : []), ...bl(e.bullets));
    else if (sec.kind === "education")
      for (const e of sec.items) lines.push("", [tidy(e.degree), tidy(e.school)].filter(Boolean).join(", ") + (rangeText(e.start, e.end, e.current) ? `  (${rangeText(e.start, e.end, e.current)})` : ""), ...bl(e.details));
    else if (sec.kind === "projects")
      for (const p of sec.items) lines.push("", [tidy(p.name), tidy(p.link) ? shortUrl(p.link) : ""].filter(Boolean).join(" - ") + (rangeText(p.start, p.end, false) ? `  (${rangeText(p.start, p.end, false)})` : ""), ...bl(p.bullets));
    else if (sec.kind === "skills") {
      for (const g of sec.groups) if (tidy(g.items)) lines.push(`${tidy(g.label) ? tidy(g.label) + ": " : ""}${tidy(g.items)}`);
    }
    else if (sec.kind === "languages") lines.push(sec.lines.map(tidy).filter(Boolean).join(", "));
    else lines.push(...bl(sec.lines));
    const body = lines.filter((l, i, a) => !(l === "" && (i === 0 || a[i - 1] === "")));
    if (body.some(Boolean)) out.push("", tidy(sec.title).toUpperCase(), ...body.filter((l, i) => !(i === 0 && l === "")));
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n") + "\n";
}

void fmtDate;
