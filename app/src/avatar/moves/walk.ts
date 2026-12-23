/* walking on the islands: one full stride is 1 s */
import type {Rig} from "./rig";

export function walk(r: Rig, t: number) {
  const {b, g, m, near, rx, arm, bend} = r, S = Math.sin, C = Math.cos, w = t * Math.PI * 2;
  const s = S(w), sw = .09 + m * .03; b.hips.position.y += Math.abs(C(w)) * .018 - .014; rx("hips", .03, s * .09, C(w) * .02); rx("spine", .02, -s * .09); rx("chest", .01, -s * sw); rx("head", -.05, s * (sw - .01));
  const leg = (side: string, ph: number) => { const a = S(w + ph) * r.stride, kn = Math.max(0, C(w + ph)) * r.stride, z = (side === "L" ? -1 : 1) * (.02 + near * .7); rx("leg" + side, -a * .46 - .05, 0, z); rx("shin" + side, .10 + kn * .85); rx("foot" + side, a > 0 ? -.12 * a : .34 * -a, 0, -z); };
  leg("L", 0); leg("R", Math.PI); arm("L", s * (.42 - g * .06), -.36 + m * .03); arm("R", -s * (.42 - g * .06), -.36 + m * .03); bend("foreL", .26 + .30 * Math.max(0, -s)); bend("foreR", .26 + .30 * Math.max(0, s));
}
