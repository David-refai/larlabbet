/* The lashes: single hairs in three dimensions, thick at the root and thin at the tip, which grow out of the dark band on the upper lid (`lash`, marks.py) and bend upwards.
   They are built here from the band as it lies on this face with these eyes, so they follow every lid, however far it is closed, without shapes of their own in the files.
   Points are x = across, y = up, z = forward, in metres. */
import * as THREE from "three";
/* one kind: n hairs from `from` to `to` along the band (0 = the tip of the wing, 1 = the inner corner), the longest `len` long, `w` thick at the root. grow = how much shorter they get towards the inner corner,
   rise = how much they stand up over the lid instead of straight out, fan = how much they lean towards the temple, tuft = hairs that meet at their tips, low = short hairs on the lower lid, too, bare = the band is not drawn, so the hairs start at the very edge of the lid, soon = under .9 they get shorter close to the outer corner already */
type Kind = {n: number; from: number; to: number; len: number; w: number; grow: number; rise: number; fan: number; tuft?: number; low?: number; bare?: boolean; soon?: number};
export const KINDS: Record<number, Kind> = {
  2: {n: 16, from: .09, to: .84, len: .0205, w: .00165, grow: .50, rise: .95, fan: .75},
  3: {n: 27, from: .07, to: .85, len: .0185, w: .00245, grow: .38, rise: .95, fan: .62, tuft: .42},
  4: {n: 15, from: .12, to: .83, len: .0125, w: .00135, grow: .45, rise: .90, fan: .55, low: 8},
  5: {n: 9, from: .00, to: .42, len: .0135, w: .00140, grow: .70, rise: .85, fan: .80, bare: true},
  6: {n: 20, from: .06, to: .80, len: .0245, w: .00235, grow: .92, rise: .85, fan: .95, soon: .55},
  7: {n: 4, from: .08, to: .30, len: .0200, w: .00360, grow: .80, rise: .85, fan: .95},
};
const SIDES = 5, STEPS = 9, ROW = 6, WING = 9, STRIPS = 28;
type V3 = THREE.Vector3;
/* the points of the band as rows from the tip of the wing to the inner corner, ROW points across the band from the lid's edge and up; the left half of the face first. The files keep the triangles in the order they were made (marks.py) */
function bandRows(idx: ArrayLike<number>): number[][][] {
  const half = idx.length / 2, cells = half / 6, rows = cells / (ROW - 1);
  return [0, half].map(o => {
    const at = (cell: number, k: number) => idx[o + cell * 3 + k], first = at(0, 0) === at(cells, 0) ? 0 : 2, out: number[][] = [];
    for (let i = 0; i <= rows; i++) { const r = Math.min(i, rows - 1), row: number[] = []; for (let j = 0; j < ROW; j++) { const c = Math.min(j, ROW - 2), cell = r * (ROW - 1) + c; row.push(i < rows ? j < ROW - 1 ? at(cell, first) : at(cell, 1) : j ? at(r * (ROW - 1) + j - 1, 2 - first) : at(cells + cell, 2 - first)); } out.push(row); }
    return out;
  });
}
/* a line through points that move: a point at t (0..1) of its length, and which way it goes there */
class Line {
  pts: V3[]; private far: number[];
  constructor(n: number) { this.pts = Array.from({length: n}, () => new THREE.Vector3()); this.far = Array(n).fill(0); }
  measure() { for (let i = 1; i < this.pts.length; i++) this.far[i] = this.far[i - 1] + this.pts[i].distanceTo(this.pts[i - 1]); return this; }
  at(t: number, to: V3) { const {pts, far} = this, s = Math.max(0, Math.min(1, t)) * far[far.length - 1]; let i = 1; while (i < pts.length - 1 && far[i] < s) i++; return to.copy(pts[i - 1]).lerp(pts[i], (s - far[i - 1]) / (far[i] - far[i - 1] || 1)); }
  way(t: number, to: V3) { return this.at(t + .05, to).sub(this.at(t - .05, back)).normalize(); }
}
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const back = new THREE.Vector3(), root = new THREE.Vector3(), F = new THREE.Vector3(), T = new THREE.Vector3(), U = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3(), n3 = new THREE.Vector3(), path = Array.from({length: STEPS}, () => new THREE.Vector3());
/* an eyeball: its middle (of the left one), its radius and where the lids lie, 36 places round from above the outer corner over the top (figure.ts, Eye) */
type Ball = {c: number[]; r: number; open: number[][]};
type Pts = ArrayLike<number>;
/* The lashes of one figure. `fit` when the look has changed, with the eyes open (behind glasses the hairs are shorter and lean out less, so that they do not touch them); `follow` for every picture where the lids may have moved: the hairs are written into the same arrays, and only if the band is somewhere else than last time */
export class Lashes {
  geometry = new THREE.BufferGeometry();
  private kind = 0; private rows: number[][][] = []; private ball: Ball = {c: [0, 0, 0], r: 1, open: []}; private lines: Line[] = []; private lows: Line[] = []; private rim: number[][] = []; private near: number[][][] = []; private room = 1; private high = 0; private deep = 1; private was = "";
  fit(kind: number, index: Pts, band: Pts, skin: Pts, normal: Pts, ball: Ball, glasses = false) {
    this.room = glasses ? .68 : 1; const K = KINDS[kind], hairs = 2 * (K.n + (K.low || 0)); if (!this.rows.length) this.rows = bandRows(index);
    if (kind !== this.kind) {
      const n = hairs * STEPS * SIDES, idx: number[] = []; for (let h = 0; h < hairs; h++) for (let k = 0; k < STEPS - 1; k++) for (let s = 0; s < SIDES; s++) { const a = (h * STEPS + k) * SIDES, b = a + SIDES, e = (s + 1) % SIDES; idx.push(a + s, a + e, b + s, a + e, b + e, b + s); }
      this.geometry.dispose(); const g = this.geometry = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("rest", g.getAttribute("position")); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute("tint", new THREE.BufferAttribute(new Uint8Array(n * 4).fill(255), 4, true)); g.setAttribute("huv", new THREE.BufferAttribute(new Uint8Array(n * 2), 2, true)); g.setIndex(idx);
      this.kind = kind; this.lines = this.rows.map(r => new Line(K.bare ? r.length - WING : r.length)); this.lows = this.rows.map(() => new Line(19));
    }
    const {c, r, open} = ball, count = skin.length / 3; this.ball = ball; this.was = "";
    /* the skin round each eye that the hairs must stay in front of, sorted into strips 4 mm wide, and on it the edge of the lower lid from the outer corner and in */
    this.near = [1, -1].map(s => { const q: number[][] = Array.from({length: STRIPS}, () => []); for (let i = 0; i < count; i++) if (Math.abs(skin[i * 3] * s - c[0]) < .055 && Math.abs(skin[i * 3 + 1] - c[1]) < .045 && skin[i * 3 + 2] > 0 && normal[i * 3 + 2] > .25) q[this.strip(skin[i * 3], s)].push(i); return q; });
    this.rim = K.low ? [1, -1].map((s, e) => Array.from({length: 19}, (_, j) => { const [x, y] = open[34 - j], X = s * (c[0] + x * r), Y = c[1] + y * r, Z = c[2] + Math.sqrt(1 - x * x - y * y) * r; let b = 0, d = 9; for (const q of this.near[e]) for (const i of q) { const w = (skin[i * 3] - X) ** 2 + (skin[i * 3 + 1] - Y) ** 2 + (skin[i * 3 + 2] - Z) ** 2; if (w < d) { d = w; b = i; } } return b; })) : [];
    this.high = this.edge(band); this.deep = Math.max(.001, this.high - c[1] - r * open[25][1]); this.follow(band, skin, normal);
  }
  private strip(x: number, s: number) { return Math.max(0, Math.min(STRIPS - 1, Math.floor((x * s - this.ball.c[0] + .056) / .004))); }
  /* how high the middle of the upper lid's edge is */
  private edge(band: Pts) { const r = this.rows[0]; return band[r[WING + 17][0] * 3 + 1]; }
  follow(band: Pts, skin: Pts, normal: Pts) {
    const K = KINDS[this.kind], g = this.geometry; if (!K) return;
    let was = ""; for (const r of this.rows) for (const i of [0, WING + 6, WING + 17, WING + 28]) was += band[r[i][0] * 3 + 1].toFixed(5) + ","; if (K.low) for (const r of this.rim) was += skin[r[9] * 3 + 1].toFixed(5) + ","; if (was === this.was) return; this.was = was;
    const pos = g.getAttribute("position").array as Float32Array, nor = g.getAttribute("normal").array as Float32Array, {c} = this.ball; let v = 0;
    /* as a lid closes it turns round the eyeball, and the hairs with it: from standing up over the eye to lying out and down */
    const shut = Math.max(0, Math.min(1, (this.high - this.edge(band)) / this.deep)), turn = shut * shut, open = 1 - turn;
    this.rows.forEach((grid, e) => {
      const s = e ? -1 : 1, roll = dice(70 + this.kind), line = this.lines[e], near = this.near[e], eye = n3.clone().set(s * c[0], c[1], c[2]);
      line.pts.forEach((p, i) => { if (K.bare) p.fromArray(band as number[], grid[i + WING][1] * 3); else p.fromArray(band as number[], grid[i][3] * 3).lerp(back.fromArray(band as number[], grid[i][4] * 3), .5); }); line.measure();
      /* a hair starts along A and has turned to B at its tip */
      const hair = (len: number, w: number) => {
        path[0].copy(root); for (let k = 1; k < STEPS; k++) { const t = (k - .5) / (STEPS - 1), p = path[k]; dir.copy(A).lerp(B, t * (.6 + .4 * t)).normalize(); p.copy(path[k - 1]).addScaledVector(dir, len / (STEPS - 1));
          let b = -1, d = 9; const m = this.strip(p.x, s); for (let j = Math.max(0, m - 1); j <= Math.min(STRIPS - 1, m + 1); j++) for (const i of near[j]) { const q = (skin[i * 3] - p.x) ** 2 + (skin[i * 3 + 1] - p.y) ** 2; if (q < d) { d = q; b = i * 3; } }
          if (b >= 0 && normal[b + 2] > .1) p.z = Math.max(p.z, skin[b + 2] - (normal[b] * (p.x - skin[b]) + normal[b + 1] * (p.y - skin[b + 1])) / normal[b + 2] + .0010); }
        side.crossVectors(B, A).normalize();
        for (let k = 0; k < STEPS; k++) { const p = path[k], r = w / 2 * (1 - .93 * (k / (STEPS - 1)) ** 1.6); dir.copy(path[Math.min(k + 1, STEPS - 1)]).sub(path[Math.max(k - 1, 0)]).normalize(); up.crossVectors(dir, side).normalize();
          for (let j = 0; j < SIDES; j++, v += 3) { const q = j / SIDES * 2 * Math.PI; n3.copy(side).multiplyScalar(Math.cos(q)).addScaledVector(up, Math.sin(q)); n3.toArray(nor, v); pos[v] = p.x + n3.x * r; pos[v + 1] = p.y + n3.y * r; pos[v + 2] = p.z + n3.z * r; } }
      };
      for (let i = 0; i < K.n; i++) {
        const t = K.from + (K.to - K.from) * (i / (K.n - 1) + (roll() - .5) * .35 / K.n), inner = Math.max(0, (t - .15) / .85); line.at(t, root); line.way(t, T);
        /* F = straight out from the eyeball, U = over the lid */
        F.copy(root).sub(eye).normalize(); U.crossVectors(F, T).normalize(); if (U.y < 0) U.negate();
        const len = K.len * this.room * (1 - K.grow * inner ** (K.soon || .9)) * (t < .16 && this.kind !== 7 ? .80 + (t - .06) * 2 : 1) * (.88 + .24 * roll()) * (1 - .75 * turn * ss(.68, .84, t)), lean = s * (K.fan * this.room * (1 - 1.1 * inner) + (K.tuft ? K.tuft * ((i % 3) - 1) * .55 : 0) + (roll() - .5) * .14);
        A.copy(F).multiplyScalar(.75).addScaledVector(U, .45 * open - .55 * turn); A.x += lean * 1.15; A.normalize(); B.copy(F).multiplyScalar(.30 + .35 * turn).addScaledVector(U, K.rise * open - .30 * turn); B.x += lean * .62; B.normalize();
        root.addScaledVector(F, -.0004); hair(len, K.w * (.85 + .3 * roll()) * (1 - .3 * inner));
      }
      if (K.low) { const low = this.lows[e]; low.pts.forEach((p, i) => p.fromArray(skin as number[], this.rim[e][i] * 3)); low.measure();
        for (let i = 0; i < K.low; i++) { const t = .20 + .58 * (i + .4 * roll()) / K.low, lean = s * .75 * (1 - 1.3 * t); low.at(t, root); low.way(t, T); F.copy(root).sub(eye).normalize(); U.crossVectors(F, T).normalize(); if (U.y > 0) U.negate();
          A.copy(F).addScaledVector(U, .5); A.x += lean * .5; A.normalize(); B.copy(F).multiplyScalar(.45).addScaledVector(U, .8); B.x += lean; B.normalize(); root.addScaledVector(U, .0012); hair(.0062 * (1 - .45 * t) * (.85 + .3 * roll()), .00072); } }
    });
    g.getAttribute("position").needsUpdate = g.getAttribute("normal").needsUpdate = true;
  }
  dispose() { this.geometry.dispose(); }
}
