/* a thumb up for the pupil: the right forearm comes up in front, the hand in a fist with the thumb pointing up, and the figure looks at the viewer */
import type {Rig} from "./rig";
import {glance} from "./glance";
import {fingers} from "./hands";

export function thumb(r: Rig, t: number) {
  const {rx, arm, bend} = r, u = Math.max(0, t - .3), bob = Math.sin(u * 6) * Math.exp(-u * 2.5);
  glance(r, t);
  arm("R", -.55 - .05 * bob, -.30); bend("foreR", 1.45 + .10 * bob); rx("handR", 0, -1.4, 0);
  fingers(r, "R", {index: 1.3, grip: 1.3, thumb: -.3});
}
