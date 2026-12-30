/* The arms go round the body and not through it. A recording comes from one person, and on a wider build, or in a loose hoodie or a T-shirt dress, the same turns take the forearm into the belly or the hem. So after the moves
   the elbow, the forearm and the hand are held against the shape of what is worn, and what lies too deep in it is led out the shortest way, straight out of the cloth. An arm in the air is not touched, and a hand at the
   face stays there. Standing still counts as right (`beside.ts` holds the hanging arms out), so the pictures and cards stay as they are. The body's shape is a map, made once for each outfit: how far out the cloth lies,
   for each height and each direction round the trunk. The point asked about is first taken back to where it would be if the trunk stood straight.
   A hand that is led out only while it touches would start and stop with a jerk. So the whole move is gone through when it is first used in an outfit, and the way round is made soft in time: the arm makes room before it comes to
   the body, as a person's does. What is kept is two small turns for each arm and moment (`Around`), laid on the joints right after the move */
import {Quaternion, Vector3, type BufferGeometry} from "three";
import {soft, type Move, type Rig, type Side} from "./rig";
import {armOf} from "./yoke";

const LOW = .64, TOP = 1.16, ROWS = 27, COLS = 48, BACK = .024, STEP = (TOP - LOW) / (ROWS - 1), TURN = 2 * Math.PI / COLS;
/* how far outside the cloth the line through the middle of the arm has to lie (m): less than the arm is thick, for cloth gives way. SOFT = from how far off that comes on */
const ELBOW = .016, FORE = .022, HAND = .018, SOFT = .012, ROUNDS = 4;
const TRUNK = ["hips", "spine", "chest"] as const;
type Belly = {r: Float32Array; still: Record<Side, number[]>};
/* the map: tops = everything worn round the trunk, as this figure wears it, standing as it was made */
function belly(tops: BufferGeometry[]): Belly {
  let r = new Float32Array(ROWS * COLS);
  for (const g of tops) { const p = g.getAttribute("position").array, arm = armOf.get(g.getAttribute("skinWeight").array); for (let v = 0, i = 0; i < p.length; v++, i += 3) {
    const y = Math.round((p[i + 1] - LOW) / STEP); if (y < 0 || y >= ROWS || arm && arm[v] > .12) continue; const c = y * COLS + (Math.round(Math.atan2(p[i], p[i + 2] + BACK) / TURN) + COLS) % COLS, d = Math.hypot(p[i], p[i + 2] + BACK); if (d > r[c]) r[c] = d; } }
  /* a place no point fell on is as wide as those around it, and the whole is made smooth, for the arms glide along it */
  const at = (m: Float32Array, y: number, a: number) => m[Math.max(0, Math.min(ROWS - 1, y)) * COLS + (a + COLS) % COLS];
  for (let n = 0; n < 8; n++) { const q = r.slice(); for (let y = 0; y < ROWS; y++) for (let a = 0; a < COLS; a++) if (!r[y * COLS + a]) { let s = 0, k = 0; for (const [i, j] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const v = at(r, y + i, a + j); if (v) { s += v; k++; } } if (k) q[y * COLS + a] = s / k; } r = q; }
  for (let n = 0; n < 2; n++) { const q = r.slice(); for (let y = 0; y < ROWS; y++) for (let a = 0; a < COLS; a++) q[y * COLS + a] = (4 * at(r, y, a) + at(r, y - 1, a) + at(r, y + 1, a) + at(r, y, a - 1) + at(r, y, a + 1)) / 8; r = q; }
  return {r, still: {L: [0, 0, 0, 0, 0], R: [0, 0, 0, 0, 0]}};
}
const E = new Vector3(), W = new Vector3(), S = new Vector3(), e0 = new Vector3(), f0 = new Vector3(), h0 = new Vector3(), fore = new Vector3(), hand = new Vector3(), palm = new Vector3(), n = new Vector3(), p = new Vector3(), v = new Vector3(), u = new Vector3(), sum = new Vector3(), lift = new Vector3(), home = new Vector3();
const q0 = new Quaternion(), qS = new Quaternion(), qA = new Quaternion(), qF = new Quaternion(), qH = new Quaternion(), q1 = new Quaternion(), q2 = new Quaternion();
const P = TRUNK.map(() => new Vector3()), Q = TRUNK.map(() => new Quaternion()), I = TRUNK.map(() => new Quaternion());
/* where the three joints of the trunk are now, and how they are turned, in the figure's own space */
function trunk(r: Rig) { TRUNK.forEach((t, i) => { const b = r.b[t]; if (i) { P[i].copy(b.position).applyQuaternion(Q[i - 1]).add(P[i - 1]); Q[i].multiplyQuaternions(Q[i - 1], b.quaternion); } else { P[0].copy(b.position); Q[0].copy(b.quaternion); } I[i].copy(Q[i]).invert(); }); }
const part = [0, 0, 0];
/* how deep a point lies in the cloth (m; below 0 = outside), and the way out of it as `n` */
function deep(r: Rig, m: Belly, at: Vector3): number {
  /* the hips carry the hem, the chest the upper part, the back what lies between */
  v.copy(at).sub(P[1]).applyQuaternion(I[1]).add(r.rest.spine); part[0] = 1 - soft(.78, .94, v.y); part[2] = soft(.94, 1.10, v.y) * (1 - part[0]); part[1] = 1 - part[0] - part[2];
  p.set(0, 0, 0); part.forEach((k, i) => { if (k) p.addScaledVector(v.copy(at).sub(P[i]).applyQuaternion(I[i]).add(r.rest[TRUNK[i]]), k); }); if (p.y > TOP + .02 || p.y < LOW - .04) return -1;
  const y = Math.max(0, Math.min(ROWS - 1.001, (p.y - LOW) / STEP)), a = ((Math.atan2(p.x, p.z + BACK) / TURN) + COLS) % COLS, i = Math.floor(y), j = Math.floor(a), f = y - i, g = a - j, c = (y: number, a: number) => m.r[y * COLS + a % COLS];
  const lo = c(i, j) + (c(i, j + 1) - c(i, j)) * g, hi = c(i + 1, j) + (c(i + 1, j + 1) - c(i + 1, j)) * g, R = lo + (hi - lo) * f; if (!R) return -1;
  /* straight out of the cloth: a flat belly is not left along the line from the middle */
  const d = Math.max(.04, Math.hypot(p.x, p.z + BACK)), side = ((c(i, j + 1) - c(i, j)) * (1 - f) + (c(i + 1, j + 1) - c(i + 1, j)) * f) / TURN / Math.max(R, .05), t = Math.max(-1, Math.min(1, side)), k = 1 / Math.hypot(1, t), x = p.x / d, z = (p.z + BACK) / d;
  n.set(x - t * z, 0, z + t * x).multiplyScalar(k); q0.copy(Q[1]); if (part[0] > .5) q0.copy(Q[0]); else if (part[2] > .5) q0.copy(Q[2]); n.applyQuaternion(q0);
  /* above the armpit the arm belongs to the body, and below the hem of the map there is nothing to go round */
  return (R - d) * k * (1 - soft(TOP - .08, TOP, p.y)) - .06 * soft(TOP - .08, TOP, p.y);
}
/* how far to go for a depth: nothing far outside, all of it inside, and a soft way between */
const go = (d: number) => d <= -SOFT ? 0 : d >= SOFT ? d : (d + SOFT) ** 2 / (4 * SOFT);
const world = (r: Rig, s: Side) => {
  qS.copy(Q[2]).multiply(r.b["shoulder" + s].quaternion); S.copy(r.b["shoulder" + s].position).applyQuaternion(Q[2]).add(P[2]); S.add(v.copy(r.b["arm" + s].position).applyQuaternion(qS)); qA.copy(qS).multiply(r.b["arm" + s].quaternion);
  E.copy(r.b["fore" + s].position).applyQuaternion(qA).add(S); qF.copy(qA).multiply(r.b["fore" + s].quaternion); fore.copy(r.b["hand" + s].position).applyQuaternion(qF); qH.copy(qF).multiply(r.b["hand" + s].quaternion); hand.copy(r.rest["middle" + s]).sub(r.rest["hand" + s]).multiplyScalar(.9).applyQuaternion(qH);
};
const POINTS: [number, number, number][] = [[.45, 0, FORE], [.75, 0, FORE], [1, 0, HAND], [1, 1, HAND]];
/* the figure stands still, with its arms as they hang: as deep as they lie in the cloth now, they may lie there when they hang in a move */
function atEase(r: Rig, m: Belly) {
  trunk(r); for (const s of ["L", "R"] as Side[]) { world(r, s); const a = m.still[s]; a[0] = Math.max(0, deep(r, m, E) + ELBOW + SOFT); POINTS.forEach(([f, h, out], i) => { a[i + 1] = Math.max(0, deep(r, m, palm.copy(E).addScaledVector(fore, f).addScaledVector(hand, h)) + out + SOFT); }); }
}
/* the two turns that lead each arm out as the joints are now, added to `to` from i on: of the upper arm seen from the shoulder, and of the forearm seen from the upper arm (as an axis whose length is the angle). Says whether there were any */
function lead(r: Rig, m: Belly, to: Float32Array, i: number): boolean {
  let any = false; trunk(r);
  (["L", "R"] as Side[]).forEach((s, a) => {
    world(r, s); const L1 = r.b["fore" + s].position.length(), L2 = fore.length(), still = m.still[s];
    home.copy(r.rest["hand" + s]).sub(r.rest["fore" + s]).normalize(); const hung = 1 - soft(.15, .7, v.copy(fore).normalize().applyQuaternion(I[2]).angleTo(home));
    e0.copy(E).sub(S).normalize(); f0.copy(fore).normalize(); h0.copy(hand); W.copy(E).add(fore); let moved = false;
    for (let k = 0; k < ROUNDS; k++) {
      const d = go(deep(r, m, E) + ELBOW - still[0] * hung); if (d > 1e-5) { E.addScaledVector(n, d).sub(S).setLength(L1).add(S); moved = true; }
      fore.copy(W).sub(E).setLength(L2); q1.setFromUnitVectors(f0, u.copy(fore).normalize()); hand.copy(h0).applyQuaternion(q1);
      /* what lies in the middle of the forearm is lifted out at both ends, the elbow and the wrist, with as little as it takes: from the wrist alone the arm would point away from the belly instead of lying across it. The deepest place says most */
      let all = 0; sum.set(0, 0, 0); lift.set(0, 0, 0); POINTS.forEach(([f, h, out], i) => {
        const x = go(deep(r, m, palm.copy(E).addScaledVector(fore, f).addScaledVector(hand, h)) + out - still[i + 1] * hung); if (x <= 0) return;
        const w = x ** 4, k = w * x / ((1 - f) ** 2 + f ** 2) / (h ? 1.3 : 1); all += w; lift.addScaledVector(n, k * (1 - f)); sum.addScaledVector(n, k * f);
      });
      if (all > 1e-16) { W.copy(E).add(fore).addScaledVector(sum, 1 / all); E.addScaledVector(lift, 1 / all).sub(S).setLength(L1).add(S); moved = true; } else if (d <= 1e-5) break;
    }
    if (!moved) return; any = true; fore.copy(W).sub(E).setLength(L2); const o = i + a * 6;
    q1.setFromUnitVectors(e0, u.copy(E).sub(S).normalize()); put(to, o, q2.copy(qS).invert().multiply(q1).multiply(qS));
    /* the forearm has gone with the upper arm already */
    q0.setFromUnitVectors(f0, u.copy(fore).normalize()); q2.copy(q1).invert().multiply(q0); put(to, o + 3, q0.copy(qA).invert().multiply(q2).multiply(qA));
  }); return any;
}
/* a turn as an axis whose length is the angle, added to what stands there, and back */
function put(to: Float32Array, i: number, q: Quaternion) { const w = q.w < 0 ? -1 : 1, l = Math.hypot(q.x, q.y, q.z), k = l < 1e-7 ? 0 : 2 * Math.atan2(l, q.w * w) / l * w; to[i] += q.x * k; to[i + 1] += q.y * k; to[i + 2] += q.z * k; }
const take = (x: number, y: number, z: number, out: Quaternion) => { const l = Math.hypot(x, y, z); return l < 1e-7 ? out.identity() : out.setFromAxisAngle(v.set(x / l, y / l, z / l), l); };

