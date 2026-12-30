/* A hand brought to a place: the palm or a fingertip on the cheek, the chin, the heart, the strap of a bag. `reach` finds the pose of the arm (the plain numbers of arm.ts) that puts it there, with the elbow where a
   person would have it, and `checkHands` says where a hand has gone into the face, the hair or the clothes.
   A place is not a point in the air: it is looked up on the figure as it is now, its own face, build, hair and clothes, so the same words fit everybody. Numbers with a direction count + to the arm's own side, + up and
   + to the front, along the head (or the chest) however that is turned, so left and right are written alike */
import {Matrix4, Quaternion, Vector3, type BufferGeometry} from "three";
import {FINGER_LIMITS, LIMITS, armTurns, highest, setArm, setHand, within, type ArmPose, type HandShape, type Shape} from "./arm";
import type {Rig, Side} from "./rig";

export type V3 = [number, number, number];
/* where on the figure. az = round the head or the chest from the front (0) to the arm's own side (90) and the back (180), el = up and down from the middle of the head, y = how high on the body (in the stance of the file).
   `over` = on top of the hair, the hat and the head covering too, or on the skin. gap = how far off it the hand stays by itself,
   point = where the fingers go there by themselves, when nothing else is said */
type Where = {on: "head"; az: number; el: number; over?: boolean; gap?: number; point?: V3} | {on: "body"; az: number; y: number; gap?: number; point?: V3};
export const PLACES = {
  cheek: {on: "head", az: 46, el: -30, point: [.45, .8, -.4]}, underJaw: {on: "head", az: 33, el: -51, gap: .012, point: [.35, .9, -.1]}, chin: {on: "head", az: 6, el: -52}, lips: {on: "head", az: 0, el: -37}, mouth: {on: "head", az: 12, el: -36}, nose: {on: "head", az: 0, el: -14},
  temple: {on: "head", az: 58, el: 14}, forehead: {on: "head", az: 24, el: 24, point: [-1, .25, 0]}, ear: {on: "head", az: 96, el: -8, over: true}, crown: {on: "head", az: 80, el: 36, over: true, point: [-.8, .2, .2]},
  besideHead: {on: "head", az: 74, el: -22, over: true, gap: .05, point: [0, 1, 0]}, behindHead: {on: "head", az: 150, el: -8, over: true, point: [-1, .3, 0]},
  heart: {on: "body", az: -14, y: 1.06, point: [-.9, .35, 0]}, chest: {on: "body", az: 14, y: 1.05, gap: .004}, belly: {on: "body", az: 10, y: .90}, shoulder: {on: "body", az: -48, y: 1.13, gap: .008, point: [-.85, .45, -.1]}, strap: {on: "body", az: 38, y: 1.07, point: [-.6, .75, 0]}, hip: {on: "body", az: 78, y: .87, point: [-.35, -.35, .85]},
  chestFront: {on: "body", az: 10, y: 1.05, gap: .10}, shoulderFront: {on: "body", az: 46, y: 1.14, gap: .20},
} satisfies Record<string, Where>;
export type Place = keyof typeof PLACES;
/* what of the hand gets there: the hollow of the palm, the pad or the very tip of a finger, the back of the folded fingers (a chin on a fist), or just the wrist */
export type Part = "palm" | "knuckles" | "wrist" | `${"index" | "middle" | "ring" | "little" | "thumb"}${"" | "Tip"}`;
export type Touch = {
  /* a place, or a point from the joint of the head (at the neck), in metres */
  at: Place | V3; by?: Part;
  /* metres off the surface, and to the side, up and to the front of the place */
  gap?: number; off?: V3;
  /* where the fingers go and where the palm looks. Left out: what is easiest, with the palm (or the pad of the finger) on the surface */
  point?: V3; palm?: V3;
  /* 0 = the elbow hangs down, .5 straight out from the shoulder, 1 up beside the head. Left out: as low as the rest allows */
  elbow?: number; hand?: HandShape | Shape;
};
/* pose = what the arm holds then, miss = how many metres are left to the place, over = in words what could not be done */
export type Reached = {pose: ArmPose; miss: number; over: string[]};

