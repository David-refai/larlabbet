/* What a pupil can choose for the figure. Kept apart from the 3D code, so pages can read a look without loading three.js. */
export type Look3 = {
  skin: number; face: number; nose: number; eyes: number; brow: number; freck?: boolean; lash?: boolean;
  hair: string; hairC: number; scarfC: string; glass: string; glassC: string;
  top: string; topC: string; bottom: string; botC: string; shoes: string; shoesC: string; h: number;
};
export const SKIN = [
  {c: "#f6dccd", lip: "#dc8f8b", blush: "#ef9a90", glow: "#ffb59c"}, {c: "#edc8b0", lip: "#cd8279", blush: "#e59383", glow: "#ffae90"},
  {c: "#dcae8f", lip: "#bb7266", blush: "#d28672", glow: "#f59c78"}, {c: "#c69370", lip: "#a5614f", blush: "#bb7059", glow: "#e88c66"},
  {c: "#ab7753", lip: "#8d5242", blush: "#9f5d45", glow: "#d67f58"}, {c: "#8c5b3e", lip: "#784438", blush: "#834a36", glow: "#c0704c"},
  {c: "#6c4430", lip: "#653a32", blush: "#683829", glow: "#a86044"}, {c: "#4f3225", lip: "#543029", blush: "#502c22", glow: "#935540"},
];
export const HAIRC = [
  {c: "#1d1816", tip: "#3a302b"}, {c: "#3a2418", tip: "#5d3d29"}, {c: "#5d3a22", tip: "#85583a"}, {c: "#8a5a34", tip: "#b27d4e"},
  {c: "#c18f4e", tip: "#dfb878", brow: "#8d6435"}, {c: "#e6c481", tip: "#f6e0ae", brow: "#a98146"}, {c: "#a83f1c", tip: "#d0672f", brow: "#84371c"}, {c: "#8a8a92", tip: "#c4c4cc"},
  {c: "#2c5fd0", tip: "#5f95f2", brow: "#2a2c44"}, {c: "#c8488f", tip: "#ef86bd", brow: "#4a2438"},
];
export const EYEC = ["#6b3d1e", "#3f2413", "#7d8a3c", "#3f8f63", "#3b7fc4", "#7f98a8"];
export const CLOTH: Record<string, {c: string; b?: string; k?: string}> = {
  white: {c: "#f3f2ef", b: "#d3d3d8"}, black: {c: "#26272d", b: "#494b55"}, grey: {c: "#9a9ea8", b: "#d6d9df"}, navy: {c: "#27365f", b: "#e9ecf5"}, blue: {c: "#2f6fe0", b: "#dce8ff"},
  sky: {c: "#7db8ee", b: "#ffffff"}, teal: {c: "#17897f", b: "#c9f0ea"}, green: {c: "#3f9b57", b: "#dff5df"}, yellow: {c: "#f3b52b", b: "#fff0c4"}, orange: {c: "#ee7433", b: "#ffe2cd"},
  red: {c: "#d43a3f", b: "#ffe0de"}, pink: {c: "#ee8fb4", b: "#fff0f6"}, purple: {c: "#7a56cf", b: "#e6dcff"}, sand: {c: "#cdb592", b: "#f2e8d6"},
  denim: {c: "#3f6292", b: "#c98f4a"}, denimD: {c: "#26375a", b: "#b98546"}, denimL: {c: "#86a9cf", b: "#d9a763"},
};
export const HEIGHT = [{k: .9, head: .96}, {k: 1, head: 1}, {k: 1.09, head: 1.025}];
export const START: Look3 = {skin: 2, face: 0, nose: 0, eyes: 0, brow: 0, hair: "short", hairC: 1, scarfC: "teal", glass: "", glassC: "black", top: "hoodie", topC: "blue", bottom: "jeans", botC: "denim", shoes: "sneak", shoesC: "white", h: 1};

