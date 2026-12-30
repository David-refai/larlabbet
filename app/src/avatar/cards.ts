/* Ready-made pictures for the cards of the clothes, the bags, the shoes and the start figures. To draw such a card on the page its whole piece must be fetched (0.2 to 0.6 MB) and a slow phone needs a second for each, and a list has twenty or more.
   tools/avatar/cards.mjs draws them beforehand: one sheet for each list and skin colour, about 100 KB. The piece itself is fetched when it is put on.
   That script also writes cards.json: which pieces a sheet has, in what order, and the colour each is drawn in. A piece that isn't there yet is drawn on the page, as are hair, hats and faces, which must show the pupil's own face. */
import type {View} from "./figure";
import made from "./cards.json";

/* w and h: one picture, in points. Between the pictures there is a gap, so that nothing of the next one shows at the edge of a card */
export type Sheet = {w: number; h: number; cols: number; skins: number; mark: string; from: string; cards: Record<string, string>};
export const GAP = 8;
/* the sheet lies in the card so large that one picture fills the card, and is moved until that picture shows */
export type Ready = {src: string; style: {width: string; height: string; left: string; top: string}};
export function readyMade(sheet: string, id: string, skin = 0): Ready | null {
  const s = (made as Record<string, Sheet | undefined>)[sheet], ids = s ? Object.keys(s.cards) : [], i = ids.indexOf(id || "none"); if (!s || i < 0) return null;
  const x = 1 + GAP / s.w, y = 1 + GAP / s.h, at = (n: number) => `${+(n * 100).toFixed(3)}%`;
  return {src: `body/avatar/cards/${sheet}${s.skins > 1 ? "-" + skin : ""}.webp?${s.mark}`, style: {width: at(s.cols * x), height: at(Math.ceil(ids.length / s.cols) * y), left: at(-(i % s.cols) * x), top: at(-Math.floor(i / s.cols) * y)}};
}
/* what a card shows of the figure: a long coat down to its hem, a dress or a sport set from the neck to the shoes, a bag from the side where it hangs (VIEW in figure.ts) */
const LONG = ["coat", "parka", "pufflong", "trench", "wrap", "princess"], ON_BACK = ["backpack", "gym", "owl", "citypack"], IN_HAND = ["tote", "handbag"];
export const framed = (f: "top" | "bottom" | "dress" | "bag" | "shoes", id: string): View =>
  f === "top" ? LONG.includes(id) ? "coat" : "top" : f === "bag" ? ON_BACK.includes(id) ? "back" : IN_HAND.includes(id) ? "hand" : "right" : f;