const RAD = Math.PI / 180, held = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), DEG = (v: number) => v / RAD;
/* ---- the surface of the figure, seen from the middle of the head or of the body: how far out it is in each direction ---- */
const COLS = 180, ROWS = 90, TOP = 1.34, LOW = .66;
type Shell = {ball: boolean; c: Vector3; r: Float32Array; what: Uint8Array};
const angle = (x: number, z: number) => Math.atan2(x, z) / Math.PI / 2 * COLS, cell = (s: Shell, x: number, y: number, z: number, d: number) => s.ball ? [angle(x, z), (Math.asin(held(y / (d || 1), -1, 1)) / Math.PI + .5) * (ROWS - 1)] : [angle(x, z), (y - LOW) / (TOP - LOW) * (ROWS - 1)];
const q = new Vector3();
function add(s: Shell, g: BufferGeometry, what: number, mine: (i: number) => boolean) {
  const p = g.getAttribute("position").array, t = g.index!.array, step = .0035;
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, c] = [t[i], t[i + 1], t[i + 2]]; if (!mine(a) || !mine(b) || !mine(c)) continue;
    const long = Math.max(Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]), Math.hypot(p[a * 3] - p[c * 3], p[a * 3 + 1] - p[c * 3 + 1], p[a * 3 + 2] - p[c * 3 + 2]), Math.hypot(p[c * 3] - p[b * 3], p[c * 3 + 1] - p[b * 3 + 1], p[c * 3 + 2] - p[b * 3 + 2])), n = Math.max(1, Math.min(24, Math.ceil(long / step)));
    for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
      const k = u / n, l = v / n, m = 1 - k - l, [x, y, z] = [0, 1, 2].map(e => p[a * 3 + e] * m + p[b * 3 + e] * k + p[c * 3 + e] * l - s.c.getComponent(e)), d = s.ball ? Math.hypot(x, y, z) : Math.hypot(x, z), [i0, j0] = cell(s, x, s.ball ? y : y + s.c.y, z, d), j = Math.round(j0); if (j < 0 || j >= ROWS) continue;
      const o = j * COLS + (Math.round(i0) + COLS) % COLS; if (d > s.r[o]) { s.r[o] = d; s.what[o] = what; }
    }
  }
}
/* a direction nothing was found in takes the middle of its neighbours */
function close(s: Shell) { for (let k = 0; k < 6; k++) { const r = s.r.slice(); for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) if (!r[j * COLS + i]) { let n = 0, d = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const e = j + b, o = e * COLS + (i + a + COLS) % COLS; if (e >= 0 && e < ROWS && r[o]) { n++; d += r[o]; s.what[j * COLS + i] = s.what[o]; } } if (n) s.r[j * COLS + i] = d / n; } } }
const far = (s: Shell, i0: number, j0: number) => { const j = held(j0, 0, ROWS - 1.001), a = Math.floor(i0), b = Math.floor(j), u = i0 - a, v = j - b, R = (i: number, j: number) => s.r[j * COLS + (i % COLS + COLS) % COLS]; return (R(a, b) * (1 - u) + R(a + 1, b) * u) * (1 - v) + (R(a, b + 1) * (1 - u) + R(a + 1, b + 1) * u) * v; };
/* how deep a point (in the stance) lies under the surface, in metres; below 0 it is outside */
function deep(s: Shell, p: Vector3) { const x = p.x - s.c.x, y = p.y - s.c.y, z = p.z - s.c.z, d = s.ball ? Math.hypot(x, y, z) : Math.hypot(x, z); if (!s.ball && (p.y < LOW || p.y > TOP)) return -1; const [i, j] = cell(s, x, s.ball ? y : p.y, z, d); return far(s, i, j) - d; }
/* what lies outermost there (a number of WHAT) */
const outer = (s: Shell, p: Vector3) => { const x = p.x - s.c.x, y = p.y - s.c.y, z = p.z - s.c.z, [i, j] = cell(s, x, s.ball ? y : p.y, z, s.ball ? Math.hypot(x, y, z) : 1); return s.what[held(Math.round(j), 0, ROWS - 1) * COLS + (Math.round(i) + COLS) % COLS]; };
function onto(s: Shell, i: number, j: number, out: Vector3) { const a = i / COLS * Math.PI * 2, r = far(s, i, j); if (!s.ball) return out.set(s.c.x + Math.sin(a) * r, LOW + j / (ROWS - 1) * (TOP - LOW), s.c.z + Math.cos(a) * r); const e = (j / (ROWS - 1) - .5) * Math.PI; return out.set(s.c.x + Math.sin(a) * Math.cos(e) * r, s.c.y + Math.sin(e) * r, s.c.z + Math.cos(a) * Math.cos(e) * r); }

