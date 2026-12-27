// How designs are found: their style, and words people search for.
import { DESIGNS, designById, type Design } from "./designs";
import type { CardKind } from "./model";
import { GROUPS, OCCASIONS, occasionsFor, type GroupId, type Occasion } from "./occasions";
import { colourNames, onPaper, type ColourName } from "./palette";

export type StyleId = "playful" | "elegant" | "floral" | "modern" | "traditional" | "nature" | "retro" | "night" | "food" | "sport";
export const STYLES: { id: StyleId; label: string }[] = [
  { id: "playful", label: "Playful" }, { id: "elegant", label: "Elegant" }, { id: "floral", label: "Floral" }, { id: "modern", label: "Modern" },
  { id: "traditional", label: "Traditional" }, { id: "nature", label: "Nature" }, { id: "retro", label: "Retro & rustic" }, { id: "night", label: "Night & sparkle" },
  { id: "food", label: "Food & drink" }, { id: "sport", label: "Sport" },
];

/** design: styles | search words */
const ABOUT: Record<string, string> = {
  balloons: "playful | party fun", confetti: "playful modern | party celebrate", cake: "playful food | candles sweet", space: "playful night | rocket planet astronaut stars",
  rainbow: "playful | clouds colourful", teddy: "playful | bear baby toy", gatsby: "elegant night retro | gold art deco glitter 1920s", roses: "floral elegant | flowers romantic",
  eucalyptus: "floral elegant nature | leaves green greenery", bloom: "floral nature | flowers wild meadow", shaadi: "traditional elegant | indian palace mandala", marigold: "traditional floral | genda garland indian",
  lotus: "traditional floral nature | pond water indian", diyas: "traditional night | lamps lights deepavali", rangoli: "traditional | pattern indian colourful", holi: "playful traditional | colours powder paint",
  rakhi: "traditional | thread brother sister", crescent: "traditional night elegant | moon mosque islamic lantern", wreath: "nature traditional | christmas pine holly", xmasnight: "night traditional | christmas tree village star",
  winter: "nature night | snow snowflake cold", fireworks: "night modern | sparkle celebrate", cheers: "elegant food | champagne glasses toast", hearts: "playful | love romantic",
  autumn: "nature | leaves fall maple", halloween: "playful night | pumpkin bats spooky", eggs: "playful | easter spring", home: "playful modern | house keys",
  moon: "playful night | baby sleep stars clouds", grad: "modern | cap degree college", picnic: "retro food | gingham check basket", kites: "playful traditional | sky patang",
  tricolour: "modern traditional | flag india country", lanterns: "traditional night | chinese red", menorah: "traditional night | candles jewish", sunshine: "playful nature | sun bright",
  classic: "elegant modern | simple plain minimal formal", snapshot: "modern | photo picture polaroid",
  dino: "playful | dinosaur jurassic volcano", unicorn: "playful | magic rainbow horse", jungle: "playful nature | safari animals lion elephant zoo giraffe tiger", sea: "playful nature | ocean fish octopus under water",
  mermaid: "playful | ocean shell scales", princess: "playful elegant | castle crown fairy", hero: "playful retro | superhero comic", football: "playful sport | soccer pitch ball", cricket: "playful sport | bat ball stadium stumps",
  basketball: "playful sport modern | court ball", racing: "playful sport | race car track flag wheels", farm: "playful nature | animals barn tractor cow pig", pirates: "playful | ship treasure map island",
  butterflies: "playful floral nature | garden spring", candy: "playful food | ice cream sweets lollipop", art: "playful | paint craft pencil splash colour", gaming: "playful modern retro | video games console pixel arcade",
  digger: "playful | construction truck builder", pets: "playful | dog cat puppy kitten rabbit animals", circus: "playful retro | carnival tent clown", pilot: "playful | plane aeroplane travel balloon sky",
  camping: "playful night nature | tent campfire forest", movie: "playful retro | cinema film popcorn", number: "modern playful | age balloon digits first milestone", school: "playful | books chalkboard class pencil",
  disco: "night retro modern | mirror ball dance club", seventies: "retro playful | hippie groovy flowers sun 70s", neon: "night modern retro | sign lights bar club", cocktail: "food elegant modern | drinks bar martini glitter",
  teaparty: "food elegant floral | teapot cup high tea", pizza: "food playful | slice italian check", music: "retro modern | vinyl record notes concert", karaoke: "playful modern | microphone singing stage",
  games: "retro elegant | cards dice poker casino", pool: "playful | swim float summer splash", tropical: "floral nature | hawaii luau hibiscus palm leaves", gardenlights: "night nature elegant | string lights outdoor table",
  fiesta: "playful | mexican cactus maracas papel picado", brunch: "food modern | breakfast eggs coffee orange", grill: "food | bbq barbecue kebab fire",
  lineart: "floral modern elegant | one line flowers minimal", blocks: "modern retro | geometric bauhaus shapes abstract", bold: "modern | big type simple poster", watercolour: "elegant modern | paint wash soft splatter",
  boho: "elegant retro nature | pampas arch sun desert", rustic: "retro floral nature | wood barn string lights", kraft: "retro | brown paper twine heart parcel", vintage: "retro elegant | victorian ornate frame antique",
  marble: "elegant modern | stone gold luxury", terrazzo: "modern playful | chips pattern abstract", monogram: "elegant floral | initials letters wreath", geometric: "elegant floral modern | gold frame polygon roses",
  starry: "night elegant nature | constellation moon mountains sky", beach: "nature elegant | sea shells sand coast", stripes: "elegant retro | bow ribbon border", gingham: "playful floral retro | check daisy lace",
  elephants: "traditional elegant | indian royal rajasthan", peacock: "traditional elegant | indian bird feather mor", om: "traditional floral | hindu ganesh modak hibiscus prayer", kalash: "traditional nature | coconut banana leaf hindu prayer",
  kolam: "traditional modern | muggulu rangoli south indian pattern dots", pookalam: "traditional floral | kerala flower carpet onam lamp", backwaters: "nature traditional | kerala boat palm river sunset", trishul: "traditional | shiva durga trident conch hindu",
  krishna: "traditional | flute peacock feather butter pot", moonrise: "traditional night elegant | full moon karva chauth lamps", bonfire: "night traditional nature | fire campfire sugarcane lohri", pongal: "traditional nature food | pot sun sugarcane harvest rice",
  dhol: "traditional | drum bhangra wheat harvest punjabi phulkari", golden: "traditional night | temple sikh gurudwara lamps water", bodhi: "traditional nature | buddha leaves lotus calm peace", dove: "elegant floral | cross olive church christian peace",
  clover: "nature playful | shamrock irish luck gold green", garba: "traditional playful | dandiya sticks mirror work gujarati", candlelight: "elegant floral | candles memory calm flowers", tulips: "floral nature | spring garden",
  jumper: "playful retro | christmas sweater knit reindeer", snowman: "playful nature | snow christmas", ghosts: "playful night | halloween pumpkin cute", postcard: "retro | travel stamp plane airmail letter", trophy: "modern | winner award cup gold prize",
};

