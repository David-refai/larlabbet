/* The straps of a bag lie on what this figure really wears (David 2026-12-24: they have to touch the clothes, over them and pulled tight). A strap is made on the T-shirt
   (`strapped` in tools/avatar/bags.py) and its line goes with the piece: places along it with the way out, how wide and how thick it is there. Here every place is measured again on the
   clothes under it, in the middle and at both edges, the line is pulled tight between them, and everything that is sewn on the strap goes along.
   - Sleeves are left out, so the strap goes between the arm and the body, and so is a hood: the strap goes under it and the hood is lifted over the strap.
   - The cloth gives after: under the strap it lies against it, pressed in on a fold and drawn up in a hollow, and beside it it goes softly back to its own shape.
   - Each point of the strap moves with the same joints as the cloth it lies on, so it still touches when the figure waves or runs.
   Points are x = across, y = up, z = forward, in metres. */
import {BufferAttribute, type BufferGeometry} from "three";
import {soft} from "./moves/rig";

/* n = how many of the piece's points belong to it (the straps come last in the piece, in this order), ends = how far from each end it may hang free of the clothes on its way to the bag (0 = that end isn't sewn on),
   hard = which of its points are metal or plastic (first, how many): each such piece keeps its shape,
   at = [x, y, z, way out x, y, z, half its width, half its thickness] for each place */
export type Strap = {n: number; ends: number[]; hard?: number[][]; at: number[]};
/* a piece of clothing under the strap. hood = which corners of its triangles belong to a hood (first, how many); firm = it does not give after (trousers under the hem) */
export type Worn = {g: BufferGeometry; hood: number[][]; firm?: boolean};
type Pts = ArrayLike<number>;
const DEEP = .07, FAR = .12, CELL = .03, TRACK = .8, SIDE = .016, OVER = .055, FOLD = .024, FLAT = .005, TUCK = .03;

