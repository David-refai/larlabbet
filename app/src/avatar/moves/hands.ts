/* the fingers (finger joints from tools/avatar/rig.py): each finger bends in two joints, the thumb in one. `grip` is the ring finger, and the middle and the
   little finger go with it where nothing else is said, as in every recorded movement. Said by themselves they make signs: {middle: 0, grip: 1.25, little: 1.25} is a peace sign.
   0 = straight as at rest, 1 = curled well in, 1.3 = a fist (more and the fingertips come through the palm). The thumb: 1 = along the index finger, 2 = folded over the fist.
   Files made before the finger joints have none, and then the hand stays as it is */
import type {Rig, Side} from "./rig";

/* how much of a finger's curl each joint takes: root, middle, tip. 1.3 (a fist) makes about 90, 95 and 45 degrees */
const CURL = [1.2, 1.25, .62], OLD = [1.3, 1.3, 0];
export type Grip = {index?: number; grip?: number; thumb?: number; middle?: number; little?: number};
export function fingers(r: Rig, side: Side, {index = 0, grip = 0, thumb = 0, middle = grip, little = grip}: Grip) {
  const {b} = r, s = side === "L" ? 1 : -1; if (!b["index" + side]) return;
  /* a finger curls round the front-to-back axis towards the palm, which faces the thigh */
  /* since 2026-12-24 a finger has three joints (rig.py): the curl is shared as in a real hand, most in the middle joint and least at the tip. A file with only two
     (no …End joint) gets the old share, 1.3 in each */
  for (const [n, k] of [["index", index], ["middle", middle], ["grip", grip], ["little", little]] as const) {
    const end = b[n + "End" + side], share = end ? CURL : OLD; [b[n + side], b[n + "Tip" + side], end].forEach((j, i) => j?.rotation.set(0, 0, -s * k * share[i]));
  }
  const along = Math.min(1, thumb), over = Math.max(0, thumb - 1), tip = b["thumbTip" + side]; b["thumb" + side].rotation.set(along * .6 + over * .2, -s * over * 1.1, s * (along * .25 - over * .35));
  if (tip) tip.rotation.set(0, -s * (along * .25 + over * .55), 0);
}