export const stylesOf = (id: string): StyleId[] => (ABOUT[id] ?? "").split("|")[0].trim().split(/\s+/) as StyleId[];
const wordsOf = (id: string) => ABOUT[id]?.split("|")[1] ?? "";

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "");
const LIKE: Record<string, string> = { bday: "birthday", soccer: "football", xmas: "christmas", deepavali: "diwali", griha: "housewarming", pravesh: "housewarming", bachelorette: "hen", safari: "jungle", colour: "color", color: "colour", shaadi: "wedding", vivah: "wedding", janmdin: "birthday" };
/** Every typed word must start some word of the text. */
export function matches(text: string, query: string): boolean {
  const has = plain(text).split(/[^\p{L}\p{M}\p{N}]+/u);
  return plain(query).split(/\s+/).filter(Boolean).every((q) => [q, LIKE[q]].some((x) => x && has.some((h) => h.startsWith(x) || (x.length > 4 && x.endsWith("s") && h.startsWith(x.slice(0, -1))))));
}

const label = (id: GroupId) => GROUPS.find((g) => g.id === id)!.label;
export const searchOccasions = (kind: CardKind, query: string): Occasion[] => occasionsFor(kind).filter((o) => matches(`${o.label} ${label(o.group)} ${(o[kind] ?? []).map((x) => x.headline).join(" ")}`, query));

/** Where a design looks most at home, for a card started from the design itself. */
const SAD = new Set(["memorial", "sympathy"]);
const HOME = new Map<string, Record<CardKind, string>>();
for (const d of DESIGNS) {
  const best = (kind: CardKind) => {
    const at = (o: Occasion) => { const n = o.designs.indexOf(d.id); return n < 0 ? 99 : SAD.has(o.id) ? n + 5 : n; };
    const o = occasionsFor(kind).reduce((a, b) => (at(b) < at(a) ? b : a));
    return at(o) === 99 ? "other" : o.id;
  };
  HOME.set(d.id, { invite: best("invite"), wish: best("wish") });
}
export const homeOf = (design: string, kind: CardKind) => HOME.get(design)?.[kind] ?? "other";

export type Pick = { design: Design; /** The colour scheme that matched the colour asked for. */ palette: number };
/** Designs that fit the search, style and colour; the ones best for the occasion come first. */
export function findDesigns(o: { query?: string; style?: StyleId | ""; colour?: ColourName | ""; first?: string[] }): Pick[] {
  const lead = (o.first ?? []).map(designById);
  const all = [...lead, ...DESIGNS.filter((d) => !lead.includes(d))];
  const out = all.flatMap((design) => {
    if (o.style && !stylesOf(design.id).includes(o.style)) return [];
    if (o.query?.trim() && !matches(`${design.name} ${stylesOf(design.id).join(" ")} ${wordsOf(design.id)} ${OCCASIONS.filter((x) => x.designs.indexOf(design.id) >= 0 && x.designs.indexOf(design.id) < 3).map((x) => x.label).join(" ")}`, o.query)) return [];
    const c = o.colour as ColourName;
    const paper = c ? design.palettes.findIndex((p) => onPaper(p, c)) : -1;
    const palette = paper >= 0 ? paper : c ? design.palettes.findIndex((p) => colourNames(p).has(c)) : 0;
    return palette < 0 ? [] : [{ design, palette }];
  });
  // Asked for red: red cards before white cards with red drawings.
  const full = (p: Pick) => o.colour && onPaper(p.design.palettes[p.palette], o.colour) ? 0 : 1;
  return o.colour ? out.sort((a, b) => full(a) - full(b)) : out;
}