/* what a hand can meet: the face, everything on the head, everything on the body; and the parts of the hand itself */
type Spot = {bone: string; at: Vector3; out: Vector3};
type Shells = {key: string; face: Shell; head: Shell; body: Shell; parts: Record<string, Spot>};
const known = new WeakMap<Rig["rest"], Shells>(), CLOTH = 3, WHAT = ["", "the face", "the hair", "the hat or the head covering", "the clothes", "the bag", "the neck"];
const kindOf = (n: string) => n === "skin" ? 1 : /^(hair|tie|beard)-/.test(n) ? 2 : /^(cap|hat|cover)-/.test(n) ? 3 : /^(top|dress|bot|suit)-/.test(n) ? 4 : /^bag-/.test(n) ? 5 : 0;
/* the joint that has most of each point */
function owner(g: BufferGeometry, names: string[]) { const si = g.getAttribute("skinIndex")?.array, sw = g.getAttribute("skinWeight")?.array; if (!si || !sw) return () => "head"; return (i: number) => { let b = 0, w = -1; for (let k = i * 4; k < i * 4 + 4; k++) if (sw[k] > w) { w = sw[k]; b = si[k]; } return names[b]; }; }
function shells(r: Rig): Shells {
  const worn = r.worn!(), key = Object.entries(worn).map(([n, g]) => n + (g.getAttribute("position") as {version?: number}).version).join(), was = known.get(r.rest); if (was?.key === key) return was;
  const names = Object.keys(r.b), H = r.rest.head, make = (ball: boolean): Shell => ({ball, c: ball ? new Vector3(0, H.y + .205, H.z + .026) : new Vector3(0, 0, r.rest.chest.z), r: new Float32Array(COLS * ROWS), what: new Uint8Array(COLS * ROWS)}), face = make(true), head = make(true), body = make(false), parts: Record<string, Spot> = {};
  for (const [n, g] of Object.entries(worn)) {
    const what = kindOf(n); if (!what) continue; const own = owner(g, names), up = (i: number) => own(i) === "head", trunk = (i: number) => /^(hips|spine|chest|neck|leg|shoulder)/.test(own(i));
    if (what === 1) { add(face, g, 1, up); handParts(r, g, own, parts); } if (what < 4) add(head, g, what, up); if (what === 1) add(body, g, 6, trunk); if (what > 2) add(body, g, what, trunk);
  }
  for (const s of [face, head, body]) close(s); const all = {key, face, head, body, parts}; known.set(r.rest, all); return all;
}
/* the places on a hand, measured on its skin. at and out are in the stance, and go with their joint */
const FINGER = {index: "index", middle: "middle", ring: "grip", little: "little"} as const;
function handParts(r: Rig, g: BufferGeometry, own: (i: number) => string, parts: Record<string, Spot>) {
  const p = g.getAttribute("position"), of: Record<string, Vector3[]> = {}; for (let i = 0; i < p.count; i++) { const n = own(i); if (/^(hand|index|middle|grip|little|thumb)/.test(n)) (of[n] ||= []).push(new Vector3().fromBufferAttribute(p, i)); }
  for (const s of ["L", "R"] as Side[]) {
    const inn = new Vector3(s === "L" ? -1 : 1, 0, 0), R = (n: string) => r.rest[n + s], most = (n: string, d: Vector3, near: Vector3, wide: number) => { let m = 0; for (const v of of[n + s] || []) { q.copy(v).sub(near); const k = q.dot(d); if (q.addScaledVector(d, -k).length() < wide) m = Math.max(m, k); } return m; }, put = (n: string, bone: string, at: Vector3, out: Vector3, thick: number) => { parts[n + s] = {bone: bone + s, at: at.clone().addScaledVector(out, thick), out: out.clone()}; };
    for (const [n, f] of [...Object.entries(FINGER), ["thumb", "thumb"]]) {
      const end = n === "thumb" ? "thumbTip" : f + "End", from = n === "thumb" ? "thumb" : f + "Tip", e = R(end); if (!e) continue; const d = e.clone().sub(R(from)).normalize(), side = n === "thumb" ? R("middle").clone().sub(R("thumb")).normalize() : inn, pad = side.clone().addScaledVector(d, -side.dot(d)).normalize();
      const long = most(end, d, e, .02), mid = e.clone().addScaledVector(d, long * .5); put(n, end, mid, pad, most(end, pad, mid, .004)); put(n + "Tip", end, e, d, long);
    }
    const h = R("hand"), m = R("middle"), w = m.clone().sub(h), palm = inn.clone().addScaledVector(w, -inn.dot(w) / w.lengthSq()).normalize(), mid = h.clone().addScaledVector(w, .60).lerp(h.clone().addScaledVector(R("grip").clone().sub(h), .60), .5); put("palm", "hand", mid, palm, most("hand", palm, mid, .012));
    const a = m.clone().lerp(R("middleTip"), .55), back = palm.clone().negate(); put("knuckles", "middle", a, back, most("middle", back, a, .006)); parts["wrist" + s] = {bone: "hand" + s, at: h.clone(), out: palm.clone()};
  }
}

