/* the fingers (finger joints from tools/avatar/rig.py): each finger bends in three joints, and so does the thumb. `grip` is the ring finger, and the middle and the
   little finger go with it where nothing else is said, as in every recorded movement. Said by themselves they make signs: {middle: 0, grip: 1.25, little: 1.25} is a peace sign.
   0 = straight as at rest, 1 = curled well in, 1.3 = a fist (more and the fingertips come through the palm). The thumb: 1 = along the index finger, 2 = folded over the fist.
   Files made before the finger joints have none, and then the hand stays as it is */
import {Bone, Quaternion, Vector3} from "three";
import {soft, type Rig, type Side} from "./rig";

/* how much of a finger's curl each joint takes: root, middle, tip. 1.3 (a fist) makes about 90, 105 and 45 degrees, so the fingertips lie tucked against the palm */
const CURL = [1.22, 1.38, .62], OLD = [1.3, 1.3, 0];
/* in a closed fist (from .8 to 1.3) the shares change: the root bends a little less than a right angle, so that the middle joints stand up as round arches, and the last joint bends in, so that the fingers are
   tucked into the palm and one sees the nails go into it (David 2026-12-27 16:14; before, the ends lay flat on the palm) */
const FIST: Record<string, [number, number, number]> = {index: [0.973, 1.215, .510], middle: [1.074, 1.155, .403], grip: [1.087, 1.198, .403], little: [1.083, 1.323, .702]};
/* beside a stretched finger (pointing, peace) the folded ones keep their middle joint up, as round arches over the thumb, and the last joint bends in, so that the ends go into the hand and the nails still
   show (David's arcs and lines of 2026-12-27 14:36): shares as in FIST, and the spread that keeps them side by side */
const RAISED: Record<string, [number, number, number, number]> = {middle: [.97, 1.19, .31, -.052], grip: [1.02, 1.26, .32, -.157], little: [1.007, 1.323, .458, -.009]};
/* and the thumb over it (radians): its first part turned a little in, its end across the index and the middle finger with the nail up and out. It bends in corners at its joints (the same drawing) */
const FOLDED = {
  fist: {away: .419, across: 1.066, turn: -.208, fold: 1.133, base: {away: .002, across: .215, turn: -.187}},
  point: {away: .447, across: 1.136, turn: -.105, fold: 1.129, base: {away: .038, across: .150, turn: -.202}},      // closer in, as no index finger lies under it
  peace: {away: .688, across: 1.210, turn: .147, fold: 1.152, base: {away: .161, across: .073, turn: -.265}},
};
/* at rest the fingers spread like a fan; as they curl they come together, so a fist is one shape with the four fingers side by side (radians at a full fist) */
/* the little finger curls a little less, as it is shorter, or its tip comes out between the ring finger and the palm */
const CLOSE: Record<string, number> = {index: -.056, middle: -.052, grip: -.150, little: -.087};
/* at rest a little closer than the mesh is made (David 2026-12-24 21:16, his reference: the fingers side by side with small gaps); it fades as they curl into CLOSE */
const EASE: Record<string, number> = {index: .07, middle: 0, grip: -.05, little: -.11};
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
/* thumbs up (David 2026-12-30: the thumb does not stand clearly up). Round a closed fist an open thumb stands straight up over the index finger: the whole of it lifts at the wrist (`base.away` below 0), its end bends a little back,
   and its joint slides along the thumb's own way (LIFT, m, below 0 into the hand, the same as UP_LIFT in tools/avatar/hands.py), as far as `base.away` has lifted it. So every way to pose the hand gets the slide */
const UP = {away: -.1414, across: -.1955, turn: 0, fold: -.3543, base: {away: -.3194, across: -.2496, turn: .0471}}, LIFT = -.0040;
export const upright = (base?: Bone) => base ? soft(.15, .31, -base.rotation.x) : 0;
/* in a closing hand the bones at the roots of the fingers move too, as in a real one: each root goes out of the palm and across it toward the middle finger (CUP, m, the same as in tools/avatar/hands.py) as its finger
   bends. So the folded fingers lie close side by side, the middle one reaches furthest and the others end nearly in one line (David 2026-12-27 17:35), and the little finger's knuckle stands in line with the others and not
   outside the fist (14:53). It follows the bone itself, so every way to pose the hand gets it */
const CUP: Record<Finger, [number, number]> = {index: [-.0027, .0014], middle: [.0035, 0], grip: [.0010, -.0016], little: [.0104, -.0060]};
export function cupped(b: Rig["b"], rest: Rig["rest"]) {
  for (const q of ["L", "R"] as const) { const l = b["thumb" + q], at = rest["thumb" + q], was = rest["thumbBase" + q], base = b["thumbBase" + q]; if (!l || !was || !base) continue; const way = at.clone().sub(was), far = way.length();
    l.updateMatrix = () => { l.position.copy(way).multiplyScalar(1 + LIFT / far * upright(base)); Bone.prototype.updateMatrix.call(l); }; }
  for (const [q, s] of [["L", 1], ["R", -1]] as const) for (const n of Object.keys(CUP) as Finger[]) { const l = b[n + q], at = rest[n + q], hand = rest["hand" + q]; if (!l || !hand || !b[n + "End" + q]) continue;
    l.updateMatrix = () => { const k = soft(.65, 1.30, 2 * Math.acos(Math.min(1, Math.abs(l.quaternion.w)))); l.position.x = at.x - hand.x - s * CUP[n][0] * k; l.position.z = at.z - hand.z - CUP[n][1] * k; Bone.prototype.updateMatrix.call(l); }; }
}
/* the thumb has three joints, as a real one (David 2026-12-27: it has joints and is not bent like a hose). `base` = the one at the wrist, which takes the muscle at the thumb's root with it (`across` = over the palm toward
   the little finger, `away` = out of the palm's plane, `turn` = round its own length). Then the one where it leaves the hand (`across`, `away`, `turn`, the same way), and `fold` = the one before the nail, a hinge:
   it bends the thumb's end toward its pad, 0 to about 1.4. `tip` turns the end round the hand's own length instead, as every recorded movement has it. All in radians, 0 = as at rest */
