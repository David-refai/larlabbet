/* Big glasses under the peak of a cap. The peak hangs low at the sides, just where the upper corners of a frame are, so with glasses that reach it the
   hat is worn a little higher: it is tipped back round the middle of the head, and what still reaches the peak goes in under it.
   peak = height and place of its seam in the middle, how much it is bent, how much it goes down forwards (Bent in tools/avatar/hats.py) */
import * as THREE from "three";
type Pts = ArrayLike<number>;
const MID = new THREE.Vector3(0, 1.538, -.012), MOST = .115, CLEAR = .0045;
/* how far a point is above the underside of the peak */
const over = ([h, at, bend, down]: number[], x: number, y: number, z: number) => y - (h + down * (at - z) - bend * x * x) + CLEAR;
/* how far the hat is tipped back for these glasses, in radians */
export function tipFor(peak: number[], glass: Pts) {
  let t = 0; for (let i = 0; i < glass.length; i += 3) if (glass[i + 2] > .09) t = Math.max(t, over(peak, glass[i], glass[i + 1], glass[i + 2]) / (glass[i + 2] - MID.z)); return Math.min(MOST, t);
}
/* bone = where the head's bone is, which the hat hangs on */
export function tip(m: THREE.Object3D, bone: THREE.Vector3, t: number) { m.rotation.x = -t; m.position.copy(MID).sub(MID.clone().applyEuler(m.rotation)).sub(bone); }
/* a = the glasses */
export function underPeak(a: Float32Array, peak: number[], t: number) {
  const c = Math.cos(t), s = Math.sin(t);
  for (let i = 0; i < a.length; i += 3) { const y = a[i + 1] - MID.y, z = a[i + 2] - MID.z, o = z < .03 ? 0 : over(peak, a[i], MID.y + y * c - z * s, MID.z + z * c + y * s); if (o > 0) a[i + 1] -= o; }
}
