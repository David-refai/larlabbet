/* turns to the pupil and holds out the right hand, palm up: "this is for you". It looks at the viewer at the same time */
import type {Rig} from "./rig";
import {glance} from "./glance";

export function offer(r: Rig, t: number) {
  const {b, rx, arm, bend} = r, y = Math.max(-.5, Math.min(.5, r.you)), u = Math.max(0, t - .3), tap = Math.sin(u * 7) * Math.exp(-u * 2.4);
  glance(r, t);
  b.chest.rotation.y += -.06 + y * .12;
  arm("R", -1.35 - .06 * tap, -.5 + y * .25); bend("foreR", .15 + .10 * tap); rx("handR", .05 * tap, 1.4, 0);
}
