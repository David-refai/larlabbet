/* Cloth is never taken for bare skin. The first girl on the design page stood in a peach dress on peach skin, and in the small round pictures she looked undressed (2026-12-24).
   So a piece whose colour lies too near the skin of the one who wears it is dyed a little darker or cooler, just so much that its edge is always seen (figure.ts), and no such colour is given to anybody by chance (chance.ts) or in a ready figure (tests/t55.js) */
import {CLOTH, SKIN} from "./look";

type Lab = [number, number, number];
/* OKLab: lightness, green to red, blue to yellow */
const part = (c: string, i: number) => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
function lab(c: string): Lab {
  const r = part(c, 1), g = part(c, 3), b = part(c, 5), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function hex([L, a, b]: Lab) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return "#" + [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]
    .map(v => Math.round(255 * Math.min(1, Math.max(0, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055))).toString(16).padStart(2, "0")).join("");
}
/* in hundredths, weighed so that it says what the eye says of 24 shirts on all skin colours: red counts most, as skin is always redder than sand, oat or dune of the same lightness, which nobody takes for skin */
const between = (p: Lab, q: Lab) => 100 * Math.hypot(p[0] - q[0], 3.5 * (p[1] - q[1]), 2 * (p[2] - q[2]));
/* nearer than CLEAR looks like skin, and such a cloth is dyed until it is at GOAL. LIT = how much lighter the studio's light makes cloth */
const CLEAR = 8.5, GOAL = 10.5, LIT = 1.032;
/* the tones of the skin, from the light on a cheek and most of the way to the shade under the chin */
const tones = SKIN.map(s => { const [a, b] = s.seen.map(lab); return [0, .2, .4, .6, .8].map(t => a.map((v, i) => v + (b[i] - v) * t) as Lab); });
/* how far a cloth is from the skin, as the light draws both */
const off = (p: Lab, skin: number) => Math.min(...(tones[skin] || tones[2]).map(q => between(p.map(v => v * LIT) as Lab, q)));
export const distance = (c: string, skin: number) => off(lab(c), skin);
/* would this colour (its name in CLOTH) be dyed on that skin? */
export const near = (name: string, skin: number) => !!CLOTH[name] && distance(CLOTH[name].c, skin) < CLEAR;
/* the colour that is worn: the nearest one, darker or cooler, that is well clear of the skin */
const kept: Record<string, string> = {};
export function apart(c: string, skin: number): string {
  const key = c + skin; if (kept[key]) return kept[key]; const p = lab(c); let best = c, least = Infinity;
  if (off(p, skin) < CLEAR) for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) {
    const dark = i * .02, cool = j * .1, q: Lab = [p[0] - dark, p[1] - cool * .6 * (p[1] - .012), p[2] - cool * (p[2] + .02)], far = between(p, q);
    if (q[0] > .2 && far < least && off(q, skin) >= GOAL) { least = far; best = hex(q); }
  }
  return kept[key] = best;
}
