// Pieces of the wording some designs draw large: an age, or the first letters of two names.
import { word, type Invite } from "./model";

/** "Riya turns 50!" → "50". Years are left out. */
export function numberIn(i: Invite): string {
  for (const t of [word(i, "headline"), word(i, "kicker")]) { const m = /(?<!\d)\d{1,3}(?!\d)/.exec(t); if (m) return m[0]; }
  return "";
}

const first = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const letter = (s: string) => (first ? ([...first.segment(s)][0]?.segment ?? "") : ([...s][0] ?? "")).toLocaleUpperCase();
/** "Ananya & Rohan" → ["A", "R"]; "The Sharmas" → ["S"]. */
export function initialsOf(i: Invite): string[] {
  return i.who.trim().split(/\s*(?:&|\+|,|\band\b|\sऔर\s|\sएवं\s)\s*/iu).map((n) => letter(n.replace(/^(?:the|mr|mrs|ms|dr|shri|smt)\.?\s+/i, "").trim())).filter(Boolean).slice(0, 2);
}
