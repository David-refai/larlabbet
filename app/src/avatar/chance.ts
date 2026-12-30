/* "Slumpa" on the design page (Studio.tsx) */
import {near} from "./apart";
import {BODIES, BONES, BOTTOMS, BROW_ORDER, CHINS, COLOURS, DRESSES, DRESS_START, EYEC, EYES, FACE_ORDER, FRECKS, GLASSES, GLASS_START, HAIRS, HEIGHTS, JAWS, JEANS, LIPS, MOLES, MOLE_COLOURS, MOLE_SIZES, MOUTHS, NOSES, PHONE_COLOURS, RINGS, SHOES, SHOE_START, SKIN, TOPS, clean, suits, type Look3, type Opt} from "./look";

/* a chance look, but one that goes together: natural hair most of the time, and one colour at a time against calm trousers */
const oneOf = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)], chance = (p: number) => Math.random() < p, upTo = (k: number) => Math.floor(Math.random() * k);
/* now and then glasses, headphones or earrings, in the colour they have from the start */
function specs(kind: string): Partial<Look3> { const glass = chance(.3) ? oneOf(GLASSES.filter(g => suits("glass", g.id, kind))).id : ""; return {glass, glassC: GLASS_START[glass], phones: chance(.12) ? "over" : "", phonesC: oneOf(PHONE_COLOURS)[0], rings: chance(.2) ? oneOf(RINGS).id : "", ringsC: oneOf(["gold", "silver"])}; }
/* the first shoes in white, black or the colour of the top, the others mostly in their own */
function shod(kind: string, topC: string): Partial<Look3> { const shoes = oneOf(SHOES.filter(o => suits("shoes", o.id, kind))).id; return {shoes, shoesC: SHOE_START[shoes] && chance(.7) ? SHOE_START[shoes] : oneOf(["white", "white", "black", topC])}; }
/* by chance a girl gets lashes and only what suits a girl, and a boy only what suits a boy (HIS and HERS in look.ts). By hand everybody can choose everything */
export function random(kind: string): Look3 {
  /* no cloth near the colour of the skin (apart.ts) */
  const skin = upTo(SKIN.length), clear = (c: string) => !near(c, skin);
  const fits = (f: "hair" | "top" | "bottom", l: Opt[]) => oneOf(l.filter(o => suits(f, o.id, kind))).id, boy = kind === "boy", bottom = fits("bottom", BOTTOMS), topC = oneOf(COLOURS.filter(([c]) => clear(c)))[0], lash = kind === "girl" || !boy && chance(.5), hair = fits("hair", HAIRS.filter(h => h.id !== "hijab"));
  /* a girl often gets a dress */
  const dress = kind === "girl" && chance(.4) ? oneOf(DRESSES.filter(o => o.id && clear(DRESS_START[o.id]))).id : "";
  return clean({kind, dress, dressC: DRESS_START[dress], skin, face: oneOf(FACE_ORDER), chin: chance(.3) ? upTo(CHINS.length) : 0, bone: chance(.3) ? upTo(BONES.length) : 0, jaw: chance(.3) ? upTo(JAWS.length) : 0, dimple: chance(.2), nose: upTo(NOSES.length), eye: upTo(EYES.length), eyes: skin > 4 ? oneOf([0, 1, 1, 2]) : upTo(EYEC.length), mouth: upTo(MOUTHS.length), lips: upTo(LIPS.length), brow: oneOf(BROW_ORDER.filter(i => suits("brow", i, kind))), body: upTo(BODIES), h: upTo(HEIGHTS.length),
    freck: skin < 4 && chance(.3), freckK: upTo(FRECKS.length), mole: chance(.2) ? 1 << upTo(MOLES.length) : 0, moleS: chance(.5), moleZ: upTo(MOLE_SIZES.length), moleC: upTo(MOLE_COLOURS.length), lash, gloss: lash && chance(.6), hair, hairC: chance(.1) ? 8 + upTo(2) : oneOf(skin > 3 ? [0, 0, 1, 1, 2] : [0, 1, 1, 2, 2, 3, 4, 5, 6]), scarfC: oneOf(["teal", "sand", "pink", "navy", "purple", "white", "yellow"]), ...specs(kind), ...(boy ? {rings: ""} : {}),
    top: fits("top", TOPS), topC, bottom, botC: JEANS.includes(bottom) ? oneOf(["denim", "denimD", "denimL", "black"]) : oneOf(["navy", "black", "grey", "sand", "denimD"].filter(c => c !== topC && clear(c))), ...shod(kind, topC)});
}
