/* the fingers (finger joints from tools/avatar/rig.py): each finger bends in two joints, the thumb in one. `grip` is the ring finger, and the middle and the
   little finger go with it where nothing else is said, as in every recorded movement. Said by themselves they make signs: {middle: 0, grip: 1.25, little: 1.25} is a peace sign.
   0 = straight as at rest, 1 = curled well in, 1.3 = a fist (more and the fingertips come through the palm). The thumb: 1 = along the index finger, 2 = folded over the fist.
   Files made before the finger joints have none, and then the hand stays as it is */
import {Quaternion, Vector3} from "three";
import type {Rig, Side} from "./rig";

/* how much of a finger's curl each joint takes: root, middle, tip. 1.3 (a fist) makes about 95, 95 and 45 degrees */
const CURL = [1.28, 1.25, .62], OLD = [1.3, 1.3, 0];
/* at rest the fingers spread like a fan; as they curl they come together, so a fist is one shape with the four fingers side by side (radians at a full fist) */
const CLOSE: Record<string, number> = {index: .06, middle: -.10, grip: -.26, little: -.46};
const D = new Vector3(), AX = new Vector3(), PALM = new Vector3(), QA = new Quaternion();
export type Grip = {index?: number; grip?: number; thumb?: number; middle?: number; little?: number};
export function fingers(r: Rig, side: Side, {index = 0, grip = 0, thumb = 0, middle = grip, little = grip}: Grip) {
  const {b} = r, s = side === "L" ? 1 : -1; if (!b["index" + side]) return;
  /* since 2026-12-24 a finger has three joints (rig.py): the curl is shared as in a real hand, most in the middle and the root joint and least at the tip, and each
     joint turns round its own line across the finger (the finger's direction there crossed with the way the palm faces), so a finger that points a little to
     the side still curls into the palm and not out past the next one. A file with only two (no …End joint) bends as before: round the front-to-back line, 1.3 in each */
  for (const [n, k] of [["index", index], ["middle", middle], ["grip", grip], ["little", little]] as const) {
    const end = b[n + "End" + side], js = [b[n + side], b[n + "Tip" + side], end];
    if (!end) { js.forEach((j, i) => j?.rotation.set(0, 0, -s * k * OLD[i])); continue; }
    const names = [n, n + "Tip", n + "End"], toward = CLOSE[n] * Math.min(1, Math.max(0, k) / 1.3);
    js.forEach((j, i) => {
      const from = r.rest[names[i] + side], to = i < 2 ? r.rest[names[i + 1] + side] : from.clone().add(D.copy(from).sub(r.rest[names[1] + side]));
      D.copy(to).sub(from).normalize(); AX.crossVectors(D, PALM.set(-s, 0, 0)).normalize(); j!.quaternion.setFromAxisAngle(AX, k * CURL[i]);
      if (i === 0 && toward) j!.quaternion.premultiply(QA.setFromAxisAngle(PALM.set(1, 0, 0), toward));
    });
  }
  const along = Math.min(1, thumb), over = Math.max(0, thumb - 1), tip = b["thumbTip" + side]; b["thumb" + side].rotation.set(along * .6 + over * .2, -s * over * 1.1, s * (along * .25 - over * .35));
  if (tip) tip.rotation.set(0, -s * (along * .25 + over * .55), 0);
}