/* ---- the strap as it was made: its places, and where on it each of its points sits ---- */
type Line = {S: number; C: Float32Array; D: Float32Array; hw: Float32Array; th: Float32Array; L: Float32Array; tall: Float32Array; first: number; n: number; ends: number[]; s: Float32Array; u: Float32Array; h: Float32Array; t: Float32Array; nor: Float32Array | null};
const lines = new WeakMap<object, Line[]>();
const cross = (o: Float32Array, k: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number) => { const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1; o[k] = x / l; o[k + 1] = y / l; o[k + 2] = z / l; };
/* along, across and out at every place of a line P, where D says about which way is out */
function frames(P: Float32Array, D: Float32Array, S: number) {
  const T = new Float32Array(S * 3), B = new Float32Array(S * 3), N = new Float32Array(S * 3);
  for (let i = 0; i < S; i++) {
    const a = Math.max(0, i - 1) * 3, b = Math.min(S - 1, i + 1) * 3, k = i * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], l = Math.hypot(x, y, z) || 1; T[k] = x / l; T[k + 1] = y / l; T[k + 2] = z / l;
    cross(B, k, T[k], T[k + 1], T[k + 2], D[k], D[k + 1], D[k + 2]); cross(N, k, B[k], B[k + 1], B[k + 2], T[k], T[k + 1], T[k + 2]);
  }
  return {T, B, N};
}
/* a soft curve through the places */
const curve = (P: Float32Array, S: number, i: number, f: number, r: number) => { const a = P[Math.max(0, i - 1) * 3 + r], b = P[i * 3 + r], c = P[Math.min(S - 1, i + 1) * 3 + r], d = P[Math.min(S - 1, i + 2) * 3 + r]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
const mix = (P: Float32Array, i: number, f: number, r: number) => P[i * 3 + r] * (1 - f) + P[i * 3 + 3 + r] * f;
function made(own: BufferGeometry, straps: Strap[]) {
  const rest = own.getAttribute("rest").array, had = lines.get(rest as object); if (had) return had; const nor = own.getAttribute("normal")?.array as Pts | undefined, norm = nor instanceof Float32Array ? 1 : 1 / 127;
  let first = rest.length / 3 - straps.reduce((a, q) => a + q.n, 0); const all: Line[] = [];
  for (const {n, ends, at, hard = []} of straps) {
    const S = at.length / 8, C = new Float32Array(S * 3), D = new Float32Array(S * 3), hw = new Float32Array(S), th = new Float32Array(S), L = new Float32Array(S), tall = new Float32Array(S);
    for (let i = 0; i < S; i++) { for (let r = 0; r < 3; r++) { C[i * 3 + r] = at[i * 8 + r]; D[i * 3 + r] = at[i * 8 + 3 + r]; } hw[i] = at[i * 8 + 6]; th[i] = at[i * 8 + 7]; if (i) L[i] = L[i - 1] + Math.hypot(C[i * 3] - C[i * 3 - 3], C[i * 3 + 1] - C[i * 3 - 2], C[i * 3 + 2] - C[i * 3 - 1]); }
    const {T, B, N} = frames(C, D, S), o: Line = {S, C, D, hw, th, L, tall, first, n, ends, s: new Float32Array(n), u: new Float32Array(n), h: new Float32Array(n), t: new Float32Array(n), nor: nor ? new Float32Array(n * 3) : null};
    const spot = (x: number, y: number, z: number) => {
      let best = 9, i = 0, f = 0; for (let j = 0; j < S - 1; j++) {
        const q = j * 3, dx = C[q + 3] - C[q], dy = C[q + 4] - C[q + 1], dz = C[q + 5] - C[q + 2], e = Math.max(0, Math.min(1, ((x - C[q]) * dx + (y - C[q + 1]) * dy + (z - C[q + 2]) * dz) / (dx * dx + dy * dy + dz * dz))), d = (x - C[q] - dx * e) ** 2 + (y - C[q + 1] - dy * e) ** 2 + (z - C[q + 2] - dz * e) ** 2;
        if (d < best) { best = d; i = j; f = e; }
      } return [i, f];
    }, solid = hard.map(([s, m]) => { const c = [0, 0, 0]; for (let v = s; v < s + m; v++) for (let r = 0; r < 3; r++) c[r] += rest[(first + v) * 3 + r] / m; return [s, m, ...spot(c[0], c[1], c[2])]; });
    for (let v = 0; v < n; v++) {
      const k = (first + v) * 3, one = solid.find(q => v >= q[0] && v < q[0] + q[1]), [i, f] = one ? one.slice(2) : spot(rest[k], rest[k + 1], rest[k + 2]);
      const w = [0, 1, 2].map(r => rest[k + r] - curve(C, S, i, f, r)), dot = (M: Float32Array, a: ArrayLike<number>) => a[0] * mix(M, i, f, 0) + a[1] * mix(M, i, f, 1) + a[2] * mix(M, i, f, 2);
      o.s[v] = i + f; o.t[v] = dot(T, w); o.u[v] = dot(B, w); o.h[v] = dot(N, w); if (nor) { const a = [nor[k] * norm, nor[k + 1] * norm, nor[k + 2] * norm]; o.nor!.set([dot(T, a), dot(B, a), dot(N, a)], v * 3); }
      if (!one) for (const j of [i, i + 1]) tall[j] = Math.max(tall[j], o.h[v] + th[j]);
    }
    all.push(o); first += n;
  }
  lines.set(rest as object, all); return all;
}

/* ---- what the figure wears, to be measured along straight lines ---- */
class Cloth {
  private at: number[] = []; private from: number[] = []; private kind: number[] = []; private map = new Map<number, number[]>(); private stamp: Int32Array | null = null; private round = 0;
  constructor(worn: Worn[], arm: Set<number>, lo: number[], hi: number[]) {
    worn.forEach(({g, hood}, w) => {
      const p = g.getAttribute("position").array, ix = g.index!.array, over = sleeves(g, arm);
      for (let q = 0; q < ix.length; q += 3) {
        const a = ix[q], b = ix[q + 1], c = ix[q + 2]; if (over[a] + over[b] + over[c] > 1) continue; let out = false; const l = [0, 0, 0], h = [0, 0, 0];
        for (let r = 0; r < 3; r++) { l[r] = Math.min(p[a * 3 + r], p[b * 3 + r], p[c * 3 + r]); h[r] = Math.max(p[a * 3 + r], p[b * 3 + r], p[c * 3 + r]); if (h[r] < lo[r] || l[r] > hi[r]) out = true; } if (out) continue;
        const id = this.kind.length, m = hood.some(([s, n]) => q >= s && q < s + n) ? 1 : 0; this.kind.push(m); this.from.push(w, a, b, c); for (const e of [a, b, c]) this.at.push(p[e * 3], p[e * 3 + 1], p[e * 3 + 2]);
        const f = (v: number) => Math.floor(v / CELL); for (let x = f(l[0] - .004); x <= f(h[0] + .004); x++) for (let y = f(l[1] - .004); y <= f(h[1] + .004); y++) for (let z = f(l[2] - .004); z <= f(h[2] + .004); z++) { const k = this.key(x, y, z), e = this.map.get(k); if (e) e.push(id); else this.map.set(k, [id]); }
      }
    });
    this.stamp = new Int32Array(this.kind.length);
  }
  private key(x: number, y: number, z: number) { return (x + 128) * 65536 + (y + 128) * 256 + z + 128; }
  /* from o along d, at most `most` metres: the outermost cloth, and how far away the innermost layer of a hood is that lies over it */
  ray(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, most: number) {
    const hit = {t: -1, piece: 0, a: 0, b: 0, c: 0, u: 0, v: 0, hood: 9}, r = ++this.round, A = this.at, hoods: number[] = []; let was = NaN;
    for (let t = 0; t <= most; t += CELL / 3) {
      const k = this.key(Math.floor((ox + dx * t) / CELL), Math.floor((oy + dy * t) / CELL), Math.floor((oz + dz * t) / CELL)); if (k === was) continue; was = k; const l = this.map.get(k); if (!l) continue;
      for (const id of l) {
        if (this.stamp![id] === r) continue; this.stamp![id] = r; const q = id * 9, ex = A[q + 3] - A[q], ey = A[q + 4] - A[q + 1], ez = A[q + 5] - A[q + 2], fx = A[q + 6] - A[q], fy = A[q + 7] - A[q + 1], fz = A[q + 8] - A[q + 2];
        const px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (Math.abs(det) < 1e-12) continue; const sx = ox - A[q], sy = oy - A[q + 1], sz = oz - A[q + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue;
        const nx = sy * ez - sz * ey, ny = sz * ex - sx * ez, nz = sx * ey - sy * ex, v = (dx * nx + dy * ny + dz * nz) / det; if (v < 0 || u + v > 1) continue; const at = (fx * nx + fy * ny + fz * nz) / det; if (at < 0 || at > most) continue;
        if (this.kind[id]) hoods.push(at); else if (at > hit.t) { const w = id * 4; hit.t = at; hit.piece = this.from[w]; hit.a = this.from[w + 1]; hit.b = this.from[w + 2]; hit.c = this.from[w + 3]; hit.u = u; hit.v = v; }
      }
    }
    for (const h of hoods) if (h > hit.t - .012 && h < hit.hood) hit.hood = h; return hit;
  }
}
/* 1 for each point of a sleeve: one that follows the arm more than the body. The front of the shoulder does so too, but there the strap lies on it.
   Under the arm the cloth of the body follows it hardly at all, so what does so even a little is the inside of the sleeve */
const sleeve = new WeakMap<object, Uint8Array>();
function sleeves(g: BufferGeometry, arm: Set<number>) {
  const w = g.getAttribute("skinWeight")?.array, b = g.getAttribute("skinIndex")?.array, n = g.getAttribute("position").count; if (!w || !b) return new Uint8Array(n); let s = sleeve.get(w as object); if (s) return s;
  const rest = g.getAttribute("rest").array; s = new Uint8Array(n); for (let i = 0; i < n; i++) { let q = 0; for (let k = 0; k < 4; k++) if (arm.has(b[i * 4 + k])) q += w[i * 4 + k]; const y = rest[i * 3 + 1]; s[i] = +(q > (y < 1.08 ? 90 : 140) && !(y > 1.09 && Math.abs(rest[i * 3]) < .148)); } sleeve.set(w as object, s); return s;
}

/* ---- a strap on this figure ---- */
/* a collar that stands up from the shoulder is a wall (HIGH metres or more within two steps across the strap). The strap of a bag that is worn across the body lies beside it, not on it: on the shoulder the line goes out from the neck until nothing stands up under it, and comes softly back on both sides.
   Over a lapel, a collar that lies down, or one that only its edge touches, the strap goes straight on */
const HIGH = .026, WALL = .014, STEP = .004;
function aside(l: Line, C: Float32Array, O: Float32Array, D: Float32Array, r0: Float32Array, cloth: Cloth) {
  const {S, L} = l, {B} = frames(C, D, S), by = new Float32Array(S), half = l.hw.slice(); let any = false;
  for (let v = 0; v < l.n; v++) { const i = Math.round(l.s[v]); if (l.h[v] < .02) half[i] = Math.max(half[i], Math.abs(l.u[v])); }      /* a pad on the strap is wider than the strap */
  for (let i = 0; i < S; i++) {
    if (D[i * 3 + 1] < .3) continue; const k = i * 3, out = B[k] * Math.sign(C[k]) > 0 ? 1 : -1, n = Math.ceil(half[i] / STEP), high: number[] = [], own = Math.round(l.hw[i] * TRACK / STEP);
    const wall = (from: number, first: number, least: number) => { for (let j = from - first; j < from + n; j++) { for (const q of [j, j + 2]) high[q + 99] ??= cloth.ray(O[k] + B[k] * out * q * STEP, O[k + 1] + B[k + 1] * out * q * STEP, O[k + 2] + B[k + 2] * out * q * STEP, D[k], D[k + 1], D[k + 2], r0[i] + FAR).t; if (high[j + 101] >= 0 && high[j + 99] - high[j + 101] > least) return true; } return false; };
    let m = 0; if (wall(0, own, HIGH)) while (m < 11 && wall(m, n + 1, WALL)) m++; if (m) { by[i] = m * STEP; any = true; }
  }
  if (!any) return; const go = by.map((_, i) => { let m = 0; for (let j = 0; j < S; j++) m = Math.max(m, by[j] * soft(.12, .01, Math.abs(L[i] - L[j]))); return m; });
  for (let i = 0; i < S; i++) { const k = i * 3, out = B[k] * Math.sign(C[k]) > 0 ? 1 : -1; for (let r = 0; r < 3; r++) { const d = B[k + r] * out * go[i]; C[k + r] += d; O[k + r] += d; } }
}
/* a = the bag's points as they are now (the bag itself is in its place), shape = the build of this body, for points that are not in any piece. Returns the strap's new line with what the cloth has to do, for `press` */
type Laid = {l: Line; P: Float32Array; T: Float32Array; B: Float32Array; N: Float32Array; sag: Float32Array; give: Float32Array; lift: Float32Array};
function lay(l: Line, a: Float32Array, rest: Pts, body: number, cloth: Cloth, worn: Worn[], arm: Set<number>, joints: number, shape: (p: Float32Array) => void, across: boolean) {
  const {S, L} = l, C = l.C.slice(), O = new Float32Array(S * 3), D = new Float32Array(S * 3), end = (i: number) => Math.min(l.ends[0] ? L[i] : 9, l.ends[1] ? L[S - 1] - L[i] : 9), loose = (i: number) => Math.max(l.ends[0] && soft(l.ends[0], 0, L[i]), l.ends[1] && soft(l.ends[1], 0, L[S - 1] - L[i]));
  for (let i = 0; i < O.length; i++) O[i] = C[i] - l.D[i] * (DEEP + .06 * loose(Math.floor(i / 3))); shape(C); shape(O);
  /* a sewn end stays where it is on the bag, and the strap beside it follows */
  l.ends.forEach((on, e) => {
    if (!on) return; const q = e ? S - 1 : 0, x = l.C[q * 3], y = l.C[q * 3 + 1], z = l.C[q * 3 + 2], near: [number, number][] = [];
    for (let v = 0; v < body; v++) { const d = (rest[v * 3] - x) ** 2 + (rest[v * 3 + 1] - y) ** 2 + (rest[v * 3 + 2] - z) ** 2; if (near.length < 12 || d < near[11][0]) { near.push([d, v]); near.sort((m, n) => m[0] - n[0]); if (near.length > 12) near.pop(); } }
    const go = [0, 1, 2].map(r => l.C[q * 3 + r] + near.reduce((s, [, v]) => s + a[v * 3 + r] - rest[v * 3 + r], 0) / near.length - C[q * 3 + r]);
    for (let i = 0; i < S; i++) { const k = soft(.10, 0, Math.abs(L[i] - L[q])); if (k) for (let r = 0; r < 3; r++) { C[i * 3 + r] += go[r] * k; O[i * 3 + r] += go[r] * k; } }
  });
  const r0 = new Float32Array(S); for (let i = 0; i < S; i++) { const x = C[i * 3] - O[i * 3], y = C[i * 3 + 1] - O[i * 3 + 1], z = C[i * 3 + 2] - O[i * 3 + 2], d = Math.hypot(x, y, z) || 1; r0[i] = d - l.th[i]; D[i * 3] = x / d; D[i * 3 + 1] = y / d; D[i * 3 + 2] = z / d; }
  if (across) aside(l, C, O, D, r0, cloth);
  const F = frames(C, D, S), top = new Float32Array(S * 3).fill(NaN), hood = new Float32Array(S * 3).fill(9), W = new Float32Array(S * 3 * joints), t = new Float32Array(S * 3), lo = new Float32Array(S * 3), hi = new Float32Array(S * 3), at = (i: number, e: number, r: number) => O[i * 3 + r] + F.B[i * 3 + r] * (e - 1) * l.hw[i] * TRACK;
  for (let i = 0; i < S; i++) for (let e = 0; e < 3; e++) {
    const h = cloth.ray(at(i, e, 0), at(i, e, 1), at(i, e, 2), D[i * 3], D[i * 3 + 1], D[i * 3 + 2], r0[i] + FAR), k = i * 3 + e; hood[k] = h.hood; if (h.t < 0) continue; top[k] = h.t;
    const g = worn[h.piece].g, ix = g.getAttribute("skinIndex")?.array, wt = g.getAttribute("skinWeight")?.array; if (ix && wt) for (const [v, m] of [[h.a, 1 - h.u - h.v], [h.b, h.u], [h.c, h.v]]) for (let q = 0; q < 4; q++) W[k * joints + ix[v * 4 + q]] += m * wt[v * 4 + q] / 255;
  }
  /* a hole in what was measured (an open jacket, the edge of a sleeve) takes over from the places beside it */
  const known = top.slice(); for (let e = 0; e < 3; e++) for (let i = 0; i < S; i++) if (Number.isNaN(known[i * 3 + e])) {
    let j = -1; for (let q = 1; q < S && j < 0; q++) for (const m of [i - q, i + q]) if (m >= 0 && m < S && !Number.isNaN(known[m * 3 + e])) { j = m; break; }
    const c = i * 3 + 1, from = !Number.isNaN(known[c]) ? c : j < 0 ? -1 : j * 3 + e; top[i * 3 + e] = from < 0 ? r0[i] : from === c ? known[c] : r0[i] + known[from] - r0[j]; if (from >= 0) W.copyWithin((i * 3 + e) * joints, from * joints, (from + 1) * joints);
  }
  /* under the arm the cloth goes along with it a little, but a strap that is pulled tight stays with the body when the arm goes up */
  for (let k = 0; k < S * 3; k++) { const w = W.subarray(k * joints, (k + 1) * joints), under = l.C[Math.floor(k / 3) * 3 + 1] < 1.08; let sum = 0; for (let j = 0; j < joints; j++) { if (under && arm.has(j)) w[j] = 0; sum += w[j]; } if (sum > .05) for (let j = 0; j < joints; j++) w[j] /= sum; }
  /* pulled tight: every place goes straight between its neighbours, as far as the cloth lets it. It presses more into a thick jumper than into a T-shirt */
  for (let i = 0; i < S; i++) for (let e = 0; e < 3; e++) { const k = i * 3 + e, free = loose(i); lo[k] = free > .3 && Number.isNaN(known[k]) ? 0 : top[k] - .001 - Math.min(.006, Math.max(0, .4 * (top[k] - r0[i]))); hi[k] = top[k] + .002 + .12 * free; t[k] = free === 1 ? r0[i] : top[k]; if (end(i) === 0) lo[k] = hi[k] = t[k] = Math.max(r0[i], Math.min(r0[i] + .03, Number.isNaN(known[k]) ? 0 : top[k])); }
  for (let n = 0; n < 160; n++) for (let e = 0; e < 3; e++) for (let q = 1; q < S - 1; q++) {
    const i = n & 1 ? S - 1 - q : q, k = i * 3 + e; let m = 0; for (let r = 0; r < 3; r++) m += ((at(i - 1, e, r) + D[i * 3 - 3 + r] * t[k - 3] + at(i + 1, e, r) + D[i * 3 + 3 + r] * t[k + 3]) / 2 - at(i, e, r)) * D[i * 3 + r]; t[k] = Math.max(lo[k], Math.min(hi[k], m));
  }
  for (let n = 0; n < 6; n++) { const o = t.slice(); for (let e = 0; e < 3; e++) for (let i = 1; i < S - 1; i++) t[i * 3 + e] = (o[i * 3 - 3 + e] + 2 * o[i * 3 + e] + o[i * 3 + 3 + e]) / 4; }
  /* the new line: the under side of the strap in its middle, with how much its edges bend down round the shoulder */
  const P = new Float32Array(S * 3), Q = new Float32Array(S * 3), sag = new Float32Array(S), give = new Float32Array(S * 3), lift = new Float32Array(S * 3);
  for (let i = 0; i < S; i++) for (let r = 0; r < 3; r++) { P[i * 3 + r] = at(i, 1, r) + D[i * 3 + r] * t[i * 3 + 1]; Q[i * 3 + r] = D[i * 3 + r]; }
  for (let i = 0; i < S; i++) { const k = i * 3, x = [0, 1, 2].map(r => at(i, 2, r) - at(i, 0, r) + D[k + r] * (t[k + 2] - t[k])), a0 = Math.max(0, i - 1) * 3, b0 = Math.min(S - 1, i + 1) * 3, T = [0, 1, 2].map(r => P[b0 + r] - P[a0 + r]); cross(Q, k, x[0], x[1], x[2], T[0], T[1], T[2]); }
  const N = frames(P, Q, S);
  for (let i = 0; i < S; i++) { const k = i * 3; let s = 0; for (let r = 0; r < 3; r++) s += ((at(i, 0, r) + at(i, 2, r) + D[k + r] * (t[k] + t[k + 2])) / 2 - P[k + r]) * N.N[k + r]; sag[i] = Math.max(-FLAT, Math.min(.002, s)); if (s < sag[i]) { const d = Math.max(-.004, (s - sag[i]) * .5) * soft(0, .03, end(i)); for (let r = 0; r < 3; r++) P[k + r] += N.N[k + r] * d; for (let e = 0; e < 3; e++) t[k + e] += d; }
    for (let e = 0; e < 3; e++) { const g = t[k + e] - top[k + e]; give[k + e] = Number.isNaN(known[k + e]) ? 0 : g > 0 ? Math.min(g, .006) * soft(.012, .006, g) : g; lift[k + e] = hood[k + e] < 9 ? Math.max(0, t[k + e] + l.tall[i] + .003 - hood[k + e]) : 0; } }
  for (let i = 0; i < S * 3; i += 3) lift.fill(Math.max(lift[i], lift[i + 1], lift[i + 2]), i, i + 3);                            // the hood may end over the strap: it is lifted evenly
  for (let n = 0; n < 24; n++) { const o = lift.slice(); for (let e = 0; e < 3; e++) for (let i = 0; i < S; i++) lift[i * 3 + e] = Math.max(n < 4 ? o[i * 3 + e] : 0, (o[Math.max(0, i - 1) * 3 + e] + 2 * o[i * 3 + e] + o[Math.min(S - 1, i + 1) * 3 + e]) / 4); }
  for (let n = 0; n < 2; n++) { const o = W.slice(), row = 3 * joints; for (let i = 1; i < S - 1; i++) for (let j = 0; j < row; j++) W[i * row + j] = (o[(i - 1) * row + j] + 2 * o[i * row + j] + o[(i + 1) * row + j]) / 4; }
  return {to: {l, P, ...N, sag, give, lift} as Laid, W, end};
}
/* the strap's own points on its new line, with the joints of the cloth under them */
function dress(q: Laid, W: Float32Array, end: (i: number) => number, joints: number, a: Float32Array, nor: Float32Array, ix: Uint8Array, wt: Uint8Array) {
  const {l, P, T, B, N, sag} = q, {S, hw, th} = l, w = new Float32Array(joints);
  for (let v = 0; v < l.n; v++) {
    const i = Math.min(S - 2, Math.floor(l.s[v])), f = l.s[v] - i, k = (l.first + v) * 3, u = l.u[v], wide = (hw[i] * (1 - f) + hw[i + 1] * f) * TRACK, c = (sag[i] * (1 - f) + sag[i + 1] * f) / (wide * wide), out = Math.abs(u) > wide * 1.3 ? wide * 1.3 : Math.abs(u), h = l.h[v] + th[i] * (1 - f) + th[i + 1] * f + c * out * (2 * Math.abs(u) - out);
    for (let r = 0; r < 3; r++) a[k + r] = curve(P, S, i, f, r) + mix(T, i, f, r) * l.t[v] + mix(B, i, f, r) * u + mix(N, i, f, r) * h;
    if (l.nor) { const tilt = 2 * c * Math.max(-out, Math.min(out, u)), nt = l.nor[v * 3], nb = l.nor[v * 3 + 1], nn = l.nor[v * 3 + 2], b = nb - tilt * nn, m = nn + tilt * nb; let s = 0; for (let r = 0; r < 3; r++) { nor[k + r] = mix(T, i, f, r) * nt + mix(B, i, f, r) * b + mix(N, i, f, r) * m; s += nor[k + r] ** 2; } s = Math.sqrt(s) || 1; for (let r = 0; r < 3; r++) nor[k + r] /= s; }
    /* the four joints that weigh most, together 255. Where the strap is sewn on the bag it goes with the bag */
    w.fill(0); const e = Math.max(0, Math.min(1.999, u / wide + 1)), e0 = Math.floor(e), g = e - e0, own = soft(.07, .01, end(i) * (1 - f) + end(i + 1) * f), j4 = (l.first + v) * 4;
    for (const [m, x] of [[i * 3 + e0, (1 - f) * (1 - g)], [i * 3 + e0 + 1, (1 - f) * g], [i * 3 + 3 + e0, f * (1 - g)], [i * 3 + 4 + e0, f * g]]) for (let j = 0; j < joints; j++) w[j] += W[m * joints + j] * x * (1 - own);
    for (let r = 0; r < 4; r++) w[ix[j4 + r]] += wt[j4 + r] / 255 * own; const best: number[] = []; for (let r = 0; r < 4; r++) { let b = 0; for (let j = 1; j < joints; j++) if (w[j] > w[b]) b = j; best.push(b, w[b]); w[b] = -1; }
    const sum = best[1] + best[3] + best[5] + best[7]; if (!(sum > 0)) continue; let to = 255; for (let r = 3; r >= 0; r--) { const x = r ? Math.round(Math.max(0, best[r * 2 + 1]) / sum * 255) : to; ix[j4 + r] = best[r * 2]; wt[j4 + r] = x; to -= x; }
  }
}
/* ---- the cloth gives after ---- */
type Pressed = {key: string; id: number[]; at: number[]; nor: BufferAttribute | undefined};
/* a piece gets back the shape it had before a strap pressed it */
export function unpress(g: BufferGeometry) {
  const u = g.userData.pressed as Pressed | undefined; if (!u) return; delete g.userData.pressed; if (u.nor) g.setAttribute("normal", u.nor);
  if (u.key !== g.userData.key) return; const p = g.getAttribute("position") as BufferAttribute, a = p.array as Float32Array; u.id.forEach((v, i) => { for (let r = 0; r < 3; r++) a[v * 3 + r] = u.at[i * 3 + r]; }); p.needsUpdate = true;
}
/* moves some points of a piece (point -> how far) and remembers where they were */
function move(g: BufferGeometry, by: Map<number, number[]>) {
  if (!by.size) return; if (!g.userData.key) { g.setAttribute("position", new BufferAttribute(new Float32Array(g.getAttribute("position").array), 3)); g.userData.key = "[[],0]"; }
  const p = g.getAttribute("position") as BufferAttribute, a = p.array as Float32Array, n = a.length / 3, ix = g.index!.array, id = [...by.keys()], at = id.flatMap(v => [a[v * 3], a[v * 3 + 1], a[v * 3 + 2]]), go = id.flatMap(v => by.get(v)!.slice(0, 3)), moved = new Int32Array(n).fill(-1); id.forEach((v, i) => { moved[v] = i; });
  /* the light follows: each point's own way out turns as much as the triangles round it do */
  const was = g.getAttribute("normal") as BufferAttribute | undefined, turn = new Float32Array(id.length * 6), way = (q: number, k: number) => {
    const A = ix[q] * 3, E = ix[q + 1] * 3, F = ix[q + 2] * 3, ux = a[E] - a[A], uy = a[E + 1] - a[A + 1], uz = a[E + 2] - a[A + 2], vx = a[F] - a[A], vy = a[F + 1] - a[A + 1], vz = a[F + 2] - a[A + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (let r = 0; r < 3; r++) { const m = moved[ix[q + r]]; if (m >= 0) { turn[m * 6 + k] += x; turn[m * 6 + k + 1] += y; turn[m * 6 + k + 2] += z; } }
  }, near: number[] = []; for (let q = 0; q < ix.length; q += 3) if (moved[ix[q]] >= 0 || moved[ix[q + 1]] >= 0 || moved[ix[q + 2]] >= 0) near.push(q);
  near.forEach(q => way(q, 0)); id.forEach((v, i) => { for (let r = 0; r < 3; r++) a[v * 3 + r] += go[i * 3 + r]; }); near.forEach(q => way(q, 3));
  if (was) {
    const o = new Float32Array(n * 3); for (let v = 0; v < n; v++) { o[v * 3] = was.getX(v); o[v * 3 + 1] = was.getY(v); o[v * 3 + 2] = was.getZ(v); }
    id.forEach((v, i) => { const k = i * 6, l0 = Math.hypot(turn[k], turn[k + 1], turn[k + 2]), l1 = Math.hypot(turn[k + 3], turn[k + 4], turn[k + 5]); if (!l0 || !l1) return; const q = [0, 1, 2].map(r => o[v * 3 + r] + turn[k + 3 + r] / l1 - turn[k + r] / l0), l = Math.hypot(q[0], q[1], q[2]) || 1; for (let r = 0; r < 3; r++) o[v * 3 + r] = q[r] / l; });
    g.setAttribute("normal", new BufferAttribute(o, 3));
  }
  const u = g.userData.pressed as Pressed | undefined, had = new Set(u?.id), to: Pressed = u || {key: g.userData.key, id: [], at: [], nor: was}; id.forEach((v, i) => { if (!had.has(v)) { to.id.push(v); to.at.push(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]); } });
  g.userData.pressed = to; p.needsUpdate = true;
}
/* which points of a piece belong to its hood */
function hooded(g: BufferGeometry, hood: number[][]) { const ix = g.index!.array, o = new Uint8Array(g.getAttribute("position").count); for (const [s, k] of hood) for (let q = s; q < s + k; q++) o[ix[q]] = 1; return o; }
/* a hood that hangs down further than the top of a bag on the back can't hang there: it is drawn together upwards until only its edge (TUCK) is behind the bag. top = how high up the bag reaches */
function gather({g, hood}: Worn, top: number) {
  if (!hood.length) return; const a = g.getAttribute("position").array, isHood = hooded(g, hood), by = new Map<number, number[]>(); let low = 9; for (let v = 0; v < isHood.length; v++) if (isHood[v] && a[v * 3 + 2] < -.05) low = Math.min(low, a[v * 3 + 1]);
  const up = top - TUCK - low; if (up < .002) return;
  for (let v = 0; v < isHood.length; v++) if (isHood[v] && a[v * 3 + 2] < 0) { const f = soft(0, -.05, a[v * 3 + 2]) * Math.max(0, 1 - (a[v * 3 + 1] - low) / (up * 4)); if (f > 0) by.set(v, [0, up * f, 0]); }
  move(g, by);
}
/* a hood lies in many layers on the back. All that lies behind each other there goes equally far, as far as the layer that has to go most, or one layer would come through the next: by = how far each point goes, seen from behind in squares of SQ metres and evened out between them */
const SQ = .01;
function even(a: Pts, isHood: Uint8Array, by: Map<number, number[]>) {
  const most = new Map<number, number[]>(), soften = new Map<number, number[]>(), key = (i: number, j: number) => (i + 512) * 1024 + j; let any = false;
  for (let v = 0; v < isHood.length; v++) { if (!isHood[v] || a[v * 3 + 2] > -.03) continue; const k = key(Math.round(a[v * 3] / SQ), Math.round(a[v * 3 + 1] / SQ)), d = by.get(v), had = most.get(k); any ||= !!d; if (!had || d && d[3] > had[3]) most.set(k, d || [0, 0, 0, 0]); }
  if (!any) return;
  for (const k of most.keys()) { const o = [0, 0, 0]; let w = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const d = most.get(k + i * 1024 + j); if (!d) continue; const q = 1 / (1 + i * i + j * j); w += q; for (let r = 0; r < 3; r++) o[r] += d[r] * q; } soften.set(k, o.map(x => x / w)); }
  for (let v = 0; v < isHood.length; v++) {
    if (!isHood[v]) continue; const f = soft(-.03, -.07, a[v * 3 + 2]); if (!f) continue; const x = a[v * 3] / SQ, y = a[v * 3 + 1] / SQ, i = Math.floor(x), j = Math.floor(y), o = [0, 0, 0]; let w = 0;
    for (const [m, n] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const d = soften.get(key(i + m, j + n)), q = (m ? x - i : 1 - x + i) * (n ? y - j : 1 - y + j); if (d) { w += q; for (let r = 0; r < 3; r++) o[r] += d[r] * q; } }
    const own = by.get(v) || [0, 0, 0, 0], to = o.map((c, r) => w ? own[r] * (1 - f) + c / w * f : own[r]); if (Math.hypot(...to) > 1e-5) by.set(v, to); else by.delete(v);
  }
}
function press({g, hood}: Worn, all: Laid[], arm: Set<number>) {
  const a = g.getAttribute("position").array, n = a.length / 3, over = sleeves(g, arm), isHood = hooded(g, hood);
  const sum = new Map<number, number[]>();
  for (const {l, P, T, B, N, sag, give, lift} of all) {
    const {S, hw, L} = l, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < S * 3; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i] - .08); hi[i % 3] = Math.max(hi[i % 3], P[i] + .08); }
    for (let v = 0; v < n; v++) {
      const x = a[v * 3], y = a[v * 3 + 1], z = a[v * 3 + 2]; if (x < lo[0] || y < lo[1] || z < lo[2] || x > hi[0] || y > hi[1] || z > hi[2] || over[v]) continue;
      let best = 9, i = 0, f = 0; for (let j = 0; j < S - 1; j++) { const q = j * 3, dx = P[q + 3] - P[q], dy = P[q + 4] - P[q + 1], dz = P[q + 5] - P[q + 2], e = Math.max(0, Math.min(1, ((x - P[q]) * dx + (y - P[q + 1]) * dy + (z - P[q + 2]) * dz) / (dx * dx + dy * dy + dz * dz || 1))), d = (x - P[q] - dx * e) ** 2 + (y - P[q + 1] - dy * e) ** 2 + (z - P[q + 2] - dz * e) ** 2; if (d < best) { best = d; i = j; f = e; } }
      if (best > .0064) continue; const w = [x - curve(P, S, i, f, 0), y - curve(P, S, i, f, 1), z - curve(P, S, i, f, 2)], dot = (M: Float32Array) => w[0] * mix(M, i, f, 0) + w[1] * mix(M, i, f, 1) + w[2] * mix(M, i, f, 2), u = dot(B), along = dot(T); if (Math.abs(along) > (isHood[v] ? OVER : .012)) continue;
      const half = hw[i] * (1 - f) + hw[i + 1] * f, wide = half * TRACK, m = Math.min(Math.abs(u), wide * 1.3), c = (sag[i] * (1 - f) + sag[i + 1] * f) / (wide * wide), h = dot(N) - c * m * (2 * Math.abs(u) - m), e = Math.max(0, Math.min(1.999, u / wide + 1)), e0 = Math.floor(e), ge = e - e0, read = (M: Float32Array) => (M[i * 3 + e0] * (1 - ge) + M[i * 3 + e0 + 1] * ge) * (1 - f) + (M[i * 3 + 3 + e0] * (1 - ge) + M[i * 3 + 4 + e0] * ge) * f, past = Math.abs(u) - half, close = soft(0, .02, Math.min(L[S - 1] - L[i] - (L[i + 1] - L[i]) * f, L[i] + (L[i + 1] - L[i]) * f)); let d = 0;
      if (isHood[v]) { const up = read(lift); if (h > -.03 - up) d = up * soft(OVER, 0, past) * soft(OVER, .012, Math.abs(along)); }
      else if (h < FOLD && h > -.04) { d = read(give) * soft(SIDE, 0, past) * soft(-.04, -.012, h); if (past < -.0004 && h + d > -.0004) d = Math.min(d, -.0004 - h); d *= close; }
      if (Math.abs(d) < 1e-5) continue; const s = sum.get(v) || [0, 0, 0, 0]; if (Math.abs(d) > Math.abs(s[3])) sum.set(v, [mix(N, i, f, 0) * d, mix(N, i, f, 1) * d, mix(N, i, f, 2) * d, d]);
    }
  }
  if (hood.length) even(a, isHood, sum); move(g, sum);
}
/* the points of the loop that a bag is carried by: every loose part of it, before the straps, in the middle and higher than the bag's own top */
const loops = new WeakMap<object, number[]>();
function loopOf(own: BufferGeometry, body: number, top: number) {
  const rest = own.getAttribute("rest").array, had = loops.get(rest as object); if (had) return had;
  const to = Array.from({length: body}, (_, v) => v), root = (v: number) => { while (to[v] !== v) v = to[v] = to[to[v]]; return v; }, ix = own.index!.array, at = new Map<string, number>(), o: number[] = [];
  for (let v = 0; v < body; v++) { const k = [0, 1, 2].map(r => Math.round(rest[v * 3 + r] * 1e4)).join(), u = at.get(k); if (u === undefined) at.set(k, v); else to[root(v)] = root(u); }
  for (let q = 0; q < ix.length; q += 3) if (ix[q] < body) { to[root(ix[q + 1])] = root(ix[q]); to[root(ix[q + 2])] = root(ix[q]); }
  const high = new Float32Array(body), wide = new Float32Array(body); for (let v = 0; v < body; v++) { const r = root(v); high[r] = Math.max(high[r], rest[v * 3 + 1]); wide[r] = Math.max(wide[r], Math.abs(rest[v * 3])); }
  for (let v = 0; v < body; v++) { const r = root(v); if (high[r] > top + .004 && wide[r] < .07) o.push(v); } loops.set(rest as object, o); return o;
}
/* does a thick hood hide the whole loop at the top of the bag? A thin one hangs behind it. loop = its points */
function hides({g, hood}: Worn, loop: number[][]) {
  if (!hood.length || !loop.length) return false; const a = g.getAttribute("position").array, isHood = hooded(g, hood), S = .008, face = new Map<number, number>(), key = (x: number, y: number) => Math.round(x / S) * 1000 + Math.round(y / S);
  for (let v = 0; v < isHood.length; v++) if (isHood[v]) { const k = key(a[v * 3], a[v * 3 + 1]); face.set(k, Math.min(a[v * 3 + 2], face.get(k) ?? 9)); }
  return loop.filter(([x, y, z]) => (face.get(key(x, y)) ?? 9) < z).length > loop.length * .95;
}
/* called from wear() when the bag itself is in its place: bag = its own copy, own = as it was made, worn = the clothes, arm = the numbers of the arms' bones, joints = how many joints there are,
   shape = gives a few free points the build of this body, size = the bag without its straps (`trunk` in tools/avatar/bags.py) */
