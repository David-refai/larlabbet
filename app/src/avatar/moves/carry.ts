/* A bag that is carried in the hand (David 2026-12-24: the big tote in the hand, not on the shoulder). The left hand holds it, because every gesture is led by the right one: the greeting,
   the pointing and the thumb stay as they were recorded. The left arm goes most of the way back to how it hangs when the figure stands, and the bag hangs straight down from the closed hand */
import {Quaternion, Vector3, type Object3D} from "three";
import {fingers} from "./hands";
import {idle} from "./idle";
import type {Rig} from "./rig";

const ARM = ["shoulderL", "armL", "foreL", "handL"], q = new Quaternion(), v = new Vector3(), UP = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0);
/* how much of the way back the arm goes. In a walk and a run it keeps a part of its swing; where both hands have a part of their own (the hand under the elbow, both hands to the face) it stays down */
const BACK: Record<string, number> = {run: .62, walk: .55, start: .62, stop: .62, startTwin: .62, stroll: .55, strollTwin: .55, arrive: .62, arriveTwin: .62, ponder: 1, wow: 1}, MOST = .85;
/* grip = the place on the bag that the hand holds, from = the same place seen from the joint of the hand, stance = how the arm hangs when the figure stands */
export type Hold = {grip: Vector3; from: Vector3; stance: Quaternion[]};
/* asked for before the move, because it uses the joints */
export function stanceOf(r: Rig, h: Hold) { for (const n in r.b) r.b[n].rotation.set(0, 0, 0); idle(r); ARM.forEach((n, i) => (h.stance[i] ||= new Quaternion()).copy(r.b[n].quaternion)); }
/* after the moves and before `twist`: base = the base move, on = the gestures laid over it, each with its weight */
export function carry(r: Rig, h: Hold, base: string, on: [string, number][]) {
  const k = Math.min(1, on.reduce((a, [n, w]) => Math.max(a, Math.min(1, w) * (BACK[n] ?? MOST)), BACK[base] || 0));
  if (k) ARM.forEach((n, i) => r.b[n].quaternion.slerp(h.stance[i], k)); fingers(r, "L", {index: 1, grip: 1.04, thumb: 1.55});
}
/* where the hand's grip is now, in the figure's own space */
export function gripAt(r: Rig, h: Hold, out: Vector3) { out.copy(h.from); for (let o: Object3D | null = r.b.handL; o && (o as {isBone?: boolean}).isBone; o = o.parent) out.applyQuaternion(o.quaternion).add(o.position); return out; }
/* the bag hangs from the grip: it turns with the hand, but stays upright, and only swings a little with the arm */
export function hangFrom(r: Rig, h: Hold, bag: Object3D) {
  q.identity(); for (let o: Object3D | null = r.b.handL; o && (o as {isBone?: boolean}).isBone; o = o.parent) q.premultiply(o.quaternion);
  v.set(0, 0, 1).applyQuaternion(q); bag.quaternion.setFromAxisAngle(UP, Math.atan2(v.x, v.z)).multiply(q.setFromAxisAngle(X, -Math.max(-.5, Math.min(.5, Math.asin(Math.max(-1, Math.min(1, v.y))))) * .3));
  gripAt(r, h, bag.position).sub(v.copy(h.grip).applyQuaternion(bag.quaternion));
}
