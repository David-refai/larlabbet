/* points at the pupil with the index finger of the right hand: "you!" It looks at the viewer at the same time, and the finger taps the air once */
import type {Rig} from "./rig";
import {glance} from "./glance";
import {pointing} from "./hands";

export function point(r: Rig, t: number) {
  const {b, rx, arm, bend} = r, y = Math.max(-.5, Math.min(.5, r.you)), u = Math.max(0, t - .3), tap = Math.sin(u * 7) * Math.exp(-u * 2.4);
  glance(r, t);
  b.chest.rotation.y += -.06 + y * .12;
  arm("R", -1.30 - .07 * tap, -.30 + y * .25); bend("foreR", .10 + .12 * tap); rx("handR", -.10 - .10 * tap, .30, -.35);
  pointing(r, "R");
}
