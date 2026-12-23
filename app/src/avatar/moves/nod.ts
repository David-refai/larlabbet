/* a short nod towards the pupil: yes, that looks good */
import type {Rig} from "./rig";

export function nod(r: Rig, t: number) {
  const {b} = r, y = Math.max(-.6, Math.min(.6, r.you)), k = Math.sin(Math.min(t / .9, 1) * Math.PI * 2) * Math.exp(-t * 1.2);
  b.neck.rotation.y += y * .2; b.head.rotation.y = y * .5; b.head.rotation.x = .02 + .22 * Math.max(0, k) - .06 * Math.max(0, -k); b.neck.rotation.x += .06 * Math.max(0, k);
}
