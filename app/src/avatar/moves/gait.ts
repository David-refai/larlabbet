/* walking and running, recorded (clips/walk.ts, clips/run.ts): one round is two steps, and the figure stays on the spot. `start` goes from standing into the run and `stop` back to standing, or `arrive`, which turns to the one who looks in its last step; `stroll` is a short walk from standing to standing. The ones named Twin are their mirror images, for the other foot. The hips carry the legs, the chest turns against them, the arms swing from the shoulders */
import {Quaternion} from "three";
import type {Move, Rig} from "./rig";
import {lasts, play, type Clip} from "./clip";
import {arrive as ARRIVE} from "./clips/arrive";
import {run as RUN} from "./clips/run";
import {start as START} from "./clips/start";
import {stop as STOP} from "./clips/stop";
import {stroll as STROLL} from "./clips/stroll";
import {walk as WALK} from "./clips/walk";

const still = new Quaternion();
/* a skirt makes the steps shorter: the legs go only so far of the way, and the hips rise and sink less */
function gait(r: Rig, c: Clip, t: number, twin = false) {
  const y = r.b.hips.position.y; play(r, c, t, twin); if (r.stride >= 1) return;
  for (const s of ["L", "R"]) for (const n of ["leg", "shin", "foot"]) { const b = r.b[n + s].quaternion; b.slerpQuaternions(still, b.clone(), r.stride); }
  r.b.hips.position.y = y + (r.b.hips.position.y - y) * r.stride;
}
export const walk: Move = (r, t) => gait(r, WALK, t), run: Move = (r, t) => gait(r, RUN, t), start: Move = (r, t) => gait(r, START, t), stop: Move = (r, t) => gait(r, STOP, t), stroll: Move = (r, t) => gait(r, STROLL, t);
export const startTwin: Move = (r, t) => gait(r, START, t, true), strollTwin: Move = (r, t) => gait(r, STROLL, t, true);
export const arrive: Move = (r, t) => gait(r, ARRIVE, t), arriveTwin: Move = (r, t) => gait(r, ARRIVE, t, true);
/* seconds for one round */
export const ROUND = {walk: lasts(WALK), run: lasts(RUN)};
