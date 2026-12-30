/* One way to pose an arm and a hand by hand (David 2026-12-24: every finger, the hand, the forearm, the wrist and the elbow must be controlled each on its own, so that a picture can be made as wanted
   without mistakes). Every number is an angle in degrees and means the same on both sides, and 0 everywhere is the arm hanging straight down with the thumb to the front:

     lift 0 hangs, 90 level, 170 straight up        side 0 lifted to the front, 90 out to its own side, 180 to the back, -45 across the body
     roll + turns the hollow of the elbow outwards  elbow 0 straight, 145 folded
     turn + turns the palm to the front or up       bend + the hand towards the palm     tilt + the hand towards the thumb     shrug + the shoulder up

   `setArm` puts a pose on, `readArm` says what an arm holds now, `reach` finds the pose that brings the palm or a fingertip to a place and lets the elbow follow. All of them stay within LIMITS, which are those of a real
   body, and say so when something had to give way (`over`), so nothing turns the wrong way or too far without a word. How a finger bends is in hands.ts. Recorded movements (gestures.ts) don't use this: they are measured
   from people already. For stills and for what no recording has. Docs: "Arms and hands by hand" in docs/avatar.md, the sheet with every joint on its own: tools/avatar/arms.mjs, the test: tests/t53.js */
import {Matrix4, Quaternion, Vector3} from "three";
import {joint, thumbJoint, type Finger} from "./hands";
import type {Rig, Side} from "./rig";
import {rise} from "./twist";

/* a finger: its three joints from the knuckle to the tip, + into the palm, and how far it is spread to the side of the little finger. root 0 = as the hand rests, a little into the palm (-20 = flat with it), middle 0 = in one line with the part
   before it, so 0 is a straight finger. The thumb has three joints (hands.ts Thumb): `base` at the wrist and the one where it leaves the hand, each over the palm (across), out of the palm's plane (away) and round its own length (turn),
   and `fold`, the hinge before the nail (0 as at rest, + into its pad, below 0 a little back). `tip` turns its end over the palm instead, as the recordings have it */
export type Bent = [root: number, middle: number, tip: number, out?: number];
type Round = {across?: number; away?: number; turn?: number};
export type ThumbBent = Round & {tip?: number; fold?: number; base?: Round};
export type HandShape = {index?: Bent; middle?: Bent; ring?: Bent; little?: Bent; thumb?: ThumbBent};
export type ArmPose = {lift: number; side: number; roll: number; elbow: number; turn: number; bend: number; tilt: number; shrug: number};
export type Name = keyof ArmPose;