/* ---- where things are now, in the figure's own space ---- */
type Frame = {p: Vector3; q: Quaternion; k: number};
function frameOf(r: Rig, n: string): Frame { const f: Frame = {p: new Vector3(), q: new Quaternion(), k: n === "head" ? r.skull ?? 1 : 1}, chain: string[] = []; for (let o = r.b[n] as {name: string; parent: unknown} | null; o && r.b[o.name] === o; o = o.parent as typeof o) chain.unshift(o.name); for (const c of chain) { f.p.add(q.copy(r.b[c].position).applyQuaternion(f.q)); f.q.multiply(r.b[c].quaternion); } return f; }
const now = (f: Frame, rest: Vector3, v: Vector3, out: Vector3) => out.copy(v).sub(rest).multiplyScalar(f.k).applyQuaternion(f.q).add(f.p), back = (f: Frame, i: Quaternion, rest: Vector3, v: Vector3, out: Vector3) => out.copy(v).sub(f.p).applyQuaternion(i).multiplyScalar(1 / f.k).add(rest);
/* a place on the figure as it is now: the point, the way out of the surface, and the joint it goes with */
export function placeOf(r: Rig, side: Side, at: Place): Spot & {gap: number} {
  const S = shells(r), w: Where = PLACES[at], k = side === "L" ? 1 : -1, s = w.on === "body" ? S.body : w.over ? S.head : S.face, i = k * w.az / 360 * COLS, j = w.on === "body" ? (w.y - LOW) / (TOP - LOW) * (ROWS - 1) : (w.el / 180 + .5) * (ROWS - 1), P = onto(s, i, j, new Vector3()), D = w.on === "body" ? 7 : 2.5;
  const out = onto(s, i, j + D, new Vector3()).sub(onto(s, i, j - D, new Vector3())).cross(onto(s, i + D, j, new Vector3()).sub(onto(s, i - D, j, new Vector3()))).normalize(); if (out.dot(q.copy(P).sub(s.c).setY(s.ball ? P.y - s.c.y : 0)) < 0) out.negate();
  /* hair is pushed aside by a hand, a head covering is not: there the place is on the cloth, which gives way a little */
  if (s === S.face && outer(S.head, P) === CLOTH) P.lerp(onto(S.head, i, j, new Vector3()), .6);
  return {bone: w.on === "head" ? "head" : w.y > .98 ? "chest" : "hips", at: P, out, gap: w.gap || 0};
}

