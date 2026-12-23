/* the fingers (finger joints from tools/avatar/rig.py): the index finger and the other three together bend in two joints each, the thumb in one.
   0 = straight as at rest, 1 = curled well in, 1.3 = a fist (more and the fingertips come through the palm). Files made before the finger joints have none, and then the hand stays as it is */
import type {Rig, Side} from "./rig";

export type Grip = {index?: number; grip?: number; thumb?: number};
export function fingers(r: Rig, side: Side, {index = 0, grip = 0, thumb = 0}: Grip) {
  const {b} = r, s = side === "L" ? 1 : -1; if (!b["index" + side]) return;
  /* a finger curls round the front-to-back axis towards the palm, which faces the thigh; the thumb is laid down along the index finger */
  b["index" + side].rotation.set(0, 0, -s * index * 1.3); b["indexTip" + side].rotation.set(0, 0, -s * index * 1.3);
  b["grip" + side].rotation.set(0, 0, -s * grip * 1.3); b["gripTip" + side].rotation.set(0, 0, -s * grip * 1.3);
  b["thumb" + side].rotation.set(thumb * .6, 0, s * thumb * .25);
}
/* a hand that points with the index finger: the other three curled in, the thumb laid along them */
export const pointing = (r: Rig, side: Side, k = 1) => fingers(r, side, {grip: 1.2 * k, thumb: k});
