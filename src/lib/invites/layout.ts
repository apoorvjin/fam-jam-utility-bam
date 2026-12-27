// Fits the words into the space a design leaves free. No drawing here: text widths come from a
// `measure` function, so the same code runs in the app (canvas) and in tests.
import { dateLine, dayText, isAsIs, isHindi, timeLine, word, type Invite, type WordKey } from "./model";

export type Box = { x: number; y: number; w: number; h: number };
export type Role = "head" | "body" | "strong";
/** Sizes are for a card 1000 units wide. */
export type Look = {
  headSize: number;
  headLine: number;
  headUpper: boolean;
  headSpacing: number;
  kickerUpper: boolean;
  kickerSpacing: number;
  align: "top" | "middle" | "bottom";
  /** Share of the width used by the first and last lines, for designs that curve in at the top and bottom. */
  ends?: number;
  /** Lines start at the left edge instead of being centred. */
  across?: "left";
};
export type Field = WordKey | "date" | "start" | "venue" | "extra" | "rsvpName" | "qr" | "photo" | "rule";
export type Line = { text: string; x: number; y: number; size: number; role: Role; tone: "ink" | "accent" | "soft"; spacing: number; field: Field; left?: boolean };
export type Fitted = { lines: Line[]; photo: Box | null; qr: (Box & { caption: string }) | null; rules: Box[]; areas: { field: Field; box: Box }[]; fits: boolean; smallest: number; scale: number };
export type Measure = (text: string, size: number, role: Role, spacing: number) => number;

const LATIN_ONLY = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\p{Z}\s]*$/u;
/** Capitals and letter spacing only suit alphabets like ours; Hindi letters must stay joined. */
export const canSpace = (s: string) => LATIN_ONLY.test(s);

const seg = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const letters = (s: string) => (seg ? [...seg.segment(s)].map((x) => x.segment) : [...s]);

function greedy(text: string, max: number, width: (s: string) => number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    let line = "";
    for (let wd of para.split(/[ \t]+/).filter(Boolean)) {
      const trial = line ? `${line} ${wd}` : wd;
      if (width(trial) <= max) { line = trial; continue; }
      if (line) out.push(line);
      // One word wider than the space (a web address): break it between letters.
      while (width(wd) > max) {
        const ls = letters(wd);
        let n = ls.length - 1;
        while (n > 1 && width(ls.slice(0, n).join("")) > max) n--;
        if (n < 1) break;
        out.push(ls.slice(0, n).join(""));
        wd = ls.slice(n).join("");
        if (!wd) break;
      }
      line = wd;
    }
    out.push(line);
  }
  while (out.length && !out[out.length - 1]) out.pop();
  while (out.length && !out[0]) out.shift();
  return out;
}

/** Wrap into as few lines as possible, then even the lines out so no word is left alone at the end. */
export function wrapEven(text: string, max: number, width: (s: string) => number): string[] {
  const best = greedy(text, max, width);
  if (best.length < 2) return best;
  // Never narrower than the longest word, or it would be cut in two.
  let lo = Math.min(max, Math.max(max * 0.4, ...text.split(/\s+/).map(width)));
  let hi = max;
  let out = best;
  for (let k = 0; k < 9; k++) {
    const mid = (lo + hi) / 2;
    const t = greedy(text, mid, width);
    if (t.length <= best.length && t.every((l) => width(l) <= max)) { out = t; hi = mid; } else lo = mid;
  }
  return out;
}

/** A main line in two rows reads better broken after a comma: "Thank you, / Mom", not "Thank / you, Mom". */
function headRows(rows: string[], text: string, max: number, width: (s: string) => number): string[] {
  if (rows.length !== 2 || text.includes("\n")) return rows;
  const m = /^(.+[,!?:])\s+(.+)$/.exec(text);
  return m && width(m[1]) <= max && width(m[2]) <= max ? [m[1], m[2]] : rows;
}

type Block =
  | { kind: "text"; field: Field; text: string; size: number; role: Role; tone: Line["tone"]; lead: number; gap: number; spacing: number; whole?: boolean; narrow?: number }
  | { kind: "photo"; w: number; h: number; gap: number }
  | { kind: "qr"; size: number; caption: string; gap: number }
  | { kind: "rule"; gap: number };

