/* standing: the weight rests on one leg and the head leans a little the other way. `idle` is that stance (all still pictures show it); `breathe` adds what a person who
   waits does all the time (recorded, clips/idle.ts): breathes, shifts the weight from hip to hip, moves the head. The feet stay (legs.ts) */
import type {Rig} from "./rig";
import {add} from "./clip";
import {idle as IDLE} from "./clips/idle";

export function idle(r: Rig) {
  const {b, g, m, near, rx, arm, bend} = r;
  rx("hips", 0, 0, .022 - m * .010); b.hips.position.x += .008 - m * .004; rx("spine", 0, 0, -.030); rx("chest", 0, 0, -.012); rx("neck", 0, 0, .014); rx("head", .015, 0, .055 - m * .03);
  arm("L", .03 + g * .05, -.35 + m * .03); arm("R", -.02 + g * .02, -.33 + m * .03); bend("foreL", .10 + g * .12, .10); bend("foreR", .02 + g * .08, .10); rx("handL", 0, 0, -.05); rx("handR", 0, 0, .05);
  rx("legL", -.045 - g * .05, .12 + g * .06, .012 - near + m * .010); rx("legR", .015, -.05, -.032 + near + m * .010); rx("shinL", .07 + g * .10 - m * .03); rx("shinR", .0); rx("footL", -.03 - g * .05 + m * .03, .05, -.034 + near); rx("footR", -.015, -.05, .010 - near);
}
export const breathe = (r: Rig, t: number) => add(r, IDLE, t);
