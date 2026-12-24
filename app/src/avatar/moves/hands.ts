/* the fingers (finger joints from tools/avatar/rig.py): each finger bends in two joints, the thumb in one. `grip` is the ring finger, and the middle and the
   little finger go with it where nothing else is said, as in every recorded movement. Said by themselves they make signs: {middle: 0, grip: 1.25, little: 1.25} is a peace sign.
   0 = straight as at rest, 1 = curled well in, 1.3 = a fist (more and the fingertips come through the palm). The thumb: 1 = along the index finger, 2 = folded over the fist.
   Files made before the finger joints have none, and then the hand stays as it is */
import {Quaternion, Vector3} from "three";
import type {Rig, Side} from "./rig";

/* how much of a finger's curl each joint takes: root, middle, tip. 1.3 (a fist) makes about 90, 105 and 45 degrees, so the fingertips lie tucked against the palm */
const CURL = [1.22, 1.38, .62], OLD = [1.3, 1.3, 0];
/* at rest the fingers spread like a fan; as they curl they come together, so a fist is one shape with the four fingers side by side (radians at a full fist) */
/* the little finger curls a little less, as it is shorter, or its tip comes out between the ring finger and the palm */
const CLOSE: Record<string, number> = {index: .14, middle: -.04, grip: -.24, little: -.24};
const D = new Vector3(), AX = new Vector3(), PALM = new Vector3(), QA = new Quaternion();
export type Grip = {index?: number; grip?: number; thumb?: number; middle?: number; little?: number};
export type Finger = "index" | "middle" | "grip" | "little";
const NAMES = ["", "Tip", "End"];
/* one joint of one finger, for any pose: `i` 0 = root (knuckle), 1 = middle, 2 = tip; `bend` in radians (+ curls into the palm, safe 0 to about 1.7 at the root and the middle,
   0 to 1 at the tip; a little below 0 bends it back); `spread` only at the root, radians round the palm's normal (+ moves the finger toward the little-finger side, so + on the index and - on the little finger close the hand; safe about -.6 to .3).
   Each joint turns round its own line across the finger (its direction at rest crossed with the way the palm faces), so a fanned finger still curls into the palm.
   Returns false for a file made before the three-joint fingers */
export function joint(r: Rig, side: Side, finger: Finger, i: 0 | 1 | 2, bend: number, spread = 0) {
  const s = side === "L" ? 1 : -1, j = r.b[finger + NAMES[i] + side]; if (!j || !r.b[finger + "End" + side]) return false;
  const from = r.rest[finger + NAMES[i] + side], to = i < 2 ? r.rest[finger + NAMES[i + 1] + side] : from.clone().add(D.copy(from).sub(r.rest[finger + "Tip" + side]));
  D.copy(to).sub(from).normalize(); AX.crossVectors(D, PALM.set(-s, 0, 0)).normalize(); j.quaternion.setFromAxisAngle(AX, bend);
  if (i === 0 && spread) j.quaternion.premultiply(QA.setFromAxisAngle(PALM.set(1, 0, 0), spread));
  return true;
}
/* the thumb: a ball joint at its base (`across` = over the palm toward the little finger, `away` = out of the palm's plane, `turn` = round its own length, radians,
   safe about -.3 to 1.6, -.3 to 1.2 and -.6 to .6) and one bending joint (`tip`, 0 to about 1.3, + toward the palm). These are the same turns fingers() uses for `thumb` */
export function thumbJoint(r: Rig, side: Side, {across = 0, away = 0, turn = 0, tip = 0}: {across?: number; away?: number; turn?: number; tip?: number}) {
  const s = side === "L" ? 1 : -1, t = r.b["thumbTip" + side]; r.b["thumb" + side]?.rotation.set(away, -s * across, s * turn);
  if (t) t.rotation.set(0, -s * tip, 0);
}
export function fingers(r: Rig, side: Side, {index = 0, grip = 0, thumb = 0, middle, little = grip}: Grip) {
  const {b} = r, s = side === "L" ? 1 : -1; if (!b["index" + side]) return;
  /* beside a pointing finger the middle one folds a little further in than the others, as in a real hand, or it stands half out */
  const pointing = index < .4 && grip > .6 && (middle ?? grip) > .6;
  middle ??= pointing ? Math.min(1.45, grip * 1.18) : grip;
  /* and the thumb lies over the folded middle finger, or it stands out beside the pointing one like a pistol */
  if (pointing) thumb = Math.max(thumb, 1.9);
  /* since 2026-12-24 a finger has three joints (rig.py): the curl is shared as in a real hand, most in the middle and the root joint and least at the tip (joint()).
     As they curl the fingers come together (CLOSE). A file with only two (no …End joint) bends as before: round the front-to-back line, 1.3 in each */
  for (const [n, k] of [["index", index], ["middle", middle], ["grip", grip], ["little", little]] as const) {
    if (!b[n + "End" + side]) { [b[n + side], b[n + "Tip" + side]].forEach((j, i) => j?.rotation.set(0, 0, -s * k * OLD[i])); continue; }
    const toward = CLOSE[n] * Math.min(1, Math.max(0, k) / 1.3);
    for (const i of [0, 1, 2] as const) joint(r, side, n, i, k * CURL[i] * (n === "little" ? .88 : 1), i ? 0 : toward);
  }
  const along = Math.min(1, thumb), over = Math.max(0, thumb - 1);
  thumbJoint(r, side, {away: along * .6 + over * .2, across: over * 1.5, turn: along * .25 - over * .35, tip: along * .25 + over * 1.1});
}
