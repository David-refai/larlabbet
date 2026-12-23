/* waving with the right hand (when the design page opens) */
import type {Rig} from "./rig";

export function wave(r: Rig, t: number) {
  const {b, g, m, rx, arm} = r, S = Math.sin;
  arm("R", -.12, .92 - g * .30 + m * .12); rx("shoulderR", 0, 0, -.10 + g * .04); b.foreR.rotation.set(-.12, 0, -1.62 - g * .26 + m * .12 + S(t * 9) * (.22 - g * .06 + m * .06)); rx("handR", 0, .9, S(t * 9 - .5) * .14); rx("head", 0, -.04, -.05);
}
