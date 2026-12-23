/* waving with the right hand (when the design page opens): the elbow low and near the body, the forearm up, the palm towards the pupil
   with the fingers a little together, and the forearm swings from the elbow */
import type {Rig} from "./rig";
import {fingers} from "./hands";

export function wave(r: Rig, t: number) {
  const {b, g, m, rx, arm} = r, S = Math.sin, sw = S(t * 8.5);
  arm("R", -.50, .35 - g * .12 + m * .08); rx("shoulderR", 0, 0, -.08 + g * .03); b.foreR.rotation.set(0, 0, -2.30 - g * .12 + m * .08 + sw * (.20 - g * .05 + m * .05)); rx("handR", 0, -.70, -.10 + S(t * 8.5 - .6) * .12); rx("head", 0, -.04, -.05);
  fingers(r, "R", {index: .06, grip: .10, thumb: .05});
}
