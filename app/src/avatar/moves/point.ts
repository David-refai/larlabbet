/* turns to the pupil and holds out the right hand, palm up: "you!" / "this is yours". It looks at the viewer at the same time.
   The hand is one joint without fingers of its own, so a pointing finger needs finger joints in tools/avatar/rig.py first */
import type {Rig} from "./rig";
import {glance} from "./glance";

export function point(r: Rig, t: number) {
  const {b, rx, arm, bend} = r, y = Math.max(-.5, Math.min(.5, r.you)), u = Math.max(0, t - .3), tap = Math.sin(u * 7) * Math.exp(-u * 2.4);
  glance(r, t);
  b.chest.rotation.y += -.06 + y * .12;
  arm("R", -1.35 - .06 * tap, -.5 + y * .25); bend("foreR", .15 + .10 * tap); rx("handR", .05 * tap, 1.4, 0);
}
