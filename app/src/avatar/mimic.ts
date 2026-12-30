/* The living face: what the muscles do to the skin. The stored faces are still pictures of a face; here its points are moved a little for every picture, so that the jaw opens,
   the corners of the mouth go up, the cheeks rise and the brows and the lids move. Each muscle is one way for the points (`ways`), worked out once from the start face: all faces are
   the same net of points, so it fits them all. How much of each is on comes from recordings of real faces (moves/face.ts). While the face is still, nothing is done at all. */
import * as THREE from "three";
import type {Eye} from "./paint";
import {MUSCLES, PART, type Muscle, type Mood} from "./moves/face";

/* the points a muscle moves, and how far when it is fully on (metres) */
type Way = {at: Uint16Array; d: Float32Array};
const step = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* half the width of the mouth on the start face, and the turn of the jaw (radians) round its joint in front of the ear (height, depth) */
const HALF = .05, OPEN = .150, JOINT = [1.430, -.010];

/* rest, normal, tri = the start face's net; n = how many points the head has; wet = the points inside the mouth; parted = how far each point goes up when the lips part (the stored expression with
   an open mouth: below zero = it belongs to the lower lip); slit = the line between the lips.
   Beside the muscles there is `seal`: where the lips meet beside the corners the lower one goes up a little, as corners that are pulled down would open a gap there */
const ALL = [...MUSCLES, "seal"] as const;
export function ways(rest: Float32Array, normal: Float32Array, tri: ArrayLike<number>, n: number, wet: (i: number) => boolean, parted: Float32Array, slit: number[][]): Record<string, Way> {
  const at: Record<string, number[]> = {}, d: Record<string, number[]> = {}; for (const m of ALL) { at[m] = []; d[m] = []; }
  const put = (m: (typeof ALL)[number], i: number, x: number, y: number, z: number) => { if (Math.abs(x) + Math.abs(y) + Math.abs(z) > 3e-5) { at[m].push(i); d[m].push(x, y, z); } };
  const line = (x: number) => { const e = slit[slit.length - 1]; if (x >= e[0]) return e[1] + .22 * (x - e[0]); let i = 0; while (x > slit[i + 1][0]) i++; const [a, b] = [slit[i], slit[i + 1]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
  /* the brows and the cheeks slide along the face and do not come out of it: which way the face looks there, evened out */
  let nor: Float32Array = normal.slice(0, n * 3); for (let k = 0; k < 6; k++) { const sum = new Float32Array(n * 3); for (let t = 0; t < tri.length; t += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let r = 0; r < 3; r++) sum[tri[t + a] * 3 + r] += nor[tri[t + b] * 3 + r]; for (let i = 0; i < n; i++) { const l = Math.hypot(sum[i * 3], sum[i * 3 + 1], sum[i * 3 + 2]) || 1; for (let r = 0; r < 3; r++) sum[i * 3 + r] /= l; } nor = sum; }
  for (let i = 0; i < n; i++) {
    const X = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2], x = Math.abs(X), s = X < 0 ? -1 : 1; if (z < 0 || y < 1.30 || y > 1.66) continue;
    const h = y - line(x), u = x / HALF, gap = u < 1 ? (1 - u * u) ** .85 : 0, inn = wet(i), low = Math.abs(parted[i]) > 2e-4 ? parted[i] < 0 : h < 0, left = step(-.010, .010, X), nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2];
    const both = (l: Muscle, r: Muscle, dx: number, dy: number, dz: number) => { put(l, i, dx * left, dy * left, dz * left); put(r, i, dx * (1 - left), dy * (1 - left), dz * (1 - left)); };
    /* the jaw: lower lip and chin go down and a little back, the corners half as far, the cheeks less and less */
    const far = step(.050, -.046, h), deep = step(.016, .066, z), jaw = (low ? far + (1 - far) * gap : far * (1 - gap)) * deep * (inn ? 1 : step(1.308, 1.336, y) * (1 - .22 * step(1.380, 1.348, y)));
    if (jaw > .002) put("jaw", i, 0, -OPEN * Math.max(0, z - JOINT[1]) * jaw, OPEN * (y - JOINT[0]) * .45 * jaw);
    const lip = inn ? step(.040, .014, .160 - .44 * x - z) : 1; /* behind the lips the inside of the mouth goes with them, further in it stays */
    if (z > .03 && lip) {
      /* the corners of the mouth: the lips follow them more and more towards the corner, and the cheek beside it gives way slowly */
      const up = (u < 1 ? u * u : step(.112, .048, x)) * Math.exp(-(Math.abs(h / (h > 0 ? .040 : .030)) ** 3)) * lip, out = (u < 1 ? u : step(.110, .046, x)) * Math.exp(-(Math.abs(h / .036) ** 3)) * lip;
      both("upL", "upR", 0, .010 * up, 0); both("outL", "outR", s * .009 * out, 0, -.009 * out * Math.min(16 * x, .8));
      if (low && !inn) put("seal", i, 0, .0022 * step(.72, .85, u) * step(1.02, .97, u) * step(-.014, -.004, h), 0);
      if (u < 1) { if (low) put("lower", i, 0, .006 * gap * step(-.030, -.004, h) * lip, 0); else put("upper", i, 0, .007 * Math.sqrt(1 - u * u) * step(.030, .004, h) * lip, .001 * gap * step(.02, .004, h) * lip); }
    }
    if (inn) continue;
    /* the cheek rises and grows round, outside the fold from the nose to the corner of the mouth */
    const fold = step(-.002, .014, (x - .020) * .724 + (y - 1.440) * .690), ch = Math.exp(-(((x - .068) / .034) ** 2) - (((y - 1.437) / .027) ** 2)) * fold * step(.03, .06, z);
    if (ch > .003) { const a = .003 * s, b = .011, k = a * nx + b * ny, o = .0085; both("cheekL", "cheekR", ch * (a - k * nx + o * nx), ch * (b - k * ny + o * ny), ch * (-k * nz + o * nz)); }
    /* the brows: up and down along the forehead, the middle, the inner end and the tail each by themselves; it is over at the hair and at the fold of the lid */
    const v = step(1.522, 1.546, y) * step(1.640, 1.572, y) * step(.02, .05, z);
    if (v > .003) { const k = ny, w = .015 * v, go = (m: number, l?: Muscle, r?: Muscle) => { if (m <= 0) return; const a = -k * nx * w * m, b = (1 - k * ny) * w * m, c = -k * nz * w * m; if (l && r) both(l, r, a, b, c); else put("mid", i, a, b, c); };
      go(step(.032, 0, x)); go(step(0, .032, x) * step(.084, .042, x), "inL", "inR"); go(step(.042, .084, x) * step(.135, .112, x), "tailL", "tailR"); }
  }
  return Object.fromEntries(ALL.map(m => [m, {at: Uint16Array.from(at[m]), d: Float32Array.from(d[m])}]));
}