/** The front of a folded card has only the greeting; the inside has the rest. */
export type Part = "all" | "front" | "inside";

export function blocksOf(i: Invite, look: Look, part: Part, photoRatio: number, qrCaption: string): Block[] {
  const out: Block[] = [];
  const text = (field: Field, raw: string, b: Partial<Extract<Block, { kind: "text" }>>) => {
    const t = raw.replace(/[ \t]+/g, " ").trim();
    if (!t) return;
    const plain = canSpace(t);
    out.push({ kind: "text", field, text: t, size: 32, role: "body", tone: "ink", lead: 1.36, gap: 20, ...b, spacing: plain ? (b.spacing ?? 0) : 0 });
  };
  if (isAsIs(i) && part !== "inside") {
    if (qrCaption) out.push({ kind: "qr", size: 185, caption: qrCaption, gap: 0 });
    return out;
  }
  const upper = (s: string, yes: boolean) => (yes && canSpace(s) ? s.toLocaleUpperCase() : s);
  if (part !== "inside") {
    if (i.photo && i.photo.frame !== "full" && i.photo.frame !== "top") out.push({ kind: "photo", w: 430 * i.photo.size, h: 430 * i.photo.size * photoRatio, gap: 0 });
    const kicker = word(i, "kicker");
    text("kicker", upper(kicker, look.kickerUpper), { size: look.kickerUpper && canSpace(kicker) ? 28 : 38, role: "strong", tone: "accent", spacing: look.kickerSpacing, gap: 34, narrow: look.ends });
    const head = word(i, "headline");
    text("headline", upper(head, look.headUpper), { size: canSpace(head) ? look.headSize : look.headSize * 0.8, role: "head", lead: canSpace(head) ? look.headLine : 1.35, spacing: look.headSpacing, gap: 16, whole: true });
  }
  if (part === "front") return out;
  if (i.kind === "wish") {
    text("to", word(i, "to"), { size: 38, role: "strong", gap: 34 });
    text("message", word(i, "message"), { size: part === "inside" ? 46 : 37, lead: 1.45, gap: 28, narrow: 0.94 });
    text("from", word(i, "from"), { size: 38, role: "strong", tone: "accent", gap: 38 });
    return out;
  }
  text("message", word(i, "message"), { size: 34, lead: 1.42, gap: 24, narrow: 0.92 });
  if (i.date || i.start || i.venue.trim() || i.address.trim()) out.push({ kind: "rule", gap: 30 });
  text("date", dateLine(i), { size: 40, role: "strong", gap: 28, lead: 1.25 });
  text("start", timeLine(i), { size: 34, gap: 6, lead: 1.3 });
  // A pasted map link is for the message and the QR code, not for reading on the card.
  const noLink = (s: string) => s.replace(/https?:\/\/\S+/g, "").trim();
  text("venue", noLink(i.venue), { size: 38, role: "strong", gap: 22, lead: 1.25 });
  text("venue", noLink(i.address), { size: 30, gap: i.venue.trim() ? 5 : 22, tone: "soft", lead: 1.32 });
  text("extra", i.extra, { size: 29, gap: 20, tone: "soft" });
  const who = [i.rsvpName.trim(), i.rsvpPhone.trim()].filter(Boolean).join(" · ");
  if (who || i.rsvpBy) {
    const hi = isHindi(i);
    const by = i.rsvpBy ? dayText(i.rsvpBy, hi, { day: "numeric", month: "long" }) : "";
    const ask = hi ? `कृपया ${by ? `${by} तक ` : ""}उत्तर दें` : `RSVP${by ? ` by ${by}` : ""}`;
    text("rsvpName", `${ask}${who ? `: ${who}` : ""}`, { size: 29, role: "strong", tone: "accent", gap: 24, narrow: look.ends });
  }
  text("from", word(i, "from"), { size: 34, role: "strong", gap: 24, narrow: look.ends });
  if (qrCaption) out.push({ kind: "qr", size: 185, caption: qrCaption, gap: 26 });
  return out;
}

const MIN_SCALE = 0.42;