/* how far each joint goes in a real body (degrees); the shoulder also depends on the direction, see `highest`. The little finger folds to 86 and 92, or its tip comes out under the ring finger */
export const LIMITS: Record<Name, [number, number]> = {lift: [0, 170], side: [-60, 180], roll: [-80, 90], elbow: [0, 145], turn: [-85, 90], bend: [-70, 80], tilt: [-30, 20], shrug: [-5, 30]};
export const FINGER_LIMITS = {root: [-20, 95], middle: [0, 126], tip: [-5, 70], out: [-34, 17]} as const, THUMB_LIMITS = {across: [-17, 92], away: [-17, 69], turn: [-34, 60], tip: [-10, 75], fold: [-25, 80]} as const, BASE_LIMITS = {across: [-20, 20], away: [-20, 15], turn: [-20, 20]} as const;
/* how high the arm can be lifted in a direction: to the front and the side all the way, across the body less, to the back least */
const HIGH: [number, number][] = [[-60, 100], [-30, 145], [0, 170], [100, 170], [140, 90], [180, 55]];
export function highest(side: number) { let i = 0; while (i < HIGH.length - 2 && side > HIGH[i + 1][0]) i++; const [a, b] = [HIGH[i], HIGH[i + 1]], k = Math.max(0, Math.min(1, (side - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * k; }
/* the arm hangs straight down */
const NEUTRAL: ArmPose = {lift: 0, side: 90, roll: 0, elbow: 0, turn: 0, bend: 0, tilt: 0, shrug: 0};

/* the hand's shapes. `fist`, `point`, `peace` and `thumb` are those of hands.ts, written out joint by joint (the hand David approved on 2026-12-30). In a fist the root stops before a right angle, the middle joints stand up and the last joint goes into
   the palm; beside a stretched finger the folded ones lie a little further out. The thumb's own shape in `thumb` (the skin's upL and upR) comes in as its base is lifted further than 9 degrees, and is whole at 18 */
const SHUT = {index: [72.5, 110.5, 38, -3.2], middle: [80, 104, 30, -3], ring: [81, 107, 30, -8.6], little: [71, 92, 46, -5]} satisfies HandShape, HALF = {middle: [75, 110, 24, -3], ring: [76, 110, 24, -9], little: [66, 92, 30, -.5]} satisfies HandShape;
export const HANDS = {
  open: {index: [-8, 2, 2, 5], middle: [-9, 1, 2], ring: [-7, 2, 2, -6], little: [-5, 4, 3, -14], thumb: {away: 14, across: -6, turn: 20, fold: 14, base: {away: -8}}},
  spread: {index: [-12, 1, 2, -7], middle: [-12, 1, 2, -1], ring: [-12, 1, 2, 4], little: [-12, 2, 2, 8], thumb: {away: -8, across: -14, fold: -5, base: {away: -4}}},
  relaxed: {index: [10, 34, 10, 3], middle: [16, 39, 14], ring: [21, 43, 16, -5], little: [26, 38, 18, -10], thumb: {across: 6, away: 16, tip: 10}},
  fist: {...SHUT, thumb: {away: 24, across: 61.1, turn: -11.9, fold: 64.9, base: {away: .1, across: 12.3, turn: -10.7}}},
  thumb: {...SHUT, thumb: {away: -8.1, across: -11.2, fold: -20.3, base: {away: -18.3, across: -14.3, turn: 2.7}}},
  point: {index: [-8, 1, 2, 2], ...HALF, thumb: {away: 25.6, across: 65.1, turn: -6, fold: 64.7, base: {away: 2.2, across: 8.6, turn: -11.6}}},
  peace: {index: [-8, 1, 1, -13], ...HALF, middle: [-8, 1, 1, 9], thumb: {away: 39.4, across: 69.3, turn: 8.4, fold: 66, base: {away: 9.2, across: 4.2, turn: -15.2}}},
  /* the fingers together and a little hollow, to rest a cheek or a chin in */
  cup: {index: [12, 28, 8, 6], middle: [14, 28, 8], ring: [16, 28, 8, -8], little: [20, 22, 9, -18], thumb: {across: -8, away: 14, tip: 6}},
  /* the pads of the thumb and the index finger meet, the others stand in a fan */
  pinch: {index: [45, 60, 20, 6], middle: [22, 38, 10], ring: [12, 28, 8, -3], little: [4, 14, 6, -6], thumb: {across: 26, away: 22, turn: -20, tip: 40}},
} satisfies Record<string, HandShape>;
export type Shape = keyof typeof HANDS;
/* round an edge or a thing this thick (metres): the fingers bend at the knuckle and close over the back of it, and the thumb lies on the front. With the same curl in every joint a hand makes a ring and never a grip */
export function grip(thick: number): HandShape {
  const k = Math.max(0, Math.min(1, thick / .055)), root = 82 - 52 * k, mid = 80 - 24 * k, tip = 34 - 8 * k;
  return {index: [root, mid, tip, 4], middle: [root + 2, mid + 2, tip, -4], ring: [root + 4, mid + 3, tip, -12], little: [root + 6, mid - 8, tip, -22], thumb: {across: 26 - 22 * k, away: 40 + 10 * k, turn: 0, tip: 24 - 10 * k}};
}

const RAD = Math.PI / 180, held = (v: number, [a, b]: readonly [number, number]) => Math.max(a, Math.min(b, v)), DOWN = new Vector3(0, -1, 0), FRONT = new Vector3(0, 0, 1), UP = new Vector3(0, 1, 0);
const FINGERS: [keyof HandShape & ("index" | "middle" | "ring" | "little"), Finger][] = [["index", "index"], ["middle", "middle"], ["ring", "grip"], ["little", "little"]];
/* at rest a finger is a little bent at its middle joint, and goes a little to the side there. bent = how much (radians), beside = the turn that takes the rest of it away: with both a finger is one line. It fades as the finger folds, for the fists are
   made as the hand rests */
type Line = {bent: number; beside: Quaternion}; const straight = new WeakMap<Vector3, Line>(), Q = new Quaternion();
function lines(r: Rig, side: Side, f: Finger): Line {
  const a = r.rest[f + side], b = r.rest[f + "Tip" + side], c = r.rest[f + "End" + side], was = straight.get(b); if (was || !c) return was || {bent: 0, beside: new Quaternion()};
  const d = b.clone().sub(a).normalize(), e = c.clone().sub(b).normalize(), on = e.clone().cross(new Vector3(side === "L" ? -1 : 1, 0, 0)).normalize(), flat = d.clone().addScaledVector(on, -d.dot(on)).normalize(), bent = Math.atan2(flat.clone().cross(e).dot(on), flat.dot(e));
  const o = {bent, beside: new Quaternion().setFromUnitVectors(e.clone().applyAxisAngle(on, -bent), d)}; straight.set(b, o); return o;
}
/* ready arms, for the front of the figure (David's sheet of hand signs, 2026-12-24 21:16): the forearm upright beside the body. `sign` shows the palm to the one who looks, for open, point, peace and fist: {...POSES.sign, hand: "peace"}.
   `thumbUp` has the elbow folded beside the body and the fist to the viewer, the four fingers folded across and the thumb straight up. The wrist gives way toward the little finger, so that the thumb stands up though the forearm leans to the front.
   Draw it from the front: that is how the thumb was made (hands.py UP_EDGE) */
export const POSES = {
  sign: {lift: 50, side: 75, roll: 50, elbow: 120, turn: -45, bend: -30, hand: "open"},
  thumbUp: {lift: 36, side: 36, roll: 18, elbow: 120, turn: 34, tilt: -30, hand: "thumb"},
} satisfies Record<string, Partial<ArmPose> & {hand: Shape}>;
/* the hand's shape on the finger joints. What is not said is as in `relaxed`. over = which joints had to stop at their end */
export function setHand(r: Rig, side: Side, h: HandShape | Shape, over: string[] = []) {
  const p: HandShape = {...HANDS.relaxed as HandShape, ...(typeof h === "string" ? HANDS[h] as HandShape : h)}, stop = (what: string, v: number, l: readonly [number, number]) => { const q = held(v, l); if (Math.abs(q - v) > .5) over.push(`${what} ${Math.round(v)} -> ${q}`); return q * RAD; };
  for (const [n, f] of FINGERS) {
    const [a, b, c, o = 0] = p[n]!, low = n === "little", line = lines(r, side, f); joint(r, side, f, 0, stop(n + " root", a, [FINGER_LIMITS.root[0], low ? 86 : FINGER_LIMITS.root[1]]), stop(n + " out", o, FINGER_LIMITS.out));
    const m = stop(n + " middle", b, [0, low ? 92 : FINGER_LIMITS.middle[1]]), j = r.b[f + "Tip" + side]; if (joint(r, side, f, 1, m - line.bent)) j.quaternion.premultiply(Q.identity().slerp(line.beside, Math.max(0, 1 - m / 1.2))); joint(r, side, f, 2, stop(n + " tip", c, FINGER_LIMITS.tip));
  }
  const t = p.thumb!, q = (k: keyof typeof THUMB_LIMITS) => stop("thumb " + k, t[k] || 0, THUMB_LIMITS[k]), at = (k: keyof Round) => stop("thumb base " + k, t.base?.[k] || 0, BASE_LIMITS[k]);
  thumbJoint(r, side, {across: q("across"), away: q("away"), turn: q("turn"), tip: q("tip"), fold: q("fold"), base: {across: at("across"), away: at("away"), turn: at("turn")}}); return over;
}

/* how an arm of the file lies at rest: the turn that hangs it straight down (arm), the elbow's axis and how much it is bent already, the forearm's length axis, and the turn that puts the hand straight on it with the thumb
   to the front. `way`, `palm`, `thumb` = the hand's own directions after that */
type Frame = {arm: Quaternion; hinge: Vector3; bent: number; fore: Vector3; hand: Quaternion; way: Vector3; palm: Vector3; thumb: Vector3; upper: number; lower: number};
const frames = new WeakMap<Record<string, Vector3>, Record<Side, Frame>>(), basis = (x: Vector3, y: Vector3) => new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)));
function frame(r: Rig, s: Side): Frame {
  const f = frames.get(r.rest); if (f) return f[s];
  const make = (s: Side): Frame => {
    const at = (n: string) => r.rest[n + s], u = at("fore").clone().sub(at("arm")), v = at("hand").clone().sub(at("fore")), w = at("middle").clone().sub(at("hand")), upper = u.length(), lower = v.length(); u.normalize(); v.normalize(); w.normalize();
    const square = (a: Vector3, on: Vector3) => a.clone().addScaledVector(on, -a.dot(on)).normalize(), front = square(v, u), hinge = u.clone().cross(front).normalize(), bent = u.angleTo(v) / RAD;
    /* the palm looks at the body, as hands.ts has it */
    const p0 = square(new Vector3(s === "L" ? -1 : 1, 0, 0), w), t0 = w.clone().cross(p0).multiplyScalar(s === "L" ? -1 : 1);
    /* straight on the forearm, with the thumb where the elbow bends to */
    const t1 = square(front, v), p1 = v.clone().cross(t1).multiplyScalar(s === "L" ? 1 : -1);
    return {arm: basis(DOWN, FRONT).multiply(basis(u, front).invert()), hinge, bent, fore: v, hand: basis(v, t1).multiply(basis(w, t0).invert()), way: v, palm: p1, thumb: t1, upper, lower};
  }; const both = {L: make("L"), R: make("R")}; frames.set(r.rest, both); return both[s];
}
/* the shoulder blade goes with the arm, exactly as in every movement (`rise` in twist.ts: 27 degrees up when the arm is level), and a little to the front when the arm goes across. The higher it is already, the less of `shrug` is left to give */
const risen = (lift: number) => rise(-Math.cos(lift * RAD)) / RAD, TOP = risen(180), left = (up: number) => 1 - .8 * up / TOP;
const blade = (p: ArmPose, s: Side, out: Quaternion) => { const k = s === "L" ? 1 : -1, own = risen(p.lift), up = own + p.shrug * left(own), on = p.side < 20 ? .12 * Math.min(60, p.lift) * (20 - p.side) / 80 : 0; return out.setFromAxisAngle(FRONT, k * up * RAD).multiply(q0.setFromAxisAngle(UP, -k * on * RAD)); };
const q0 = new Quaternion(), q1 = new Quaternion(), q2 = new Quaternion(), v0 = new Vector3(), v1 = new Vector3();
const swing = (p: Pick<ArmPose, "lift" | "side">, s: Side, out: Quaternion) => out.setFromAxisAngle(v0.crossVectors(DOWN, v1.set((s === "L" ? 1 : -1) * Math.sin(p.side * RAD), 0, Math.cos(p.side * RAD))).normalize(), p.lift * RAD);
/* what cannot be is taken back to the nearest that can */
export function within(p: Partial<ArmPose>, over: string[] = []): ArmPose {
  const o = {...NEUTRAL, ...p}; for (const n of Object.keys(LIMITS) as Name[]) { const l = n === "lift" ? [0, highest(held(o.side, LIMITS.side))] as const : LIMITS[n], q = held(o[n], l); if (Math.abs(q - o[n]) > .5) over.push(`${n} ${Math.round(o[n])} -> ${Math.round(q)}`); o[n] = q; } return o;
}
/* the turn of the hand on a straight forearm: round the forearm, towards the palm, towards the thumb */
const wrist = (f: Frame, k: number, p: Pick<ArmPose, "turn" | "bend" | "tilt">) => new Quaternion().setFromAxisAngle(f.way, -k * p.turn * RAD).multiply(q1.setFromAxisAngle(v0.crossVectors(f.way, f.palm).normalize(), p.bend * RAD)).multiply(q2.setFromAxisAngle(v1.crossVectors(f.way, f.thumb).normalize(), p.tilt * RAD));
/* the four turns of an arm for a pose, each in its parent's space */
export type Turns = Record<"shoulder" | "arm" | "fore" | "hand", Quaternion>;
export function armTurns(r: Rig, s: Side, p: ArmPose): Turns {
  const f = frame(r, s), k = s === "L" ? 1 : -1, shoulder = blade(p, s, new Quaternion());
  return {shoulder, arm: shoulder.clone().invert().multiply(swing(p, s, q1)).multiply(q2.setFromAxisAngle(UP, k * p.roll * RAD)).multiply(f.arm), fore: new Quaternion().setFromAxisAngle(f.hinge, (p.elbow - f.bent) * RAD), hand: wrist(f, k, p).multiply(f.hand)};
}
const put = (r: Rig, s: Side, t: Turns) => { for (const n of ["shoulder", "arm", "fore", "hand"] as const) r.b[n + s].quaternion.copy(t[n]); };
/* puts a pose on an arm. Gives back what had to stop at its end: empty when all of it is possible */
export function setArm(r: Rig, s: Side, pose: Partial<ArmPose> & {hand?: HandShape | Shape}): string[] {
  const over: string[] = []; put(r, s, armTurns(r, s, within(pose, over))); if (pose.hand) setHand(r, s, pose.hand, over); return over;
}
/* how far a turn goes round an axis (degrees) */
const about = (q: Quaternion, on: Vector3) => wrap(2 * Math.atan2(q.x * on.x + q.y * on.y + q.z * on.z, q.w) / RAD), wrap = (d: number) => ((d + 180) % 360 + 360) % 360 - 180;
/* the pose of an arm whose upper arm (seen from the chest), forearm and hand are turned like this, however they were turned: an elbow that bends to another side than its front is a turn of the upper arm */
function read(f: Frame, s: Side, A: Quaternion, fore: Quaternion, hand: Quaternion): Omit<ArmPose, "shrug"> {
  const k = s === "L" ? 1 : -1, back = f.arm.clone().invert(), u = DOWN.clone().applyQuaternion(back), front = FRONT.clone().applyQuaternion(back), d = u.clone().applyQuaternion(A), lift = Math.acos(held(-d.y, [-1, 1])) / RAD, side = lift < .5 ? 90 : Math.atan2(k * d.x, d.z) / RAD;
  const v = f.fore.clone().applyQuaternion(fore), elbow = u.angleTo(v) / RAD, H = new Quaternion(); if (elbow > 2) H.setFromAxisAngle(u, Math.atan2(v.dot(u.clone().cross(front)), v.dot(front)));
  const roll = k * about(swing({lift, side}, s, new Quaternion()).invert().multiply(A).multiply(H).multiply(back), UP);
  /* the hand on a forearm that only bends round the hinge */
  const T = new Quaternion().setFromAxisAngle(f.hinge, (elbow - f.bent) * RAD).invert().multiply(H.invert()).multiply(fore).multiply(hand).multiply(f.hand.clone().invert()), a = f.way.clone().applyQuaternion(T.clone().invert());
  const bend = Math.asin(held(-a.dot(f.palm), [-1, 1])) / RAD, tilt = Math.atan2(-a.dot(f.thumb), a.dot(f.way)) / RAD, turn = -k * about(T.multiply(wrist(f, k, {turn: 0, bend, tilt}).invert()), f.way);
  return {lift, side, roll, elbow, turn, bend, tilt};
}
/* what an arm holds now, in the same numbers. Also for a moment of a recording */
export function readArm(r: Rig, s: Side): ArmPose {
  const {b} = r, S = b["shoulder" + s].quaternion, p = {...read(frame(r, s), s, S.clone().multiply(b["arm" + s].quaternion), b["fore" + s].quaternion, b["hand" + s].quaternion), shrug: 0};
  const own = risen(p.lift); p.shrug = ((s === "L" ? 1 : -1) * about(S, FRONT) - own) / left(own); return p;
}
