/* Two things a long sleeve needs round the elbow, both done when the piece is unpacked: a finer mesh, and the way over from the folds of an arm that hangs to the smooth tube of an arm that is bent (`swell` in shade.ts) */
import {BufferAttribute, type BufferGeometry} from "three";
import {soft} from "./rig";

type Part = [string, number, number];
/* The points of a sleeve lie up to two centimetres apart. For an arm that hangs that is enough, but a bent elbow gets corners. So every triangle with all its points `near` is cut in four, and those beside it in two or three, so that
   no gap opens. The new points lie in the middle of the old edges: a hanging sleeve looks as before, and nothing more is loaded for it. The old points keep their numbers, and `parts` (what is drawn of the piece) is moved along */
export function finer(g: BufferGeometry, parts: Part[] | undefined, near: (v: number) => boolean) {
  const old = g.index!.array, n = g.getAttribute("position").count, is = Uint8Array.from({length: n}, (_, v) => +near(v)), pairs: number[] = [], made = new Map<number, number>(), idx: number[] = [], from = new Uint32Array(old.length / 3 + 1);
  const mid = (a: number, b: number) => { if (!is[a] || !is[b]) return -1; const k = Math.min(a, b) * n + Math.max(a, b); let v = made.get(k); if (v == null) { v = n + pairs.length / 2; made.set(k, v); pairs.push(a, b); } return v; };
  for (let t = 0; t < old.length; t += 3) {
    from[t / 3] = idx.length; const c = [old[t], old[t + 1], old[t + 2]], m = [mid(c[0], c[1]), mid(c[1], c[2]), mid(c[2], c[0])], cut = m.filter(v => v >= 0).length;
    if (!cut) idx.push(...c);
    else if (cut === 3) idx.push(c[0], m[0], m[2], m[0], c[1], m[1], m[2], m[1], c[2], ...m);
    /* only one edge can be cut in a triangle that has a point outside */
    else { const k = m.findIndex(v => v >= 0), [a, b, e] = [c[k], c[(k + 1) % 3], c[(k + 2) % 3]]; idx.push(a, m[k], e, m[k], b, e); }
  }
  from[old.length / 3] = idx.length; if (!pairs.length) return;
  const more = pairs.length / 2, done = new Map<unknown, BufferAttribute>();
  for (const [name, q] of Object.entries(g.attributes) as [string, BufferAttribute][]) {
    if (name === "skinIndex" || name === "skinWeight") continue;
    let to = done.get(q); if (!to) {
      const s = q.itemSize, a = q.array, whole = !(a instanceof Float32Array), b = new (a.constructor as new (n: number) => Float32Array)((n + more) * s); b.set(a);
      for (let i = 0; i < more; i++) for (let k = 0; k < s; k++) { const v = (a[pairs[2 * i] * s + k] + a[pairs[2 * i + 1] * s + k]) / 2; b[(n + i) * s + k] = whole ? Math.round(v) : v; }
      if (name === "normal") for (let v = n * s; v < b.length; v += s) { const l = Math.hypot(b[v], b[v + 1], b[v + 2]) / (whole ? 127 : 1) || 1; for (let k = 0; k < 3; k++) b[v + k] = whole ? Math.round(b[v + k] / l) : b[v + k] / l; }
      done.set(q, to = new BufferAttribute(b, s, q.normalized));
    }
    g.setAttribute(name, to);
  }
  const jx = g.getAttribute("skinIndex") as BufferAttribute, jw = g.getAttribute("skinWeight") as BufferAttribute, x = new Uint8Array((n + more) * 4), w = new Uint8Array((n + more) * 4); x.set(jx.array); w.set(jw.array);
  for (let i = 0; i < more; i++) {
    const sum = new Map<number, number>(); for (const v of [pairs[2 * i], pairs[2 * i + 1]]) for (let k = v * 4; k < v * 4 + 4; k++) if (w[k]) sum.set(x[k], (sum.get(x[k]) || 0) + w[k]);
    const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((s, q) => s + q[1], 0), o = (n + i) * 4; let rest = 255; top.forEach(([j, v], k) => { x[o + k] = j; w[o + k] = Math.round(v / all * 255); rest -= w[o + k]; }); w[o] += rest;
  }
  g.setAttribute("skinIndex", new BufferAttribute(x, 4)); g.setAttribute("skinWeight", new BufferAttribute(w, 4, true)); g.setIndex(new BufferAttribute(n + more > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx), 1));
  for (const p of parts || []) { const a = from[p[1] / 3], b = from[(p[1] + p[2]) / 3]; p[1] = a; p[2] = b - a; }
}