/* ---------- the choices on the design page, in Swedish ---------- */
export type Opt = {id: string; name: string};
export const HAIRS: Opt[] = [["short", "Kort"], ["messy", "Rufsigt"], ["quiff", "Uppåt"], ["crop", "Snaggat"], ["curly", "Lockigt"], ["afro", "Afro"], ["bob", "Page"], ["long", "Långt"], ["wavy", "Vågigt"], ["pony", "Hästsvans"], ["braids", "Flätor"], ["bun", "Knut"], ["hijab", "Hijab"]].map(([id, name]) => ({id, name}));
export const TOPS: Opt[] = [["hoodie", "Huvtröja"], ["tee", "T-shirt"], ["stripe", "Randig tröja"], ["knit", "Stickad tröja"], ["jacket", "Jacka"]].map(([id, name]) => ({id, name}));
export const BOTTOMS: Opt[] = [["jeans", "Jeans"], ["jog", "Mjukisbyxor"], ["shorts", "Shorts"], ["skirt", "Kort kjol"], ["maxi", "Lång kjol"]].map(([id, name]) => ({id, name}));
export const SHOES: Opt[] = [["sneak", "Låga"], ["high", "Höga"]].map(([id, name]) => ({id, name}));
export const GLASSES: Opt[] = [["", "Inga"], ["round", "Runda"], ["square", "Fyrkantiga"]].map(([id, name]) => ({id, name}));
export const FACES = ["Oval", "Rund", "Smal", "Bred"], NOSES = ["Liten", "Lång", "Bred"], BROWS = ["Mjuka", "Böjda", "Tjocka", "Raka"], HEIGHTS = ["Kort", "Mellan", "Lång"];
export const HAIR_NAMES = ["Svart", "Mörkbrunt", "Brunt", "Ljusbrunt", "Mörkblont", "Blont", "Rött", "Grått", "Blått", "Rosa"], EYE_NAMES = ["Bruna", "Mörkbruna", "Hasselbruna", "Gröna", "Blå", "Grå"];
export const COLOURS: [string, string][] = [["white", "Vit"], ["grey", "Grå"], ["black", "Svart"], ["navy", "Marinblå"], ["blue", "Blå"], ["sky", "Ljusblå"], ["teal", "Turkos"], ["green", "Grön"], ["yellow", "Gul"], ["orange", "Orange"], ["red", "Röd"], ["pink", "Rosa"], ["purple", "Lila"], ["sand", "Sand"]];
export const DENIMS: [string, string][] = [["denim", "Blå"], ["denimD", "Mörkblå"], ["denimL", "Ljusblå"], ["black", "Svart"], ["grey", "Grå"], ["white", "Vit"]];

const num = (v: unknown, n: number, d: number) => typeof v === "number" && v >= 0 && v < n && v % 1 === 0 ? v : d;
const one = (v: unknown, o: Opt[], d: string) => o.some(x => x.id === v) ? String(v) : d;
const colour = (v: unknown, d: string) => typeof v === "string" && Object.hasOwn(CLOTH, v) ? v : d;
/* a saved look may be older than this version (or come from another device): unknown values fall back to the start look */
export function clean(l: Partial<Look3>): Look3 {
  const s = START, bottom = one(l.bottom, BOTTOMS, s.bottom);
  return {skin: num(l.skin, SKIN.length, s.skin), face: num(l.face, FACES.length, 0), nose: num(l.nose, NOSES.length, 0), eyes: num(l.eyes, EYEC.length, 0), brow: num(l.brow, BROWS.length, 0), freck: !!l.freck, lash: !!l.lash,
    hair: one(l.hair, HAIRS, s.hair), hairC: num(l.hairC, HAIRC.length, s.hairC), scarfC: colour(l.scarfC, s.scarfC), glass: one(l.glass, GLASSES, ""), glassC: colour(l.glassC, s.glassC),
    top: one(l.top, TOPS, s.top), topC: colour(l.topC, s.topC), bottom, botC: colour(l.botC, bottom === "jeans" ? "denim" : "navy"), shoes: one(l.shoes, SHOES, s.shoes), shoesC: colour(l.shoesC, s.shoesC), h: num(l.h, HEIGHT.length, 1)};
}