/* ---- the arm ---- */
const NAMES = ["lift", "side", "roll", "elbow", "turn", "bend", "tilt", "shrug"] as const;
/* the pose an arm takes by itself, and how far from it each joint goes before it is felt */
const EASY: ArmPose = {lift: 25, side: 55, roll: 5, elbow: 60, turn: 5, bend: -4, tilt: -2, shrug: 0}, FELT: ArmPose = {lift: 110, side: 110, roll: 60, elbow: 130, turn: 75, bend: 38, tilt: 16, shrug: 14};
/* an upper arm across the body is felt sooner than one to the back */
const ACROSS = 34;
const STARTS: Partial<ArmPose>[] = [{lift: 40, side: 40, elbow: 110}, {lift: 75, side: 85, elbow: 120}, {lift: 60, side: -15, elbow: 110}, {lift: 120, side: 80, elbow: 100}, {lift: 35, side: 20, elbow: 135}];
/* the points of a hand and a forearm that must stay outside, with half their thickness: [joint, the next joint, how far on the way to it, metres] */
const BODY: [string, string, number, number][] = [["indexEnd", "", 0, .006], ["middleEnd", "", 0, .006], ["gripEnd", "", 0, .006], ["littleEnd", "", 0, .005], ["thumbTip", "", 0, .007], ["indexTip", "", 0, .007], ["middleTip", "", 0, .007], ["gripTip", "", 0, .007], ["littleTip", "", 0, .006], ["index", "", 0, .008], ["little", "", 0, .008], ["hand", "middle", .5, .012], ["hand", "", 0, .018], ["fore", "hand", .55, .024], ["fore", "", 0, .028]];
type Arm = {hand: Vector3; q: Quaternion; elbow: Vector3; shoulder: Vector3; fq: Quaternion};
/* where the elbow, the wrist and the turn of the hand are for a pose. pp, pq = the chest */
function follow(r: Rig, s: Side, p: ArmPose, c: Frame, o: Arm) {
  const t = armTurns(r, s, p), Q = o.fq.copy(c.q); o.shoulder.copy(r.b["shoulder" + s].position).applyQuaternion(Q).add(c.p); Q.multiply(t.shoulder); o.shoulder.add(q.copy(r.b["arm" + s].position).applyQuaternion(Q)); Q.multiply(t.arm);
  o.elbow.copy(r.b["fore" + s].position).applyQuaternion(Q).add(o.shoulder); Q.multiply(t.fore); o.hand.copy(r.b["hand" + s].position).applyQuaternion(Q).add(o.elbow); o.q.copy(Q).multiply(t.hand); return o;
}
/* a joint of a finger as the hand holds it now, seen from the wrist */
function inHand(r: Rig, s: Side, n: string): Frame { const f: Frame = {p: new Vector3(), q: new Quaternion(), k: 1}, chain: string[] = []; for (let o: {name: string; parent: unknown} = r.b[n]; o.name !== "hand" + s; o = o.parent as typeof o) chain.unshift(o.name); for (const c of chain) { f.p.add(q.copy(r.b[c].position).applyQuaternion(f.q)); f.q.multiply(r.b[c].quaternion); } return f; }
/* solves A x = b (A as rows, n by n, symmetric) */
function solve(A: number[][], b: number[]) { const n = b.length; for (let i = 0; i < n; i++) { const d = A[i][i] || 1e-9; for (let j = i + 1; j < n; j++) { const k = A[j][i] / d; if (!k) continue; for (let c = i; c < n; c++) A[j][c] -= k * A[i][c]; b[j] -= k * b[i]; } } for (let i = n - 1; i >= 0; i--) { for (let c = i + 1; c < n; c++) b[i] -= A[i][c] * b[c]; b[i] /= A[i][i] || 1e-9; } return b; }

type Kept = {key: string; got: Reached}; const kept = new WeakMap<Touch, Partial<Record<Side, Kept>>>();
/* brings the hand there and puts the pose on the arm. The rest of the body, the head first of all, must hold its pose already.
   What it does: of all poses within LIMITS it takes the one that costs least, where a millimetre beside the place costs much, a hand turned another way less, and a joint far from its ease a little */