export type Thumb = {across?: number; away?: number; turn?: number; tip?: number; fold?: number; base?: {across?: number; away?: number; turn?: number}};
const HINGE: Record<Side, Vector3> = {L: new Vector3(.6951, -.4904, -.5256), R: new Vector3(.6951, .4904, .5256)};     // the line across the thumb's nail (tools/avatar/hands.py hinge())
export function thumbJoint(r: Rig, side: Side, {across = 0, away = 0, turn = 0, tip = 0, fold = 0, base = {}}: Thumb) {
  const s = side === "L" ? 1 : -1, t = r.b["thumbTip" + side]; r.b["thumbBase" + side]?.rotation.set(base.away || 0, -s * (base.across || 0), s * (base.turn || 0)); r.b["thumb" + side]?.rotation.set(away, -s * across, s * turn);
  if (t) { t.rotation.set(0, -s * tip, 0); if (fold) t.quaternion.multiply(QA.setFromAxisAngle(HINGE[side], fold)); }
}
/* how much a finger is bent at rest in its middle joint (i = 1) or its tip joint (i = 2), round the same line as joint() turns it (radians) */
const BENT: Record<string, number> = {}, E1 = new Vector3(), E2 = new Vector3();
function restBend(r: Rig, side: Side, n: Finger, i: 1 | 2) {
  const key = n + i + side; if (key in BENT) return BENT[key];
  const s = side === "L" ? 1 : -1, a = r.rest[n + NAMES[i - 1] + side], b = r.rest[n + NAMES[i] + side], c = i < 2 ? r.rest[n + NAMES[i + 1] + side] : null;
  if (!a || !b || !c) return BENT[key] = 0;
  E1.copy(b).sub(a).normalize(); E2.copy(c).sub(b).normalize(); AX.crossVectors(E1, PALM.set(-s, 0, 0)).normalize();
  return BENT[key] = Math.atan2(D.crossVectors(E1, E2).dot(AX), E1.dot(E2));
}
export function fingers(r: Rig, side: Side, {index = 0, grip = 0, thumb = 0, middle, little = grip}: Grip) {
  const {b} = r, s = side === "L" ? 1 : -1; if (!b["index" + side]) return;
  /* beside a pointing finger the middle one folds a little further in than the others, as in a real hand, or it stands half out */
  const pointing = index < .4 && grip > .6 && (middle ?? grip) > .6;
  middle ??= pointing ? Math.min(1.35, grip * 1.04) : grip;
  /* and the thumb lies over the folded middle finger, or it stands out beside the pointing one like a pistol */
  if (pointing) thumb = 2;
  /* two fingers up (peace) stand apart in a V, the thumb over the folded ones */
  const peace = index < .4 && (middle ?? grip) < .4 && grip > .6; if (peace) thumb = 2;
  /* since 2026-12-24 a finger has three joints (rig.py): the curl is shared as in a real hand, most in the middle and the root joint and least at the tip (joint()).
     As they curl the fingers come together (CLOSE). A file with only two (no …End joint) bends as before: round the front-to-back line, 1.3 in each */
  for (const [n, k] of [["index", index], ["middle", middle], ["grip", grip], ["little", little]] as const) {
    if (!b[n + "End" + side]) { [b[n + side], b[n + "Tip" + side]].forEach((j, i) => j?.rotation.set(0, 0, -s * k * OLD[i])); continue; }
    const up = (pointing || peace) && k > .4 ? RAISED[n] : undefined, to = up || FIST[n], c = Math.min(1, Math.max(0, k) / 1.3), toward = (up ? up[3] : CLOSE[n]) * c + EASE[n] * (1 - c) + (peace && n === "index" ? -.13 : peace && n === "middle" ? .13 : 0);
    /* a stretched finger is straight (his reference): the small bend the mesh has at rest in the middle joints is taken away, and comes back as it curls */
    const shut = Math.min(1, Math.max(0, (k - .8) / .5));
    for (const i of [0, 1, 2] as const) joint(r, side, n, i, k * (CURL[i] + (to[i] - CURL[i]) * shut) * (n === "little" ? .88 : 1) - (i ? restBend(r, side, n, i) * (1 - c) : 0), i ? 0 : toward);
  }
  /* at rest the thumb stands out at about 45 degrees from the fingers (his reference), not wider */
  const along = Math.min(1, thumb), over = Math.min(1, Math.max(0, thumb - 1));
  const m = (a: number, b: number) => a + (b - a) * over, q = FOLDED[pointing ? "point" : peace ? "peace" : "fist"], o = {away: m(along * .6, q.away), across: m((1 - along) * .22, q.across), turn: m(along * .25, q.turn), tip: along * .25 * (1 - over), fold: m(.2, q.fold)};
  const up = soft(.75, 1.05, Math.min(index, middle, grip, little)) * soft(.45, .08, thumb), u = (a: number, b: number) => a + (b - a) * up;
  thumbJoint(r, side, {away: u(o.away, UP.away), across: u(o.across, UP.across), turn: u(o.turn, UP.turn), tip: u(o.tip, 0), fold: u(o.fold, UP.fold), base: {away: u(over * q.base.away, UP.base.away), across: u(over * q.base.across, UP.base.across), turn: u(over * q.base.turn, UP.base.turn)}});
}
