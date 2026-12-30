/* Recorded human motion laid on our skeleton (tools/avatar/motion.py). Everything in the body moves together in it, as it did for the person who was
   recorded: the hips and the back carry the arm, the shoulder lifts with it, the other arm answers. One file of numbers for each clip in clips/. */
import {Quaternion, Vector3} from "three";
import type {Rig, Side} from "./rig";
import {fingers} from "./hands";
import {FACE, type Mood} from "./face";

/* n keys, fps a second, j = the joints in order. d = the channels one after the other, each as differences to the key before (16 bits): three numbers for each joint's turn,
   the hips' way, g: index, grip and thumb of each hand (g = 2: its middle and little finger too, else they go with grip), f: each foot's way from where it stood, and its turn. loop: the last key goes on into the first.
   Of a run, which goes on the spot: way = how far that person got at each key (m; one number for a whole round), on = where in the round of running a start ends or a stop begins (0..1).
   yaw = how far that person has turned round (degrees, + = to the left), which is not in the joints, so that it can be made to fit the road. round = between these two keys lie two steps that can be left
   out or walked again, because the body is the same at both, and its own mirror image halfway.
   e = the face of the same person: for each of FACE one byte for each key (hundredths; the turn of the eyes in 250ths of a radian), b = when that person blinked (seconds) */
export type Clip = {n: number; fps: number; j: string; g?: number; f?: number; loop?: number; way?: number[]; yaw?: number[]; round?: [number, number]; on?: number; b?: number[]; e?: string; d: string};
type Open = {names: string[]; turn: Float32Array[]; way: Float32Array; grip: Float32Array[]; foot: {way: Float32Array; turn: Float32Array}[]};
const opened = new WeakMap<Clip, Open>(), perHand = (c: Clip) => c.g === 2 ? 5 : 3;