export function reach(r: Rig, side: Side, t: Touch): Reached {
  const over: string[] = []; setHand(r, side, t.hand ?? (t.by && /index/.test(t.by) ? "point" : "relaxed"), over);
  const chest = frameOf(r, "chest"), head = frameOf(r, "head"), key = [chest, head].map(f => [...f.p.toArray(), ...f.q.toArray(), f.k].map(v => v.toFixed(4))).join() + shells(r).key, old = kept.get(t)?.[side]; if (old?.key === key) { setArm(r, side, old.got.pose); return old.got; }
  const S = shells(r), k = side === "L" ? 1 : -1, by = t.by || (typeof t.at === "string" ? "palm" : "wrist"), part = S.parts[by + side]; if (!part) throw new Error(`no such part of a hand: ${by}`);
  /* the place, now */
  const spot = typeof t.at === "string" ? placeOf(r, side, t.at) : null, on = spot?.bone === "chest" ? chest : spot?.bone === "hips" ? frameOf(r, "hips") : head, turned = (v: V3) => new Vector3(k * v[0], v[1], v[2]).applyQuaternion(on.q), out = spot ? spot.out.clone().applyQuaternion(on.q) : null, goal = new Vector3();
  if (spot) now(on, r.rest[spot.bone], spot.at, goal).addScaledVector(out!, t.gap ?? spot.gap); else goal.set(k * (t.at as V3)[0], (t.at as V3)[1], (t.at as V3)[2]).applyQuaternion(head.q).add(head.p); if (t.off) goal.add(turned(t.off));
  /* the part of the hand, seen from the wrist, and the hand's own directions */
  const f = part.bone === "hand" + side ? {p: new Vector3(), q: new Quaternion(), k: 1} : inHand(r, side, part.bone), tip = part.at.clone().sub(r.rest[part.bone]).applyQuaternion(f.q).add(f.p), face = part.out.clone().applyQuaternion(f.q), w = r.rest["middle" + side].clone().sub(r.rest["hand" + side]).normalize(), flat = S.parts["palm" + side].out;
  const by_ = spot && !t.point && (by === "palm" || by === "wrist") && (PLACES[t.at as Place] as Where).point, point = (t.point || by_) && turned((t.point || by_) as V3).normalize(), soft = by_ ? .6 : .10, palm = t.palm && turned(t.palm).normalize(), hi = chest.q.clone().invert(), headI = head.q.clone().invert(), upper = r.rest["fore" + side].distanceTo(r.rest["arm" + side]);
  /* the fingers never point where the palm looks: what of `point` goes that way is left out */
  if (point && palm) point.addScaledVector(palm, -point.dot(palm)).normalize();
  const skin = BODY.filter(([a]) => r.b[a + side]).map(([a, b, u, thick]) => { const v = new Vector3(); if (a !== "fore" && a !== "hand") v.copy(inHand(r, side, a + side).p); else if (a === "hand" && b) v.copy(r.b[b + side].position).multiplyScalar(u); return {a, u, thick, v}; });
  const o: Arm = {hand: new Vector3(), q: new Quaternion(), elbow: new Vector3(), shoulder: new Vector3(), fq: new Quaternion()}, v = new Vector3(), e = new Vector3(), b_ = new Vector3(), away = typeof t.gap === "number" || spot?.gap ? 1 : .35;
  /* to a place no higher than the chin nobody lifts the elbow over the shoulder */
  const low = goal.y < head.p.y + .03;
  const cost = (x: number[]): number[] => {
    const p = Object.fromEntries(NAMES.map((n, i) => [n, x[i]])) as ArmPose, c: number[] = [], vec = (a: Vector3, b: Vector3, m: number) => c.push((a.x - b.x) / m, (a.y - b.y) / m, (a.z - b.z) / m); follow(r, side, p, chest, o);
    vec(v.copy(tip).applyQuaternion(o.q).add(o.hand), goal, .0015);
    if (point) vec(v.copy(w).applyQuaternion(o.q), point, soft); if (palm) vec(v.copy(flat).applyQuaternion(o.q), palm, .10); if (out && !palm && by !== "wrist") vec(v.copy(face).applyQuaternion(o.q), e.copy(out).negate(), away);
    NAMES.forEach((n, i) => { const [a, b] = n === "lift" ? [0, highest(p.side)] : LIMITS[n], u = (x[i] - EASY[n]) / (n === "side" && x[i] < EASY.side ? ACROSS : FELT[n]), m = Math.abs(x[i] - (a + b) / 2) / ((b - a) / 2); c.push(.30 * u * (n === "side" ? Math.min(1, p.lift / 40) : 1), n === "elbow" || n === "lift" ? 0 : Math.max(0, m - .8) * 1.5); });
    const h = (o.elbow.y - o.shoulder.y) / upper; c.push(t.elbow === undefined ? .9 * Math.max(0, h + .75) + (low ? 3 * Math.max(0, h - .1) : 0) : 4 * (h - Math.sin((t.elbow * 170 - 85) * RAD)));
    for (const b of skin) { if (b.a === "fore") v.copy(o.elbow).lerp(o.hand, b.u); else v.copy(b.v).applyQuaternion(o.q).add(o.hand);
      const d = deep(S.face, back(head, headI, r.rest.head, v, e)) + b.thick, g = deep(S.head, e) + b.thick, f = deep(S.body, back(chest, hi, r.rest.chest, v, b_)) + b.thick; c.push(Math.max(0, d) / .003, Math.max(0, g) / (g > 0 && outer(S.head, e) === CLOTH ? .014 : .05), Math.max(0, f) / (f > 0 && outer(S.body, b_) === CLOTH ? .014 : .006)); }
    return c;
  };
  const sum = (c: number[]) => { let s = 0; for (const v of c) s += v * v; return s; }, fit = (x: number[]) => { x[1] = held(x[1], ...LIMITS.side); NAMES.forEach((n, i) => { x[i] = held(x[i], ...(n === "lift" ? [0, highest(x[1])] as [number, number] : LIMITS[n])); }); return x; };
  /* a few steps from each start, and then the best three to the end */
  type Try = {x: number[]; c: number[]; s: number; damp: number; done: boolean};
  const step = (o: Try) => {
    const {x, c} = o, J = NAMES.map((n, i) => { const y = x.slice(), top = n === "lift" ? highest(x[1]) : LIMITS[n][1], h = x[i] + .2 > top ? -.2 : .2; y[i] += h; return cost(y).map((v, m) => (v - c[m]) / h); });
    const g = J.map(a => { let s = 0; for (let m = 0; m < c.length; m++) s += a[m] * c[m]; return s; }), free = NAMES.map((n, i) => { const [a, b] = n === "lift" ? [0, highest(x[1])] : LIMITS[n]; return !(x[i] <= a + 1e-6 && g[i] > 0 || x[i] >= b - 1e-6 && g[i] < 0); });
    const A = J.map((a, i) => J.map((b, j) => { if (!free[i] || !free[j]) return i === j ? 1 : 0; let s = 0; for (let m = 0; m < c.length; m++) s += a[m] * b[m]; return s; }));
    for (; o.damp < 1e7; o.damp *= 4) { const d = solve(A.map((a, i) => a.map((v, j) => i === j ? v * (1 + o.damp * .01) + o.damp * 1e-4 : v)), g.map((v, i) => free[i] ? -v : 0)), y = fit(x.map((v, i) => v + held(d[i], -25, 25))), e = cost(y), s = sum(e); if (s < o.s) { o.done = o.s - s < 1e-4 * o.s; o.x = y; o.c = e; o.s = s; o.damp = Math.max(1e-3, o.damp / 5); return; } } o.done = true;
  };
  let all = STARTS.map((start): Try => { const x = fit(NAMES.map(n => start[n] ?? EASY[n])), c = cost(x); return {x, c, s: sum(c), damp: 1, done: false}; });
  for (const many of [10, 40]) { for (const o of all) for (let i = 0; i < many && !o.done; i++) step(o); all = all.sort((a, b) => a.s - b.s).slice(0, 3); }
  const best = all[0].x;
  const pose = within(Object.fromEntries(NAMES.map((n, i) => [n, best[i]]))), at = follow(r, side, pose, chest, o), miss = v.copy(tip).applyQuaternion(at.q).add(at.hand).distanceTo(goal), says = typeof t.at === "string" ? t.at : t.at.join(" ");
  if (miss > .004) over.push(`${by}: ${(miss * 100).toFixed(1)} cm left to ${says}`);
  for (const [n, a, b] of [["the fingers point", w, t.point && point], ["the palm looks", flat, palm]] as const) if (b) { const d = DEG(v.copy(a).applyQuaternion(at.q).angleTo(b)); if (d > 15) over.push(`${n} ${Math.round(d)} degrees beside what was asked`); }
  if (t.elbow !== undefined) { const h = (at.elbow.y - at.shoulder.y) / upper, w = Math.sin((t.elbow * 170 - 85) * RAD); if (Math.abs(h - w) > .3) over.push(`the elbow ends ${h > w ? "higher" : "lower"} than asked, or the hand would not get there turned like this`); }
  const got = {pose, miss, over}; kept.set(t, {...kept.get(t), [side]: {key, got}}); setArm(r, side, pose); return got;
}