export function layStraps(bag: BufferGeometry, own: BufferGeometry, straps: Strap[], worn: Worn[], arm: Set<number>, joints: number, shape: (p: Float32Array) => void, size?: number[]) {
  const all = made(own, straps), rest = own.getAttribute("rest").array, a = (bag.getAttribute("position") as BufferAttribute).array as Float32Array, body = all[0].first, n0 = own.getAttribute("normal") as BufferAttribute;
  const nor = new Float32Array(rest.length); for (let v = 0; v < nor.length / 3; v++) { nor[v * 3] = n0.getX(v); nor[v * 3 + 1] = n0.getY(v); nor[v * 3 + 2] = n0.getZ(v); }
  const ix = new Uint8Array(own.getAttribute("skinIndex").array), wt = new Uint8Array(own.getAttribute("skinWeight").array), lo = [9, 9, 9], hi = [-9, -9, -9]; for (const l of all) for (let i = 0; i < l.C.length; i++) { lo[i % 3] = Math.min(lo[i % 3], l.C[i] - .16); hi[i % 3] = Math.max(hi[i % 3], l.C[i] + .16); }
  const back = !!size?.length && size[1] < -.9; let top = 0;
  if (back) { let best = 9; for (let v = 0; v < body; v++) { const d = Math.abs(rest[v * 3 + 1] - size[5]); if (d < best) { best = d; top = a[v * 3 + 1]; } } worn.forEach(w => gather(w, top)); }
  const cloth = new Cloth(worn, arm, lo, hi), laid = all.map(l => { const {to, W, end} = lay(l, a, rest, body, cloth, worn, arm, joints, shape, !back); dress(to, W, end, joints, a, nor, ix, wt); return to; });
  for (const w of worn) if (!w.firm) press(w, laid, arm);
  /* the loop under a hood goes down into the bag, or it would stick out through the folds */
  if (back) { const loop = loopOf(own, body, size[5]), up = loop.filter(v => a[v * 3 + 1] > top + .004); if (worn.some(w => hides(w, up.map(v => [a[v * 3], a[v * 3 + 1], a[v * 3 + 2]])))) { const down = Math.max(...up.map(v => a[v * 3 + 1])) - top + .008; for (const v of loop) a[v * 3 + 1] -= down; } }
  bag.setAttribute("normal", new BufferAttribute(nor, 3)); bag.setAttribute("skinIndex", new BufferAttribute(ix, 4)); bag.setAttribute("skinWeight", new BufferAttribute(wt, 4, true)); (bag.getAttribute("position") as BufferAttribute).needsUpdate = true;
}