/** Largest size at which everything fits the box; sizes are shared so the card keeps its proportions. */
export function fitCard(i: Invite, box: Box, look: Look, measure: Measure, o: { part?: Part; photoRatio?: number; qrCaption?: string } = {}): Fitted {
  const blocks = blocksOf(i, look, o.part ?? "all", o.photoRatio ?? 1, o.qrCaption ?? "");
  const left = look.across === "left";
  /** Where something this wide starts. */
  const from = (w: number) => (left ? box.x : box.x + (box.w - w) / 2);
  const attempt = (s: number) => {
    let y = 0;
    let tooWide = false;
    const lines: Line[] = [];
    const rules: Box[] = [];
    const areas: Fitted["areas"] = [];
    let photo: Box | null = null;
    let qr: Fitted["qr"] = null;
    blocks.forEach((b, n) => {
      if (n) y += b.gap * s;
      if (b.kind === "photo") {
        const k = Math.min(s, box.w / b.w);
        photo = { x: from(b.w * k), y, w: b.w * k, h: b.h * k };
        areas.push({ field: "photo", box: photo });
        y += b.h * k;
      } else if (b.kind === "rule") {
        rules.push({ x: from(180 * s), y, w: 180 * s, h: 12 * s });
        y += 12 * s;
      } else if (b.kind === "qr") {
        const z = Math.max(b.size * s, 120); // smaller than this and phones struggle to read it
        qr = { x: from(z), y, w: z, h: z, caption: b.caption };
        areas.push({ field: "qr", box: { x: qr.x, y, w: z, h: z } });
        y += z + 34 * Math.max(s, 0.7);
      } else {
        let size = b.size * s;
        const max = box.w * (b.narrow ?? 1);
        if (b.whole) {
          // Never cut a name in two: shrink the main line until its longest word fits.
          const longest = Math.max(...b.text.split(/\s+/).map((x) => measure(x, 100, b.role, (b.spacing * 100) / b.size)));
          if (longest * (size / 100) > max) size = (max / longest) * 100;
          if (size < b.size * 0.35) { size = b.size * 0.35; tooWide = true; }
        }
        const spacing = (b.spacing * size) / b.size;
        const width = (t: string) => measure(t, size, b.role, spacing);
        const rows = b.whole ? headRows(wrapEven(b.text, max, width), b.text, max, width) : wrapEven(b.text, max, width);
        const top = y;
        let widest = 0;
        for (const r of rows) {
          const w = measure(r, size, b.role, spacing);
          widest = Math.max(widest, w);
          if (r) lines.push({ text: r, x: left ? box.x : box.x + box.w / 2, y: y + size * (b.lead * 0.5 + 0.32), size, role: b.role, tone: b.tone, spacing, field: b.field, ...(left && { left }) });
          y += size * b.lead;
        }
        areas.push({ field: b.field, box: { x: from(widest), y: top, w: widest, h: y - top } });
      }
    });
    return { h: y, lines, rules, areas, photo: photo as Box | null, qr: qr as Fitted["qr"], tooWide };
  };

  // Use the room there is: a short card gets larger letters, but keeps some air around them.
  let grow = 1;
  for (let s = 1.05; s <= 1.3; s += 0.05) if (attempt(s).h <= box.h * 0.84) grow = s;
  let scale = grow * i.textScale;
  let r = attempt(scale);
  if (r.h > box.h) {
    let lo = MIN_SCALE;
    let hi = scale;
    for (let k = 0; k < 10; k++) {
      const mid = (lo + hi) / 2;
      if (attempt(mid).h <= box.h) lo = mid; else hi = mid;
    }
    scale = lo;
    r = attempt(scale);
  }
  const fits = r.h <= box.h + 0.5 && !r.tooWide;
  const spare = Math.max(0, box.h - r.h);
  const dy = box.y + (look.align === "top" ? 0 : look.align === "bottom" ? spare : spare / 2);
  const down = <T extends { y: number }>(b: T): T => ({ ...b, y: b.y + dy });
  return {
    lines: r.lines.map(down),
    rules: r.rules.map(down),
    photo: r.photo && down(r.photo),
    qr: r.qr && down(r.qr),
    areas: r.areas.map((a) => ({ field: a.field, box: down(a.box) })),
    fits,
    smallest: r.lines.length ? Math.min(...r.lines.map((l) => l.size)) : 99,
    scale,
  };
}
