/* standing: the weight rests on one leg, the head leans a little the other way, and the body breathes */
import type {Rig} from "./rig";

export function idle(r: Rig, t: number) {
  const {b, g, m, near, rx, arm, bend} = r, S = Math.sin, br = S(t * 1.9) * .012;
  rx("hips", 0, 0, .022 - m * .010); b.hips.position.x += .008 - m * .004; rx("spine", br, 0, -.030); rx("chest", br * .8, 0, -.012); rx("neck", 0, 0, .014); rx("head", -br + .015, S(t * .7) * .05, .055 - m * .03 + S(t * .5) * .012);
  arm("L", .03 + g * .05, -.35 + m * .03 + br); arm("R", -.02 + g * .02, -.33 + m * .03 + br); bend("foreL", .10 + g * .12, .10); bend("foreR", .02 + g * .08, .10); rx("handL", 0, 0, -.05); rx("handR", 0, 0, .05);
  rx("legL", -.045 - g * .05, .12 + g * .06, .012 - near + m * .010); rx("legR", .015, -.05, -.032 + near + m * .010); rx("shinL", .07 + g * .10 - m * .03); rx("shinR", .0); rx("footL", -.03 - g * .05 + m * .03, .05, -.034 + near); rx("footR", -.015, -.05, .010 - near);
}