/* The cloth of a sleeve has the folds of an arm that hangs. When the elbow is bent they would stand on end in the fold, and on top of the shoulder a lifted arm folds them over each other. So there the sleeve goes over into a smooth
   one: `loose` = the way from where each point is to its place on that one, in metres, and `even` the light there, which comes in as it is now (shade.ts takes as much of both as the arm is bent or lifted).
   A fold lies over itself, so it can't just be pressed flat. But the pattern of the cloth is known: `cut` is where each point lay before the cloth fell, without folds. So a point goes to its place on the pattern, moved as far as the cloth
   round it has moved on the average (a grid of boxes of CELL metres, made soft). Round the elbow the smooth sleeve is a straight tube, the one that comes nearest to the sleeve as it hangs: narrower towards the wrist, without bulges.
   `a` gets how far along the arm from the elbow each point is then (+ = the forearm). Returns how wide that tube is at the elbow, metres */
const ROWS = 29, STEP = .012, HALF = (ROWS - 1) / 2, REACH = .14, LAYER = .35, CELL = .015, LOW = -.27, NA = 34, NB = 20, LIES = [.064, .050];
export function calm(p: ArrayLike<number>, cut: ArrayLike<number>, share: (v: number) => number, loose: Float32Array, even: Int8Array, a: Float32Array, sg: number, e0: number[], d: number[]): number {
  const f = [-.038 * sg, .158, .987], b = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], dot = (x: number, y: number, z: number, b: number[]) => x * b[0] + y * b[1] + z * b[2];
  /* along the arm, to the side and to the front of its middle, which goes a little to the front on both sides of the elbow */
  const place = (q: ArrayLike<number>, v: number) => { const x = q[v * 3] - e0[0], y = q[v * 3 + 1] - e0[1], z = q[v * 3 + 2] - e0[2], t = dot(x, y, z, d); return [t, dot(x, y, z, b), dot(x, y, z, f) - .15 * Math.abs(t)]; };
  const all: [number, number[], number[], number, number][] = [], sum = Array.from({length: ROWS}, () => [0, 0, 0, 0, 0, 0]), N = NA * NB * NB; let box = new Float64Array(N * 7);
  const where = (C: number[]) => [(C[0] - LOW) / CELL, C[1] / CELL + NB / 2, C[2] / CELL + NB / 2];
  for (let v = 0; v < a.length; v++) {
    const w0 = share(v); if (w0 < 13) continue; const P = place(p, v), C = place(cut, v), r = Math.hypot(P[1], P[2]), c = Math.hypot(C[1], C[2]), g = where(C); if (g[0] < 0 || g[0] > NA - 1.001 || Math.min(g[1], g[2]) < 0 || Math.max(g[1], g[2]) > NB - 1.001) continue;
    /* the inside of a double cloth looks inwards: it keeps its side */
    const n = [0, 1, 2].map(k => even[v * 3 + k] / 127), out = (n[0] * (C[1] * b[0] + C[2] * f[0]) + n[1] * (C[1] * b[1] + C[2] * f[1]) + n[2] * (C[1] * b[2] + C[2] * f[2])) / Math.max(1e-6, c), side = out < -.7 ? -1 : 1, o = (Math.round(g[0]) * NB + Math.round(g[1])) * NB + Math.round(g[2]);
    box[o * 7]++; for (let k = 0; k < 3; k++) { box[o * 7 + 1 + k] += p[v * 3 + k] - cut[v * 3 + k]; box[o * 7 + 4 + k] += n[k] * side; } all.push([v, P, C, side, Math.min(1, w0 / 128)]);
    /* how many, how far slid, how much turned (as a direction), how wide, and how wide on the pattern */
    const i = Math.round(C[0] / STEP + HALF); if (w0 < 128 || r > .10 || i < 0 || i >= ROWS) continue; const s = sum[i], w = 1 / Math.max(1e-6, r * c); s[0]++; s[1] += P[0] - C[0]; s[2] += (P[1] * C[1] + P[2] * C[2]) * w; s[3] += (P[2] * C[1] - P[1] * C[2]) * w; s[4] += r; s[5] += c;
  }
  for (let turn = 0; turn < 9; turn++) { const by = [NB * NB, NB, 1][turn % 3], n = [NA, NB, NB][turn % 3], to = new Float64Array(N * 7); for (let o = 0; o < N; o++) { const at = Math.floor(o / by) % n, l = at ? o - by : o, h = at < n - 1 ? o + by : o; for (let k = 0; k < 7; k++) to[o * 7 + k] = (2 * box[o * 7 + k] + box[l * 7 + k] + box[h * 7 + k]) / 4; } box = to; }
  /* soft along the arm, and the line through the widths */
  const row = sum.map((_, i) => { const t = [0, 0, 0, 0, 0, 0]; sum.forEach((q, j) => { const w = Math.exp(-((i - j) ** 2) / 3); q.forEach((x, k) => t[k] += x * w); }); return [t[1] / t[0], Math.atan2(t[3], t[2]), t[5] / t[0]]; });
  let w0 = 0, w1 = 0, w2 = 0, r0 = 0, r1 = 0; sum.forEach((q, i) => { const t = (i - HALF) * STEP; if (!q[0] || Math.abs(t) > .11) return; const r = q[4] / q[0]; w0++; w1 += t; w2 += t * t; r0 += r; r1 += r * t; });
  const det = w0 * w2 - w1 * w1 || 1, wide = (r0 * w2 - r1 * w1) / det, tilt = (r1 * w0 - r0 * w1) / det, m = new Float64Array(7);
  for (const [v, P, C, side, near] of all) {
    const g = where(C), g0 = g.map(Math.floor); m.fill(0); for (let c = 0; c < 8; c++) { const o = ((g0[0] + (c >> 2)) * NB + g0[1] + (c >> 1 & 1)) * NB + g0[2] + (c & 1), w = (c >> 2 ? g[0] - g0[0] : 1 - g[0] + g0[0]) * (c & 2 ? g[1] - g0[1] : 1 - g[1] + g0[1]) * (c & 1 ? g[2] - g0[2] : 1 - g[2] + g0[2]); for (let k = 0; k < 7; k++) m[k] += box[o * 7 + k] * w; }
    const i = Math.min(ROWS - 2, Math.max(0, Math.floor(C[0] / STEP + HALF))), x = Math.min(1, Math.max(0, C[0] / STEP + HALF - i)), at = (k: number) => row[i][k] * (1 - x) + row[i + 1][k] * x, t = C[0] + at(0), tube = soft(-.14, -.10, t), l = Math.hypot(m[4], m[5], m[6]) || 1; a[v] = P[0] + (t - P[0]) * (1 - soft(.5, 1, Math.abs(t) / REACH));
    /* the upper side of a lifted arm: there the sleeve lies on the arm, and what is left over hangs under it */
    const lie = (r: number, x: number, along: number) => r - Math.max(0, r - LIES[0] - (LIES[1] - LIES[0]) * soft(-.20, -.08, along)) * .8 * soft(-.2, .5, -sg * x / r) * (1 - soft(-.09, -.03, along));
    const h = Math.atan2(C[2], C[1]) + at(1), r = lie(wide + tilt * t + LAYER * (Math.hypot(C[1], C[2]) - at(2)), Math.cos(h) * wide, t), X = r * Math.cos(h), Y = r * Math.sin(h) + .15 * Math.abs(t), was = P[2] + .15 * Math.abs(P[0]);
    const q = [0, 1, 2].map(k => cut[v * 3 + k] + m[1 + k] / m[0]), Q = place(q, 0), R = Math.hypot(Q[1], Q[2]), press = 1 - lie(R, Q[1], Q[0]) / R;
    for (let k = 0; k < 3; k++) {
      const soft_ = q[k] - press * (Q[1] * b[k] + Q[2] * f[k]) - p[v * 3 + k], round = (t - P[0]) * d[k] + (X - P[1]) * b[k] + (Y - was) * f[k]; loose[v * 3 + k] = near * (tube ? soft_ + (round - soft_) * tube : soft_);
      const n = even[v * 3 + k] / 127, e = side * (m[4 + k] / l * (1 - tube) + (Math.cos(h) * b[k] + Math.sin(h) * f[k]) * tube); even[v * 3 + k] = Math.round(127 * Math.max(-1, Math.min(1, n + (e - n) * near)));
    }
  }
  return wide;
}
