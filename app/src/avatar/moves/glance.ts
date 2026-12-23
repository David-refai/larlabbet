/* looks at the pupil: the head, and a little the neck and chest, turn towards the viewer, with a small tilt */
import type {Rig} from "./rig";

const MAX = .75;
export function glance(r: Rig, t: number) {
  const {b} = r, y = Math.max(-MAX, Math.min(MAX, r.you)), S = Math.sin;
  b.chest.rotation.y += y * .12; b.neck.rotation.y += y * .28; b.head.rotation.y = y * .62 + S(t * 1.3) * .015; b.head.rotation.x = -.02; b.head.rotation.z = .07 * Math.sign(y || 1) * -1 + S(t * .9) * .015;
}
/* looks to the side and a little down, as if thinking */
export function ponder(r: Rig, t: number) {
  const {b} = r, s = r.you > 0 ? -1 : 1, S = Math.sin;
  b.neck.rotation.y += s * .14; b.head.rotation.y = s * .42 + S(t * .8) * .02; b.head.rotation.x = .10; b.head.rotation.z = -s * .05;
}
