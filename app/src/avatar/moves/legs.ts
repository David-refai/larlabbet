/* The feet stay where they stand, however the hips move: when the body leans, turns or shifts its weight, the knees give after and the feet do not slide.
   `stands` notes where the ankles are, `reach` turns the legs so that they are there again (or r.foot away from there, when a move lifts them) */
import {Quaternion, Vector3} from "three";
import type {Rig, Side} from "./rig";

const H = new Vector3(), D = new Vector3(), V = new Vector3(), T = new Vector3(), a = new Quaternion(), hips = new Quaternion(), leg = new Quaternion(), X = new Vector3(1, 0, 0);
export type Stance = Record<Side, {at: Vector3; turn: Quaternion}>;
export const stance = (): Stance => ({L: {at: new Vector3(), turn: new Quaternion()}, R: {at: new Vector3(), turn: new Quaternion()}});
const SIDES = ["L", "R"] as const;
const from = (r: Rig, n: string, p: string, out: Vector3) => out.copy(r.rest[n]).sub(r.rest[p]);

export function stands(r: Rig, s: Stance) {
  const {b} = r;
  for (const q of SIDES) {
    leg.copy(b.hips.quaternion); from(r, "leg" + q, "hips", H).applyQuaternion(leg).add(b.hips.position); leg.multiply(b["leg" + q].quaternion); H.add(from(r, "shin" + q, "leg" + q, V).applyQuaternion(leg));
    leg.multiply(b["shin" + q].quaternion); H.add(from(r, "foot" + q, "shin" + q, V).applyQuaternion(leg)); s[q].at.copy(H); s[q].turn.copy(leg).multiply(b["foot" + q].quaternion);
  }
}
/* k = how much of a move is on (0..1): the more, the more the knees keep a little bend, so that they never snap straight. Gives back how far the hips had to come down (less than 0: so much room there was) */
export function reach(r: Rig, s: Stance, k = 1) {
  const {b} = r; hips.copy(b.hips.quaternion);
  /* a leg can't be longer than it is: then the hips come down a little */
  let low = -9;
  for (const q of SIDES) {
    const most = (from(r, "shin" + q, "leg" + q, V).length() + from(r, "foot" + q, "shin" + q, D).length()) * (1 - .002 * k); from(r, "leg" + q, "hips", H).applyQuaternion(hips).add(b.hips.position); T.copy(s[q].at).add(r.foot[q].way);
    const far = Math.min(most * .98, Math.hypot(H.x - T.x, H.z - T.z)); low = Math.max(low, H.y - T.y - Math.sqrt(most * most - far * far));
  }
  b.hips.position.y -= Math.max(0, low);
  for (const q of SIDES) {
    const L = b["leg" + q], S = b["shin" + q], v1 = from(r, "shin" + q, "leg" + q, V).clone(), v2 = from(r, "foot" + q, "shin" + q, D).clone(); from(r, "leg" + q, "hips", H).applyQuaternion(hips).add(b.hips.position); T.copy(s[q].at).add(r.foot[q].way).sub(H);
    /* how much the knee bends for the ankle to be that far from the hip */
    const A = v1.y * v2.y + v1.z * v2.z, B = v1.z * v2.y - v1.y * v2.z, d = T.length(), bent = Math.atan2(B, A) + Math.acos(Math.max(-1, Math.min(1, ((d * d - v1.lengthSq() - v2.lengthSq()) / 2 - v1.x * v2.x) / Math.hypot(A, B))));
    S.quaternion.setFromAxisAngle(X, Math.max(0, bent)); v2.applyQuaternion(S.quaternion).add(v1);
    /* and the whole leg turns the shortest way from where it points to the ankle; the knee keeps pointing the way it did */
    leg.copy(hips).multiply(L.quaternion); v2.applyQuaternion(leg).normalize(); a.setFromUnitVectors(v2, T.normalize()); leg.premultiply(a); L.quaternion.copy(hips).invert().multiply(leg);
    leg.multiply(S.quaternion); b["foot" + q].quaternion.copy(leg).invert().multiply(a.copy(r.foot[q].turn).multiply(s[q].turn));
  }
  return low;
}
