/* The profile selfies (../selfie.ts) are stills: standing, perhaps a moment of a recorded clip, and the hands held at a place on the face or round the head.
   A two-joint reach finds the arm for a wrist at a place given in the head's own directions, so it fits every face, build and head turn; twist() then spreads the turn along the arm.
   Laid over standing like a gesture (`selfie` in GESTURES), and never picked by Life. `hold()` says which selfie the next pose is */
import * as THREE from "three";
import type {Rig} from "./rig";
import {fingers, type Grip} from "./hands";
import {play} from "./clip";
import {CLIPS} from "./gestures";

type Side = "L" | "R";
/* the body of a selfie: a moment of a recorded gesture under everything (`only` = just that arm of it), the head (down +, turn to the figure's left +, tilt to its left shoulder +, radians), the hands */
export type Pose = {clip?: [keyof typeof CLIPS, number]; only?: Side; head?: [number, number, number]; L?: Hand; R?: Hand};
const ARMS = ["shoulder", "arm", "fore", "hand", "index", "indexTip", "grip", "gripTip", "thumb", "middle", "middleTip", "little", "littleTip"], kept = ARMS.map(() => new THREE.Quaternion());
/* a hand held at a place: `at` from the head's joint, in the head's own directions (x = the figure's left, y up, z to the front), in metres;
   `point` = where the fingers go, `palm` = where the palm faces (both in the head's directions), `grip` = the fingers (hands.ts), `pole` = where the elbow goes */
export type Hand = {at: [number, number, number]; point: [number, number, number]; palm: [number, number, number]; grip?: Grip; pole?: [number, number, number]; spread?: number; set?: Record<string, [number, number, number]>};

const v = new THREE.Vector3(), w = new THREE.Vector3(), u = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Quaternion(), m = new THREE.Matrix4(), n = new THREE.Matrix4();
/* a joint's place and turn in the figure's own space, from what its parents hold now */
function frame(b: THREE.Object3D, pos: THREE.Vector3, rot: THREE.Quaternion) {
  const chain: THREE.Object3D[] = []; for (let o: THREE.Object3D | null = b; o && (o as THREE.Bone).isBone; o = o.parent) chain.unshift(o);
  pos.set(0, 0, 0); rot.identity(); for (const o of chain) { pos.add(v.copy(o.position).applyQuaternion(rot)); rot.multiply(o.quaternion); }
}
const P = (): [THREE.Vector3, THREE.Quaternion] => [new THREE.Vector3(), new THREE.Quaternion()];
const [hp, hq] = P(), [ap, aq] = P(), [pp, pq] = P(), [ep, eq] = P();
/* turns that bring the arm's wrist to `to` (figure space), the elbow towards `pole`, and the hand to point and palm */
function reachTo(r: Rig, s: Side, to: THREE.Vector3, pole: THREE.Vector3, point: THREE.Vector3, palm: THREE.Vector3) {
  const {b, rest} = r, arm = b["arm" + s], fore = b["fore" + s], hand = b["hand" + s];
  const l1 = rest["fore" + s].distanceTo(rest["arm" + s]), l2 = rest["hand" + s].distanceTo(rest["fore" + s]);
  frame(arm.parent!, pp, pq); ap.copy(arm.position).applyQuaternion(pq).add(pp);
  const d = Math.min(Math.max(w.copy(to).sub(ap).length(), Math.abs(l1 - l2) + .01), l1 + l2 - .002), dir = w.normalize(), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const side = u.copy(pole).sub(v.copy(dir).multiplyScalar(pole.dot(dir))).normalize(), elbow = ep.copy(ap).addScaledVector(dir, a).addScaledVector(side, h), wrist = new THREE.Vector3().copy(ap).addScaledVector(dir, d);
  /* the upper arm: from its own direction at rest to the elbow */
  const r1 = v.copy(rest["fore" + s]).sub(rest["arm" + s]).normalize(), t1 = u.copy(elbow).sub(ap).normalize();
  arm.quaternion.copy(pq).invert().multiply(q.setFromUnitVectors(r1, t1));
  frame(fore.parent!, pp, pq); const r2 = v.copy(rest["hand" + s]).sub(rest["fore" + s]).normalize(), t2 = u.copy(wrist).sub(elbow).normalize();
  fore.quaternion.copy(pq).invert().multiply(q.setFromUnitVectors(r2, t2));
  /* the hand: at rest the fingers hang down and the palm faces the body */
  frame(hand.parent!, pp, pq); const F0 = new THREE.Vector3(0, -1, .18).normalize(), N0 = new THREE.Vector3(s === "L" ? -1 : 1, 0, 0);
  const basis = (f: THREE.Vector3, nn: THREE.Vector3, out: THREE.Matrix4) => { const F = f.clone().normalize(), N = nn.clone().sub(F.clone().multiplyScalar(nn.dot(F))).normalize(); return out.makeBasis(F, N, F.clone().cross(N)); };
  const R = basis(point, palm, m).multiply(basis(F0, N0, n).invert()); p.setFromRotationMatrix(R); hand.quaternion.copy(pq).invert().multiply(p);
}
/* the head's directions -> the figure's */
function fromHead(r: Rig, x: number[], out: THREE.Vector3, dir = false) { frame(r.b.head, hp, hq); out.set(x[0], x[1], x[2]).applyQuaternion(hq); return dir ? out : out.add(hp); }

let now: Pose | null = null;
export const hold = (p: Pose | null) => { now = p; };
/* the selfie as a move, laid over standing like any gesture, so the feet stay and the arms are spread along by twist() afterwards */
function selfieMove(r: Rig, _t: number) {
  const s = now; if (!s) return;
  /* a recorded moment: the whole body of that person, or with `only` one arm of it while the other hangs as it did */
  const other = s.only === "R" ? "L" : "R"; if (s.clip && s.only) ARMS.forEach((n, i) => r.b[n + other] && kept[i].copy(r.b[n + other].quaternion));
  if (s.clip) play(r, CLIPS[s.clip[0]], s.clip[1]);
  if (s.clip && s.only) ARMS.forEach((n, i) => r.b[n + other] && r.b[n + other].quaternion.copy(kept[i]));
  if (s.head) { const [x, y, z] = s.head; for (const [j, k] of [["neck", .45], ["head", .55]] as const) r.b[j].quaternion.multiply(q.setFromEuler(new THREE.Euler(x * k, y * k, z * k))); }
  for (const side of ["L", "R"] as Side[]) {
    const h = s[side]; if (!h) continue; const k = side === "L" ? 1 : -1;
    const to = fromHead(r, h.at, new THREE.Vector3()), pole = fromHead(r, h.pole || [k * .45, -1, .0], new THREE.Vector3(), true).normalize();
    reachTo(r, side, to, pole, fromHead(r, h.point, new THREE.Vector3(), true), fromHead(r, h.palm, new THREE.Vector3(), true));
    fingers(r, side, h.grip || {});
    /* the index and the middle finger apart, as the V of a peace sign: each turns in the plane of the palm */
    /* `set` = joints of the hand turned by hand, for a sign the curls alone cannot make (as written for the left hand; mirrored for the right) */
    for (const [n, e] of Object.entries(h.set || {})) r.b[n + side]?.rotation.set(e[0], k * e[1], k * e[2]);
    if (h.spread && r.b["middle" + side]) { r.b["index" + side].rotation.x = -k * h.spread; r.b["middle" + side].rotation.x = k * h.spread; }
  }
}
export const SELFIE = {selfie: selfieMove};