/* what the hands (and the forearms) have gone into, as they are held now: in words, with how deep in millimetres. Empty when nothing is wrong. A fingertip may lie 3 mm in the face, for skin gives way, in the hair 2 cm, and between the folds of a head covering 3.5 cm */
export function checkHands(r: Rig, sides: Side[] = ["L", "R"]): string[] {
  const S = shells(r), head = frameOf(r, "head"), chest = frameOf(r, "chest"), hi = head.q.clone().invert(), ci = chest.q.clone().invert(), v = new Vector3(), e = new Vector3(), says: string[] = [], points: Record<Side, [string, Vector3, number][]> = {L: [], R: []};
  for (const s of sides) {
    const hand = frameOf(r, "hand" + s), fore = frameOf(r, "fore" + s), most: Record<string, [number, string]> = {}, note = (what: string, mm: number, part: string) => { if (mm > (most[what]?.[0] ?? 0)) most[what] = [mm, part]; };
    for (const [a, b, u, thick] of BODY) {
      if (!r.b[a + s]) continue; if (a === "fore") v.copy(fore.p).lerp(hand.p, u); else if (b) v.copy(r.b[b + s].position).multiplyScalar(u).applyQuaternion(hand.q).add(hand.p); else v.copy(frameOf(r, a + s).p);
      const name = a === "fore" ? u ? "forearm" : "elbow" : a === "hand" ? b ? "palm" : "wrist" : a.replace("grip", "ring").replace(/Tip$/, a === "thumbTip" ? " tip" : " joint").replace("End", " tip"); if (a !== "fore") points[s].push([name, v.clone(), thick]);
      back(head, hi, r.rest.head, v, e); const d = deep(S.face, e) + thick * .8; if (d > .003) note("the face", d * 1000, name); else { const g = deep(S.head, e) + thick; if (g > (outer(S.head, e) === CLOTH ? .035 : .02)) { note(WHAT[outer(S.head, e)] || "the hair", g * 1000, name); } }
      back(chest, ci, r.rest.chest, v, e); const f = deep(S.body, e) + thick * .8; if (f > .008) note(outer(S.body, e) === CLOTH ? WHAT[CLOTH] : "the clothes", f * 1000, name);
    }
    for (const [what, [mm, part]] of Object.entries(most)) says.push(`${s === "L" ? "left" : "right"} ${part} ${Math.round(mm)} mm into ${what}`);
  }
  let into = 0, which = ""; for (const [a, p, t] of points.L) for (const [b, q, u] of points.R) { const d = t + u - p.distanceTo(q); if (d > into) { into = d; which = `left ${a} ${Math.round(d * 1000)} mm into the right hand (${b})`; } } if (into > .005) says.push(which); return says;
}