/* everything that is the same for all figures: the muscles, the triangles of the head and where its points begin (they come first in the skin) */
export type Net = {n: number; tri: Uint16Array; ways: Way[]; lean: number[]; shut(kind: number, name: "skin" | "lash"): Way; own(mouth: number): Way; made: Record<string, Made>};
/* what is the same for all looks with the same eyes and the same expression: the points that move, the triangles and the points whose light changes with them, and the point of the skin at each place round the opening between the lids */
type Made = {alive: number[]; tri: Uint16Array; near: Uint16Array; rim: number[][]};
/* what lies on the face and goes with it: a beard, whose points each have a place between three points of the skin, and a head cloth round the chin and the cheeks (`beside`). i = its points, an and w = three points of the skin for each and how much of their way it goes */
export type Rider = {g: THREE.BufferGeometry; i: ArrayLike<number>; an: ArrayLike<number>; w: ArrayLike<number>};
type Riding = Rider & {p0: Float32Array; n0: Float32Array};

/* the lids of one figure. Closing, a lid slides over the eyeball: halfway it is as far from its middle as between open and shut, never on the straight line through it (`far`) */
class Lids {
  private far: Float32Array; private free: Uint8Array;
  constructor(private p: Float32Array, private way: Way, private eye: Eye, private lean: number[]) {
    const {at, d} = way, {c, r} = eye; this.far = new Float32Array(at.length * 2); this.free = new Uint8Array(at.length);
    at.forEach((i, k) => { const s = p[i * 3] < 0 ? -1 : 1, x = p[i * 3] * s - c[0], y = p[i * 3 + 1] - c[1], z = p[i * 3 + 2] - c[2], a = this.len(x, y, z), b = this.len(x + d[k * 3] * s, y + d[k * 3 + 1], z + d[k * 3 + 2]); this.far[k * 2] = a; this.far[k * 2 + 1] = b; this.free[k] = +(Math.max(a, b) > r * 1.5); });
  }
  private len(x: number, y: number, z: number) { return Math.hypot(x, y, z + x * this.lean[0] + y * this.lean[1]); }
  /* adds how far the points go when the left lid is shut by l and the right one by r (0 .. 1, a little below 0 = wide open) */
  add(o: Float32Array, l: number, r: number) {
    const {p, far, free, lean: [lx, ly], eye: {c}} = this, {at, d} = this.way;
    for (let k = 0; k < at.length; k++) {
      const i = at[k] * 3, s = p[i] < 0 ? -1 : 1, w = s > 0 ? l : r; if (!w) continue; const dx = d[k * 3] * w, dy = d[k * 3 + 1] * w, dz = d[k * 3 + 2] * w;
      if (free[k]) { o[i] += dx; o[i + 1] += dy; o[i + 2] += dz; continue; }
      const x = p[i] * s - c[0], y = p[i + 1] - c[1], z = p[i + 2] - c[2], X = x + dx * s, Y = y + dy, Z = z + dz + X * lx + Y * ly, q = (far[k * 2] + (far[k * 2 + 1] - far[k * 2]) * Math.max(0, w)) / Math.hypot(X, Y, Z);
      o[i] += s * (X * q - x); o[i + 1] += Y * q - y; o[i + 2] += Z * q - X * q * lx - Y * q * ly - z;
    }
  }
}
/* how far a lower lid turns round the eyeball when it is all the way up (radians), and how much it then swells */
const RISE = .27, SWELL = .035;
/* an eye that is pressed shut (a wink: David 2026-12-30, "not only the upper lid that comes down, the eye draws together from below too"): where between the two edges the lids meet (0 = at the lower one), how much both swell, and how far the skin under the brow is pushed down (radians) */
const MEET = .46, PUFF = .075, HOOD = .36;
/* A face that moves sends only its own points to the graphics card (they come first in the skin). A new shape of the body has to get there whole, so until it has, all of the skin is sent */
const due = new WeakSet<THREE.BufferAttribute>();
export function whole(skin: THREE.BufferGeometry) { for (const k of ["position", "normal"]) { const a = skin.getAttribute(k) as THREE.BufferAttribute; due.add(a); a.clearUpdateRanges(); a.onUpload(() => { due.delete(a); }); a.needsUpdate = true; } }
/* the face of one figure, as it is dressed now. `skin` = its own points; what they are while the face is still is kept, and put back when the face is still again */
export class Mimic {
  private p0: Float32Array; private n0: Float32Array; private off: Float32Array; private sum: Float32Array;
  private lids: Lids; private under: {at: number[]; w: number[]}; private pinch: {at: number[]; a: number[]; b: number[]}; private hair: Lids | null = null; private hair0: Float32Array | null = null; private jaw0: Float32Array;
  private riders: Riding[] = []; private w = new Float32Array(ALL.length); private expression: Way | null;
  moved = false;
  /* kind = which eyes; mouth = which of the still expressions the look has (0 = the plain one) */
  constructor(private net: Net, private skin: THREE.BufferGeometry, private eye: Eye, kind: number, mouth: number, private lash: THREE.BufferGeometry | null, private teeth: THREE.BufferGeometry) {
    const p = skin.getAttribute("position").array as Float32Array, n = net.n, {c, r, open} = eye, [lx, ly] = net.lean; this.p0 = p.slice(0, n * 3); this.n0 = (skin.getAttribute("normal").array as Float32Array).slice(0, n * 3); this.off = new Float32Array(n * 3); this.sum = new Float32Array(n * 3);
    const shut = net.shut(kind, "skin"); this.expression = mouth ? net.own(mouth) : null; this.lids = new Lids(this.p0, shut, eye, net.lean);
    /* the lower lid: most in the middle of the eye, nothing at its corners, and less and less down towards the cheek */
    const low = open.slice(16, 35).sort((a, b) => a[0] - b[0]), x0 = Math.min(...open.map(q => q[0])), x1 = Math.max(...open.map(q => q[0])), edge = (x: number) => { let i = 0; while (i < low.length - 2 && x > low[i + 1][0]) i++; const [a, b] = [low[i], low[i + 1]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0] || 1))); };
    this.under = {at: [], w: []}; const top = new Float32Array(n); shut.at.forEach((i, k) => { top[i] = Math.hypot(shut.d[k * 3], shut.d[k * 3 + 1], shut.d[k * 3 + 2]); });
    for (let i = 0; i < n; i++) {
      const s = p[i * 3] < 0 ? -1 : 1, x = (p[i * 3] * s - c[0]) / r, y = (p[i * 3 + 1] - c[1]) / r, z = (p[i * 3 + 2] - c[2]) / r, u = (2 * x - x0 - x1) / (x1 - x0); if (Math.abs(u) > 1.25 || y > .3 || y < -1.1 || z + x * lx + y * ly < 0) continue;
      const w = Math.max(0, 1 - (u * .8) ** 2) ** 1.5 * step(1.25, .9, Math.abs(u)) * step(-.62, 0, y - edge(x)) * step(.22, .02, y - edge(x)) * step(.004, .0005, top[i]); /* what belongs to the upper lid stays */ if (w > .004) { this.under.at.push(i); this.under.w.push(w); }
    }
    /* pressed: the lower lid goes up by the same part of the opening at every place along it, so that both edges meet from corner to corner. a = how far it turns, b = how much it swells: a roll right under the lashes */
    const high = open.filter((_, i) => i <= 16 || i >= 34).sort((a, b) => a[0] - b[0]), brim = (x: number) => { let i = 0; while (i < high.length - 2 && x > high[i + 1][0]) i++; const [a, b] = [high[i], high[i + 1]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0] || 1))); };
    /* further down the cheek all of it goes up as one, or the round corner of the eye would show as a ridge in the skin */
    const height = Math.max(...high.map(q => q[1])) - Math.min(...low.map(q => q[1])); this.pinch = {at: [], a: [], b: []};
    for (let i = 0; i < n; i++) {
      const s = p[i * 3] < 0 ? -1 : 1, x = (p[i * 3] * s - c[0]) / r, y = (p[i * 3 + 1] - c[1]) / r, z = (p[i * 3 + 2] - c[2]) / r; if (x < x0 - .9 || x > x1 + .9 || y > 3 || y < -1.7 || z + x * lx + y * ly < 0) continue;
      const e = edge(x), t = y - e, wide = Math.max(0, Math.asin(Math.min(1, brim(x))) - Math.asin(Math.max(-1, e))), own = step(.004, .0005, top[i]) * step(.22, .02, t), v = (2 * x - x0 - x1) / (x1 - x0), even = .8 * height * Math.max(0, 1 - (v / 1.25) ** 2), k = own * MEET * (wide + (even - wide) * step(-.02, -.40, t)) * step(-1.1, -.02, t), m = own * PUFF * Math.exp(-(((t + .20) / .17) ** 2)) * step(x0 - .1, x0 + .35, x) * step(x1 + .1, x1 - .35, x);
      /* and from above the skin under the brow is pushed down over the lid, so that less of the lid is seen and a fold hangs over it */
      const h = y - brim(x), down = step(-.05, .22 + .75 * step(.85, 1.35, Math.abs(v)), h) * step(2.5, 1.25, h) * step(.012, .003, top[i]) * step(2.05, 1.15, Math.abs(v));
      const turn = k - HOOD * down, big = m + .05 * down * step(.75, .35, h); if (Math.abs(turn) > .002 || big > .001) { this.pinch.at.push(i); this.pinch.a.push(turn); this.pinch.b.push(big); }
    }
    this.made = net.made[kind + "," + mouth] ||= this.make(shut);
    this.jaw0 = (teeth.getAttribute("position").array as Float32Array).slice();
    if (lash) { this.hair0 = (lash.getAttribute("position").array as Float32Array).slice(); this.hair = new Lids(this.hair0, net.shut(kind, "lash"), eye, net.lean); }
  }
  private made: Made;
  private make(shut: Way): Made {
    const {n, tri: t, lean: [lx, ly]} = this.net, p = this.p0, {c, r, open} = this.eye, by = new Uint8Array(n), more = new Uint8Array(n), take: number[] = []; for (const l of [...this.net.ways.map(w => w.at), shut.at, this.under.at, this.pinch.at, this.expression?.at || []]) for (const i of l) if (i < n) by[i] = 1;
    /* the light is worked out again round every point that moves */
    for (let k = 0; k < t.length; k += 3) if (by[t[k]] || by[t[k + 1]] || by[t[k + 2]]) more[t[k]] = more[t[k + 1]] = more[t[k + 2]] = 1;
    for (let k = 0; k < t.length; k += 3) if (more[t[k]] || more[t[k + 1]] || more[t[k + 2]]) take.push(t[k], t[k + 1], t[k + 2]);
    const all = (a: Uint8Array) => { const l: number[] = []; for (let i = 0; i < n; i++) if (a[i]) l.push(i); return l; };
    /* the eyeball is drawn only between the lids, so it has to know where they are */
    const rim = [1, -1].map(s => open.map(([x, y]) => { const X = c[0] + x * r, Y = c[1] + y * r, Z = c[2] + (Math.sqrt(1 - x * x - y * y) - x * lx - y * ly) * r; let best = 9, at = 0; for (let i = 0; i < n; i++) { const a = p[i * 3] * s, d = (a - X) ** 2 + (p[i * 3 + 1] - Y) ** 2 + (p[i * 3 + 2] - Z) ** 2; if (d < best && a > 0) { best = d; at = i; } } return at; }));
    return {alive: all(by), tri: Uint16Array.from(take), near: Uint16Array.from(all(more)), rim};
  }
  /* something that is to go with the face from now on */
  ride(r: Rider) { this.riders.push({...r, p0: (r.g.getAttribute("position").array as Float32Array).slice(), n0: Float32Array.from(r.g.getAttribute("normal").array)}); }
  /* a head cloth: its points near the skin go as the three nearest points of it go, and less and less further out (metres) */
  beside(g: THREE.BufferGeometry): Rider {
    const p = this.p0, a = g.getAttribute("position").array, FAR = .034, key = (x: number, y: number, z: number) => (Math.floor(x / FAR) + 50) * 10000 + (Math.floor(y / FAR) + 10) * 100 + Math.floor(z / FAR) + 50, cells = new Map<number, number[]>(), i: number[] = [], an: number[] = [], w: number[] = [], near = new Map<number, number[]>();
    for (const k of this.made.alive) { const c = key(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]), l = cells.get(c); if (l) l.push(k); else cells.set(c, [k]); }
    /* all the points of the skin in the cell of a place and in those round it */
    const round = (x: number, y: number, z: number) => { const c = key(x, y, z); let l = near.get(c); if (!l) { l = []; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (let q = -1; q < 2; q++) l.push(...cells.get(c + u * 10000 + v * 100 + q) || []); near.set(c, l); } return l; };
    for (let k = 0; k < a.length; k += 3) {
      const x = a[k], y = a[k + 1], z = a[k + 2]; if (y < 1.2 || z < -.04) continue; let A = FAR * FAR, B = A, C = A, I = -1, J = -1, K = -1;
      for (const n of round(x, y, z)) { const f = (p[n * 3] - x) ** 2 + (p[n * 3 + 1] - y) ** 2 + (p[n * 3 + 2] - z) ** 2; if (f >= C) continue; if (f < A) { C = B; K = J; B = A; J = I; A = f; I = n; } else if (f < B) { C = B; K = J; B = f; J = n; } else { C = f; K = n; } }
      const much = I < 0 ? 0 : step(FAR * .97, .010, Math.sqrt(A)); if (!much) continue; const part = [[I, A], [J, B], [K, C]].map(([n, f]) => n < 0 ? 0 : 1 / (Math.sqrt(f) + .002)), all = part[0] + part[1] + part[2]; i.push(k / 3); an.push(I, Math.max(J, 0), Math.max(K, 0)); w.push(...part.map(q => q / all * much));
    }
    return {g, i, an, w};
  }
  /* the skin as it is while the face is still */
  rest() { if (!this.moved) return; this.moved = false; for (const {g, p0, n0} of this.riders) { this.again(g, "position").set(p0); this.again(g, "normal").set(n0); } (this.skin.getAttribute("position").array as Float32Array).set(this.p0); (this.skin.getAttribute("normal").array as Float32Array).set(this.n0); this.off.fill(0); if (this.lash && this.hair0) { (this.lash.getAttribute("position").array as Float32Array).set(this.hair0); this.lash.getAttribute("position").needsUpdate = true; } this.tongue(0); this.send(); }
  /* the numbers of a piece, which are to be sent to the graphics card again. They belong to this figure alone (`own` in figure.ts) */
  private again(g: THREE.BufferGeometry, k: "position" | "normal") { const a = g.getAttribute(k) as THREE.BufferAttribute; a.needsUpdate = true; return a.array as Float32Array; }
  private send() { for (const k of ["position", "normal"]) { const a = this.skin.getAttribute(k) as THREE.BufferAttribute; a.clearUpdateRanges(); if (!due.has(a)) a.addUpdateRange(0, this.net.n * 3); a.needsUpdate = true; } }
  /* the tongue goes down with the jaw (it is drawn in the second colour of its piece) and spreads out in it, or one sees its straight sides from above when the head is bent; the upper teeth stay where they are, and one sees more of the row when the mouth is wide */
  private open = [0, 0];
  private tongue(jaw: number, wide = 0) {
    if (jaw === this.open[0] && wide === this.open[1]) return; this.open = [jaw, wide]; const p = this.teeth.getAttribute("position"), a = p.array as Float32Array, c = this.teeth.getAttribute("tint").array, o = this.jaw0;
    for (let i = 0, k = 0; i < a.length; i += 3, k += 4) if (c[k + 1] > 127) { a[i] = o[i] * (1 + .55 * Math.min(1, 3 * jaw) * step(.143, .116, o[i + 2])); a[i + 1] = o[i + 1] - OPEN * (o[i + 2] - JOINT[1]) * jaw; a[i + 2] = o[i + 2] + OPEN * (o[i + 1] - JOINT[0]) * .45 * jaw; } else a[i] = o[i] * (1 + .10 * wide); p.needsUpdate = true;
  }
  /* m = one number for each of FACE; press = how hard the left and the right eye are pressed shut; plain = how much of the look's own expression gives way: nobody is sad with a smile */
  show(m: Mood, plain = 0, press = [0, 0]) {
    const {off, p0, net, sum, w: much, expression: ex} = this, {near, tri} = this.made, {jaw, upL, upR, outL, outR, upper, lower} = PART, k0 = MUSCLES.length, p = this.skin.getAttribute("position").array as Float32Array, nor = this.skin.getAttribute("normal").array as Float32Array; off.fill(0); this.moved = true;
    much.set(m.subarray(0, k0));
    /* how far apart the lips are (metres). The lower one goes no further up than to the upper one; a gap as thin as a line is closed; and the lips stay together beside corners that are pulled down */
    const gap = much[jaw] * .0255 + much[upper] * .007 - much[lower] * .006; much[lower] += (gap - (gap < 0 ? Math.max(gap, -.0008) : gap * step(.0008, .0034, gap))) / .006; much[k0] = Math.max(0, Math.min(1, -(m[upL] + m[upR]) / 2)) * Math.max(0, 1 - m[jaw] * 8);
    if (ex && plain) for (let k = 0, j = 0; k < ex.at.length; k++, j += 3) { const i = ex.at[k] * 3; if (i < off.length) { off[i] -= plain * ex.d[j]; off[i + 1] -= plain * ex.d[j + 1]; off[i + 2] -= plain * ex.d[j + 2]; } }
    net.ways.forEach(({at, d}, q) => { const w = much[q]; if (w) for (let k = 0, j = 0; k < at.length; k++) { const i = at[k] * 3; off[i] += w * d[j++]; off[i + 1] += w * d[j++]; off[i + 2] += w * d[j++]; } });
    const {c, r, open} = this.eye, [lx, ly] = net.lean, ul = m[k0 + 2], ur = m[k0 + 3], tall = (Math.max(...open.map(q => q[1])) - Math.min(...open.map(q => q[1]))) || 1;
    /* a lid that closes meets the lower one where that is now */
    const meet = (w: number, u: number) => w > 0 ? w * (1 - Math.min(.8, Math.max(0, u) * RISE / tall)) : w, l = meet(m[k0], ul) * (1 - MEET * press[0]), rr = meet(m[k0 + 1], ur) * (1 - MEET * press[1]); if (l || rr) this.lids.add(off, l, rr);
    if (ul || ur) this.under.at.forEach((i, k) => { i *= 3; const s = p0[i] < 0 ? -1 : 1, w = this.under.w[k] * (s > 0 ? ul : ur); if (!w) return; const x = p0[i] * s - c[0], y = p0[i + 1] - c[1], z = p0[i + 2] - c[2] + x * lx + y * ly, a = RISE * w, q = 1 + SWELL * Math.max(0, w), C = Math.cos(a) * q, S = Math.sin(a) * q, X = x * q, Y = y * C + z * S, Z = z * C - y * S; off[i] += s * (X - x); off[i + 1] += Y - y; off[i + 2] += Z - X * lx - Y * ly - (z - x * lx - y * ly); });
    if (press[0] || press[1]) this.pinch.at.forEach((i, k) => { i *= 3; const s = p0[i] < 0 ? -1 : 1, w = s > 0 ? press[0] : press[1]; if (!w) return; const x = p0[i] * s - c[0], y = p0[i + 1] - c[1], z = p0[i + 2] - c[2] + x * lx + y * ly, q = 1 + this.pinch.b[k] * w, a = this.pinch.a[k] * w, C = Math.cos(a) * q, S = Math.sin(a) * q, X = x * q, Y = y * C + z * S, Z = z * C - y * S; off[i] += s * (X - x); off[i + 1] += Y - y; off[i + 2] += Z - X * lx - Y * ly - (z - x * lx - y * ly); });
    for (let i = 0; i < p0.length; i++) p[i] = p0[i] + off[i];
    /* the light: the same sums as three.js makes for the whole piece (computeVertexNormals), only round what moves */
    sum.fill(0);
    for (let k = 0; k < tri.length; k += 3) {
      const a = tri[k] * 3, b = tri[k + 1] * 3, e = tri[k + 2] * 3, ax = p[e] - p[b], ay = p[e + 1] - p[b + 1], az = p[e + 2] - p[b + 2], bx = p[a] - p[b], by = p[a + 1] - p[b + 1], bz = p[a + 2] - p[b + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
      sum[a] += x; sum[a + 1] += y; sum[a + 2] += z; sum[b] += x; sum[b + 1] += y; sum[b + 2] += z; sum[e] += x; sum[e + 1] += y; sum[e + 2] += z;
    }
    for (let k = 0; k < near.length; k++) { const i = near[k] * 3, q = 1 / (Math.hypot(sum[i], sum[i + 1], sum[i + 2]) || 1); nor[i] = sum[i] * q; nor[i + 1] = sum[i + 1] * q; nor[i + 2] = sum[i + 2] * q; }
    this.send(); this.tongue(m[jaw], Math.max(0, (m[outL] + m[outR]) / 2));
    for (const {g, i: I, an, w, p0, n0} of this.riders) {
      const q = this.again(g, "position"), l = this.again(g, "normal"), nb = this.n0;
      for (let k = 0, j = 0; k < I.length; k++, j += 3) {
        const i = I[k] * 3, a = an[j] * 3, b = an[j + 1] * 3, c = an[j + 2] * 3, u = w[j], v = w[j + 1], e = w[j + 2];
        for (let r = 0; r < 3; r++) { q[i + r] = p0[i + r] + off[a + r] * u + off[b + r] * v + off[c + r] * e; l[i + r] = n0[i + r] + (nor[a + r] - nb[a + r]) * u + (nor[b + r] - nb[b + r]) * v + (nor[c + r] - nb[c + r]) * e; }
      }
    }
    if (this.lash && this.hair && this.hair0) { const a = this.lash.getAttribute("position").array as Float32Array, o = new Float32Array(a.length); this.hair.add(o, l, rr); for (let i = 0; i < a.length; i++) a[i] = this.hair0[i] + o[i]; this.lash.getAttribute("position").needsUpdate = true; }
  }
  /* how far the edge of the lids has gone at each place round the opening (metres; x outwards from the nose) */
  edge(eye: 0 | 1): (i: number) => [number, number] { const s = eye ? -1 : 1, at = this.made.rim[eye], o = this.off; return i => [o[at[i] * 3] * s, o[at[i] * 3 + 1]]; }
}
