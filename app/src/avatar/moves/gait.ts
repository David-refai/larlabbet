/* walking and running, recorded (clips/walk.ts, clips/run.ts): one round is two steps, and the figure stays on the spot. The hips carry the legs, the chest turns against them, the arms swing from the shoulders */
import {Quaternion} from "three";
import type {Move, Rig} from "./rig";
import {lasts, play, type Clip} from "./clip";
import {run as RUN} from "./clips/run";
import {walk as WALK} from "./clips/walk";

const still = new Quaternion();
/* a skirt makes the steps shorter: the legs go only so far of the way, and the hips rise and sink less */
function gait(r: Rig, c: Clip, t: number) {
  const y = r.b.hips.position.y; play(r, c, t); if (r.stride >= 1) return;
  for (const s of ["L", "R"]) for (const n of ["leg", "shin", "foot"]) { const b = r.b[n + s].quaternion; b.slerpQuaternions(still, b.clone(), r.stride); }
  r.b.hips.position.y = y + (r.b.hips.position.y - y) * r.stride;
}
export const walk: Move = (r, t) => gait(r, WALK, t), run: Move = (r, t) => gait(r, RUN, t);
/* seconds for one round */
export const ROUND = {walk: lasts(WALK), run: lasts(RUN)};