/* `long` seconds; round = it goes round; at = the move itself, also a little before its beginning and after its end, where a start or a stop is a part of the run it belongs to */
export type Way = {long: number; round: boolean; at: Move};
const FPS = 20, WIDE = .07, EDGE = .5, PASSES = 3, OFF = 12;
type Track = {n: number; step: number; from: number; round: boolean; d: Float32Array} | null;
export class Around {
  private m: Belly; private tracks = new Map<string, Track>(); private rested = false;
  constructor(tops: BufferGeometry[]) { this.m = belly(tops); }
  has(mv: string) { return this.tracks.has(mv); }
  /* goes through a move once: `stand` puts the figure as it stands, before each moment */
  make(r: Rig, mv: string, w: Way, stand: () => void) {
    const you = r.you; r.you = 0; if (!this.rested) { stand(); atEase(r, this.m); this.rested = true; }
    const n = w.round ? Math.max(8, Math.round(w.long * FPS)) : Math.ceil((w.long + 2 * EDGE) * FPS) + 1, step = w.round ? w.long / n : 1 / FPS, from = w.round ? 0 : -EDGE, d = new Float32Array(n * OFF), t: Track = {n, step, from, round: w.round, d}; let any = false;
    const reach = Math.ceil(2.5 * WIDE / step), bell = Array.from({length: 2 * reach + 1}, (_, i) => Math.exp(-.5 * ((i - reach) * step / WIDE) ** 2)), all = bell.reduce((a, b) => a + b);
    for (let k = 0; k < PASSES; k++) {
      /* what is still needed with what has been found so far, made soft in time, and added to it */
      const raw = new Float32Array(n * OFF); let more = false; for (let i = 0; i < n; i++) { stand(); w.at(r, from + i * step); if (k) this.lay(r, t, i, 0); more = lead(r, this.m, raw, i * OFF) || more; } if (!more) break; any = true;
      for (let i = 0; i < n; i++) for (let j = -reach; j <= reach; j++) { const q = w.round ? (i + j + n * 9) % n : Math.max(0, Math.min(n - 1, i + j)), b = bell[j + reach] / all; for (let c = 0; c < OFF; c++) d[i * OFF + c] += raw[q * OFF + c] * b; }
    }
    this.tracks.set(mv, any ? t : null); r.you = you;
  }
  /* on the joints as the move has just put them */
  put(r: Rig, mv: string, t: number) {
    const k = this.tracks.get(mv); if (!k) return; const x = (t - k.from) / k.step, y = k.round ? (x % k.n + k.n) % k.n : Math.max(0, Math.min(k.n - 1.001, x)), i = Math.floor(y); this.lay(r, k, i, y - i);
  }
  private lay(r: Rig, k: NonNullable<Track>, i: number, f: number) {
    const p = (j: number) => (k.round ? (j + k.n) % k.n : Math.max(0, Math.min(k.n - 1, j))) * OFF, a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2), {d} = k;
    const at = (o: number) => f ? d[b + o] + .5 * f * (d[c + o] - d[a + o] + f * (2 * d[a + o] - 5 * d[b + o] + 4 * d[c + o] - d[e + o] + f * (3 * (d[b + o] - d[c + o]) + d[e + o] - d[a + o]))) : d[b + o];
    ["armL", "foreL", "armR", "foreR"].forEach((n, j) => r.b[n].quaternion.premultiply(take(at(j * 3), at(j * 3 + 1), at(j * 3 + 2), q1)));
  }
}
