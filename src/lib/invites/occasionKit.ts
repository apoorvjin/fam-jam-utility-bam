import type { CardKind } from "./model";

export type Wording = { kicker: string; headline: string; message: string; to?: string; from?: string; lang?: "hi" };
export type GroupId = "birthdays" | "weddings" | "family" | "parties" | "faith" | "festivals" | "kind" | "work" | "any";
export const GROUPS: { id: GroupId; label: string }[] = [
  { id: "birthdays", label: "Birthdays & children" },
  { id: "weddings", label: "Weddings & love" },
  { id: "family", label: "Baby, home & family" },
  { id: "parties", label: "Parties" },
  { id: "faith", label: "Ceremonies" },
  { id: "festivals", label: "Festivals" },
  { id: "kind", label: "Kind words" },
  { id: "work", label: "School, work & community" },
  { id: "any", label: "Anything else" },
];
export type Occasion = {
  id: string;
  group: GroupId;
  label: string;
  emoji: string;
  /** What the "who" box is called, or "" when the card isn't about one person. */
  who: string;
  whoExample?: string;
  /** Best designs first. */
  designs: string[];
  /** Calendar titles this occasion matches. */
  match?: RegExp;
} & { [K in CardKind]?: Wording[] };

export const w = (kicker: string, headline: string, message: string, lang?: "hi"): Wording => ({ kicker, headline, message, lang });