function open(c: Clip): Open {
  const have = opened.get(c); if (have) return have;
  const s = atob(c.d), raw = new Uint8Array(s.length); for (let i = 0; i < raw.length; i++) raw[i] = s.charCodeAt(i);
  const all = new Int16Array(raw.buffer), names = c.j.split(" "), n = c.n; let at = 0;
  const vec = (k: number, w = 3) => { const v = new Float32Array(n * w); for (let a = 0; a < w; a++, at += n) for (let i = 0, q = 0; i < n; i++) { q = (q + all[at + i]) << 16 >> 16; v[i * w + a] = q / k; } return v; };
  /* only x, y, z of a turn are kept; the fourth number follows from them, with the sign that goes on from the key before */
  const quat = () => { const v = vec(32767), q = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const x = v[i * 3], y = v[i * 3 + 1], z = v[i * 3 + 2], w = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)), s = i && q[i * 4 - 4] * x + q[i * 4 - 3] * y + q[i * 4 - 2] * z + q[i * 4 - 1] * w < 0 ? -1 : 1; q.set([x * s, y * s, z * s, w * s], i * 4); } return q; };
  const o: Open = {names, turn: names.map(quat), way: vec(20000), grip: c.g ? [vec(10000, perHand(c)), vec(10000, perHand(c))] : [], foot: c.f ? [0, 1].map(() => ({way: vec(20000), turn: quat()})) : []};
  opened.set(c, o); return o;
}
/* the face of a clip at t seconds, or null when none was recorded */
const faces = new WeakMap<Clip, Int8Array>(), now = new Float32Array(FACE.length);
export function feel(c: Clip, t: number): Mood | null {
  if (!c.e) return null; let v = faces.get(c); if (!v) { const s = atob(c.e); v = new Int8Array(s.length); for (let i = 0; i < v.length; i++) v[i] = s.charCodeAt(i); faces.set(c, v); }
  const {n} = c, [i, u, loop] = when(c, t), p = (k: number, j: number) => v![k * n + (loop ? (j + n) % n : Math.max(0, Math.min(n - 1, j)))];
  for (let k = 0; k < now.length; k++) { const a = p(k, i - 1), b = p(k, i), d = p(k, i + 1), e = p(k, i + 2); now[k] = (b + .5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a)))) / (k < now.length - 2 ? 100 : 250); } return now;
}
/* a soft curve through the keys (Catmull-Rom), so that a joint never changes its speed with a jerk */
const mix = new Float32Array(5);
function at(v: Float32Array, k: number, n: number, i: number, u: number, loop: boolean, joins = false) {
  const p = (j: number) => (loop ? (j + n) % n : Math.max(0, Math.min(n - 1, j))) * k, a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
  /* round a loop's seam the same turn can come back with the opposite signs */
  const sg = (x: number, y: number) => { if (k !== 4 || !loop) return 1; let s = 0; for (let r = 0; r < 4; r++) s += v[x + r] * v[y + r]; return s < 0 ? -1 : 1; }, sa = sg(b, a), sc = sg(b, c), sd = sc * sg(c, d);
  /* what `joins` a run (start, stop) does not come to rest where the recording begins or ends */
  for (let r = 0; r < k; r++) { const B = v[b + r], C = v[c + r] * sc, A = joins && !i ? 2 * B - C : v[a + r] * sa, D = joins && i === n - 2 ? 2 * C - B : v[d + r] * sd; mix[r] = B + .5 * u * (C - A + u * (2 * A - 5 * B + 4 * C - D + u * (3 * (B - C) + D - A))); }
  return mix;
}
/* which two keys t lies between, and how far */
function when(c: Clip, t: number): [number, number, boolean] { const {n} = c, loop = !!c.loop, x = loop ? ((t * c.fps) % n + n) % n : Math.max(0, Math.min(n - 1, t * c.fps)), i = Math.min(Math.floor(x), loop ? n - 1 : Math.max(0, n - 2)); return [i, x - i, loop]; }
const q = new Quaternion(), way = new Vector3(), OUT = new Vector3(0, 0, 1);
export const lasts = (c: Clip) => (c.loop ? c.n : c.n - 1) / c.fps;
/* the clip at t seconds, on the joints; twin = its mirror image */
const other = (name: string) => name.replace(/[LR]$/, s => s === "L" ? "R" : "L");
export function play(r: Rig, c: Clip, t: number, twin = false) {
  const o = open(c), {n} = c, [i, u, loop] = when(c, t), k = twin ? -1 : 1, joins = c.on !== undefined;
  o.names.forEach((name, j) => { const m = at(o.turn[j], 4, n, i, u, loop, joins); r.b[twin ? other(name) : name].quaternion.set(m[0], m[1] * k, m[2] * k, m[3]).normalize(); });
  const w = at(o.way, 3, n, i, u, loop, joins); r.b.hips.position.copy(r.rest.hips).add(way.set(w[0] * k, w[1], w[2]));
  (["L", "R"] as Side[]).forEach((from, a) => {
    const side = twin ? other(from) as Side : from;
    if (o.grip[a]) { const w = perHand(c), m = at(o.grip[a], w, n, i, u, loop); fingers(r, side, {index: m[0], grip: m[1], thumb: m[2], ...(w > 3 && {middle: m[3], little: m[4]})}); }
    if (o.foot[a]) { const f = r.foot[side], p = at(o.foot[a].way, 3, n, i, u, loop); f.way.set(p[0] * k, p[1], p[2]); const m = at(o.foot[a].turn, 4, n, i, u, loop); f.turn.set(m[0], m[1] * k, m[2] * k, m[3]).normalize(); }
    /* a wider body or a bag under the arm holds a hanging arm out; an arm that is raised is not in its way */
    const s = side === "L" ? 1 : -1, b = r.b["arm" + side].quaternion, down = -way.copy(r.rest["fore" + side]).sub(r.rest["arm" + side]).normalize().applyQuaternion(b).y, hang = Math.max(0, Math.min(1, (down - .55) / .35));
    if (hang) b.premultiply(q.setFromAxisAngle(OUT, s * r.out(side) * hang));
  });
}
/* a clip of small changes, added to what the joints hold already (breathing) */
export function add(r: Rig, c: Clip, t: number) {
  const o = open(c), {n} = c, [i, u, loop] = when(c, t);
  o.names.forEach((name, j) => { const m = at(o.turn[j], 4, n, i, u, loop); r.b[name].quaternion.premultiply(q.set(m[0], m[1], m[2], m[3]).normalize()); });
  const w = at(o.way, 3, n, i, u, loop); r.b.hips.position.add(way.set(w[0], w[1], w[2]));
}
