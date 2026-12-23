/* looks at the pupil from where the figure is turned: the chest, the neck and the head go towards the viewer, with a small tilt.
   (Looking around and thinking are recorded: clips/look.ts, clips/ponder.ts.) */
import type {Rig} from "./rig";

const MAX = .95;
export function glance(r: Rig, t: number) {
  const {b} = r, y = Math.max(-MAX, Math.min(MAX, r.you)), S = Math.sin;
  b.spine.rotation.y += y * .08; b.chest.rotation.y += y * .16; b.neck.rotation.y += y * .26; b.head.rotation.y = y * .48 + S(t * 1.3) * .015; b.head.rotation.x = -.02; b.head.rotation.z = .07 * Math.sign(y || 1) * -1 + S(t * .9) * .015;
}
