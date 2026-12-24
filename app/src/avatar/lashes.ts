/* The lashes with their mascara: a thick black line along the upper lid that swells towards the outer corner and ends in a short wing, a thinner one under the eye, and single hairs in three dimensions that grow out of the
   upper line, broad at the root and thin at the tip. Everything is one mesh. It is made here from the points of the band on the upper lid (`lash`, marks.py; never drawn itself) as it lies on this face with these eyes,
   so it follows every lid, however far it is closed, without shapes of its own in the files. Points are x = across, y = up, z = forward, in metres. */
import * as THREE from "three";
export const MASCARA = "#0b0605";
/* one kind: line = how thick the line is at the outer corner. n hairs from `from` to `to` along it (0 = the tip of the wing, 1 = the inner corner), the longest `len` long, `w` thick at the root. grow = how much shorter they get towards the inner corner,
   rise = how much they stand up over the lid instead of straight out, fan = how much they lean towards the temple, tuft = hairs that meet at their tips, low = short hairs on the lower lid, too, soon = under .9 they get shorter close to the outer corner already */
type Kind = {line: number; n: number; from: number; to: number; len: number; w: number; grow: number; rise: number; fan: number; tuft?: number; low?: number; soon?: number};
export const KINDS: Record<number, Kind> = {
  1: {line: .0105, n: 0, from: 0, to: 0, len: 0, w: 0, grow: 0, rise: 0, fan: 0},
  2: {line: .0080, n: 16, from: .10, to: .84, len: .0205, w: .0028, grow: .50, rise: .95, fan: .75},
  3: {line: .0112, n: 27, from: .08, to: .85, len: .0185, w: .0036, grow: .38, rise: .95, fan: .62, tuft: .42},
  4: {line: .0070, n: 15, from: .12, to: .83, len: .0125, w: .0022, grow: .45, rise: .90, fan: .55, low: 8},
  5: {line: .0095, n: 9, from: .06, to: .45, len: .0135, w: .0028, grow: .70, rise: .85, fan: .80},
  6: {line: .0110, n: 20, from: .07, to: .80, len: .0245, w: .0036, grow: .92, rise: .85, fan: .95, soon: .55},
  7: {line: .0112, n: 4, from: .09, to: .30, len: .0200, w: .0052, grow: .80, rise: .85, fan: .95},
};
const SIDES = 5, STEPS = 9, ROW = 6, WING = 9, STRIPS = 28, FLOORS = 23, LID = 34, COLS = WING + LID, LOWS = 19, WIDE = 7, LOWW = 5;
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
  /* the same place in another row of points, one for each point of the line */
  same(t: number, row: V3[], to: V3) { const {far} = this, s = Math.max(0, Math.min(1, t)) * far[far.length - 1]; let i = 1; while (i < row.length - 1 && far[i] < s) i++; return to.copy(row[i - 1]).lerp(row[i], (s - far[i - 1]) / (far[i] - far[i - 1] || 1)).normalize(); }
  way(t: number, to: V3) { return this.at(t + .05, to).sub(this.at(t - .05, back)).normalize(); }
}
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const UP = new THREE.Vector3(0, 1, 0), back = new THREE.Vector3(), root = new THREE.Vector3(), F = new THREE.Vector3(), T = new THREE.Vector3(), U = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3(), n3 = new THREE.Vector3(), path = Array.from({length: STEPS}, () => new THREE.Vector3());
/* an eyeball: its middle (of the left one), its radius and where the lids lie, 36 places round from above the outer corner over the top (figure.ts, Eye) */
type Ball = {c: number[]; r: number; open: number[][]};
type Pts = ArrayLike<number>;
/* The lashes of one figure. `fit` when the look has changed, with the eyes open (behind glasses the hairs are shorter and lean out less, so that they do not touch them); `follow` for every picture where the lids may have moved: the hairs are written into the same arrays, and only if the band is somewhere else than last time */
export class Lashes {
  geometry = new THREE.BufferGeometry();
  private kind = 0; private rows: number[][][] = []; private ball: Ball = {c: [0, 0, 0], r: 1, open: []}; private lines: Line[] = []; private lows: Line[] = []; private rim: number[][] = []; private skins: number[][] = []; private near = [0, 1].map(() => Array.from({length: STRIPS * FLOORS}, (): number[] => [])); private room = 1; private full = 1; private high = 0; private deep = 1; private was = "";
  fit(kind: number, index: Pts, band: Pts, skin: Pts, normal: Pts, ball: Ball, glasses = false, full = 1) {
    this.full = full; this.room = glasses ? .64 : 1; const K = KINDS[kind], hairs = 2 * (K.n + (K.low || 0)), sheets = [0, 1].flatMap(e => [[COLS, WIDE, e], [LOWS, LOWW, 1 - e]]); if (!this.rows.length) this.rows = bandRows(index);
    if (kind !== this.kind) {
      const hairy = hairs * STEPS * SIDES, n = hairy + sheets.reduce((a, q) => a + q[0] * q[1], 0), idx: number[] = []; for (let h = 0; h < hairs; h++) for (let k = 0; k < STEPS - 1; k++) for (let s = 0; s < SIDES; s++) { const a = (h * STEPS + k) * SIDES, b = a + SIDES, e = (s + 1) % SIDES; idx.push(a + s, a + e, b + s, a + e, b + e, b + s); }
      let o = hairy; for (const [m, w, flip] of sheets) { for (let i = 0; i < m - 1; i++) for (let j = 0; j < w - 1; j++) { const a = o + i * w + j, b = a + w; idx.push(...(flip ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, a + 1, b + 1, b])); } o += m * w; }
      this.geometry.dispose(); const g = this.geometry = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("rest", g.getAttribute("position")); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute("tint", new THREE.BufferAttribute(new Uint8Array(n * 4).fill(255), 4, true)); g.setAttribute("huv", new THREE.BufferAttribute(new Uint8Array(n * 2), 2, true)); g.setIndex(idx);
      this.kind = kind; this.lines = this.rows.map(r => new Line(r.length)); this.lows = this.rows.map(() => new Line(LOWS));
    }
    const {c, r, open} = ball, count = skin.length / 3; this.ball = ball; this.was = "";
    /* the skin round each eye that the hairs must stay in front of, and on it the edge of the lower lid from the outer corner and in */
    this.skins = [1, -1].map(s => { const q: number[] = []; for (let i = 0; i < count; i++) if (Math.abs(skin[i * 3] * s - c[0]) < .055 && Math.abs(skin[i * 3 + 1] - c[1]) < .045 && skin[i * 3 + 2] > 0 && normal[i * 3 + 2] > .02) q.push(i); return q; });
    this.rim = [1, -1].map((s, e) => Array.from({length: 19}, (_, j) => { const [x, y] = open[34 - j], X = s * (c[0] + x * r), Y = c[1] + y * r, Z = c[2] + Math.sqrt(1 - x * x - y * y) * r; let b = 0, d = 9; for (const i of this.skins[e]) { const w = (skin[i * 3] - X) ** 2 + (skin[i * 3 + 1] - Y) ** 2 + (skin[i * 3 + 2] - Z) ** 2; if (w < d) { d = w; b = i; } } return b; }));
    this.high = this.edge(band); this.deep = Math.max(.001, this.high - c[1] - r * open[25][1]); this.follow(band, skin, normal);
  }
  private strip(x: number, s: number) { return Math.max(0, Math.min(STRIPS - 1, Math.floor((x * s - this.ball.c[0] + .056) / .004))); }
  /* lifts a point out in front of the skin */
  private free(p: V3, e: number, off: number, skin: Pts, normal: Pts) {
    let b = -1, d = 9; const m = this.strip(p.x, e ? -1 : 1), f = this.floor(p.y); for (let j = Math.max(0, m - 1); j <= Math.min(STRIPS - 1, m + 1); j++) for (let l = Math.max(0, f - 1); l <= Math.min(FLOORS - 1, f + 1); l++) for (const i of this.near[e][j * FLOORS + l]) if (normal[i * 3 + 2] > .25) { const q = (skin[i * 3] - p.x) ** 2 + (skin[i * 3 + 1] - p.y) ** 2; if (q < d) { d = q; b = i * 3; } }
    if (b >= 0) p.z = Math.max(p.z, skin[b + 2] - (normal[b] * (p.x - skin[b]) + normal[b + 1] * (p.y - skin[b + 1])) / normal[b + 2] + off);
  }
  /* the same for the thick line, which must not be cut by the folds at the corner of the eye: in front of all the skin within 3 mm, the nearer the more */
  private over3(p: V3, e: number, off: number, skin: Pts, normal: Pts) {
    let z = p.z; const m = this.strip(p.x, e ? -1 : 1), f = this.floor(p.y); for (let j = Math.max(0, m - 1); j <= Math.min(STRIPS - 1, m + 1); j++) for (let l = Math.max(0, f - 1); l <= Math.min(FLOORS - 1, f + 1); l++) for (const i of this.near[e][j * FLOORS + l]) { const k = i * 3, x = p.x - skin[k], y = p.y - skin[k + 1]; if (y > .003 || y < -.003 || x > .003 || x < -.003) continue; const d = Math.sqrt(x * x + y * y); if (d < .003) z = Math.max(z, skin[k + 2] - Math.max(-.002, Math.min(.002, (normal[k] * x + normal[k + 1] * y) / Math.max(.2, normal[k + 2]))) - .12 * d + off); } p.z = z;
  }
  /* The two edges of the thick line, column by column from the tip of the wing in, and the line itself, a little rounded, after the hairs in the arrays */
  private lowEdge = Array.from({length: COLS}, () => new THREE.Vector3()); private topEdge = Array.from({length: COLS}, () => new THREE.Vector3()); private over = Array.from({length: COLS}, () => new THREE.Vector3());
  private paintOn(e: number, band: Pts, skin: Pts, normal: Pts, eye: V3, open: number) {
    const K = KINDS[this.kind], {lowEdge: L, topEdge: H} = this, g = this.geometry, rows = this.rows[e], thick = K.line * this.full * (.52 + .48 * open), rim = this.brim, lid = (i: number, to: V3) => to.copy(rim[i]);
    rim.forEach((p, i) => p.fromArray(band as number[], rows[WING + i][0] * 3)); this.heal();
    /* which way is up over the lid. The first points at the outer corner lie close together, so the direction there is that of the points a little further in, and turned upwards, so that the line runs out into the wing without a bend */
    for (let i = 0; i < LID; i++) { const m = Math.max(4, Math.min(LID - 4, i)), t = i / (LID - 1), u = this.over[WING + i]; lid(i, L[WING + i]); T.copy(lid(m + 3, n3)).sub(lid(m - 4, back)).normalize(); F.copy(lid(m, back)).sub(eye).normalize(); u.crossVectors(F, T).normalize(); if (!e) u.negate(); u.lerp(UP, .55 * open * (1 - ss(0, .40, t))).normalize(); }
    for (let i = 0; i < LID; i++) { const t = i / (LID - 1); H[WING + i].copy(L[WING + i]).addScaledVector(this.over[WING + i], .0007 + (thick - .0007) * (1 - ss(.10, .86, t)) ** 1.15); }
    /* the wing: short, broad where it leaves the corner, and it turns up */
    const c = L[WING], h = H[WING], tip = root.fromArray(band as number[], rows[0][0] * 3).sub(c).multiplyScalar(1.05); tip.y += .0050 * (.4 + .6 * open); tip.add(c);
    for (let i = 0; i < WING; i++) { const t = 1 - i / WING, sag = Math.sin(Math.PI * t); L[i].copy(c).lerp(tip, t); L[i].y -= .0014 * sag; H[i].copy(h).lerp(tip, t); H[i].y -= .0006 * sag; this.over[i].copy(this.over[WING]); }
    const low = this.lows[e]; low.pts.forEach((p, i) => p.fromArray(skin as number[], this.rim[e][i] * 3)); low.measure();
    const pos = g.getAttribute("position").array as Float32Array, nor = g.getAttribute("normal").array as Float32Array, all = COLS * WIDE + LOWS * LOWW; let v = pos.length - (2 - e) * all * 3;
    const sheet = (m: number, w: number, at: (i: number, j: number, to: V3) => number) => {
      const o = v, p3 = (a: number, b: number, to: V3) => to.fromArray(pos, o + (Math.max(0, Math.min(m - 1, a)) * w + Math.max(0, Math.min(w - 1, b))) * 3);
      for (let i = 0; i < m; i++) for (let j = 0; j < w; j++, v += 3) { const f = j / (w - 1), lift = at(i, f, A); if (lift) this.over3(A, e, .0004, skin, normal); A.z += lift * 4 * f * (1 - f); A.toArray(pos, v); }
      for (let q = 0; q < 2; q++) for (let j = 0; j < w; j++) { let was = pos[o + j * 3 + 2]; for (let i = 1; i < m - 1; i++) { const k = o + (i * w + j) * 3 + 2, now = pos[k]; pos[k] = Math.max(now, (was + 2 * now + pos[k + w * 3]) / 4); was = now; } }
      for (let i = 0; i < m; i++) for (let j = 0; j < w; j++) { T.copy(p3(i + 1, j, n3)).sub(p3(i - 1, j, back)); U.copy(p3(i, j + 1, n3)).sub(p3(i, j - 1, back)); n3.crossVectors(T, U).normalize(); if (n3.z < 0) n3.negate(); n3.toArray(nor, o + (i * w + j) * 3); }
    };
    sheet(COLS, WIDE, (i, f, to) => { to.copy(L[i]).lerp(H[i], f); return .0002 + .2 * L[i].distanceTo(H[i]); });
    /* under the eye: thickest near the outer corner, gone before the inner one, and inside the head when the lids meet */
    sheet(LOWS, LOWW, (i, f, to) => { const t = i / (LOWS - 1) * .86; low.at(t, to); low.way(t, T); F.copy(to).sub(eye).normalize(); U.crossVectors(F, T).normalize(); if (U.y > 0) U.negate(); const w = thick * .40 * open * (1 - ss(.05, 1, t)) ** 1.2 * ss(-.04, .10, t); to.addScaledVector(U, w * f - .0014 * open); if (open < .1) to.copy(eye); return open < .1 ? 0 : .1 * w; });
  }
  /* the edge of the upper lid. When it is shut a few points of the band lie deep inside the head (up to 5 cm): they are laid between the good ones beside them */
  private brim = Array.from({length: LID}, () => new THREE.Vector3());
  private heal() {
    const p = this.brim, z = p.map(q => q.z), top = (a: number, b: number) => Math.max(...z.slice(Math.max(0, a), b)), sunk = z.map((v, i) => i > 0 && i < LID - 1 && v < Math.min(top(i - 3, i), top(i + 1, i + 4)) - .004);
    for (let i = 1; i < LID - 1; i++) if (sunk[i]) { let b = i; while (sunk[b]) b++; for (let k = i; k < b; k++) p[k].copy(p[i - 1]).lerp(p[b], (k - i + 1) / (b - i + 1)); i = b; }
  }
  private floor(y: number) { return Math.max(0, Math.min(FLOORS - 1, Math.floor((y - this.ball.c[1] + .046) / .004))); }
  /* how high the middle of the upper lid's edge is */
  private edge(band: Pts) { const r = this.rows[0]; return band[r[WING + 17][0] * 3 + 1]; }
  follow(band: Pts, skin: Pts, normal: Pts) {
    const K = KINDS[this.kind], g = this.geometry; if (!K) return;
    let was = ""; for (const r of this.rows) for (const i of [0, WING + 6, WING + 17, WING + 28]) was += band[r[i][0] * 3 + 1].toFixed(5) + ","; for (const r of this.rim) was += skin[r[9] * 3 + 1].toFixed(5) + ","; if (was === this.was) return; this.was = was;
    /* the skin sorted into squares of 4 mm as it lies now, so that only the points nearby are searched */
    this.skins.forEach((q, e) => { const near = this.near[e]; for (const n of near) n.length = 0; for (const i of q) near[this.strip(skin[i * 3], e ? -1 : 1) * FLOORS + this.floor(skin[i * 3 + 1])].push(i); });
    const pos = g.getAttribute("position").array as Float32Array, nor = g.getAttribute("normal").array as Float32Array, {c} = this.ball; let v = 0;
    /* as a lid closes it turns round the eyeball, and the hairs with it: from standing up over the eye to lying out and down */
    const shut = Math.max(0, Math.min(1, (this.high - this.edge(band)) / this.deep)), turn = shut * shut, open = 1 - turn;
    this.rows.forEach((grid, e) => {
      const s = e ? -1 : 1, roll = dice(70 + this.kind), line = this.lines[e], eye = n3.clone().set(s * c[0], c[1], c[2]);
      this.paintOn(e, band, skin, normal, eye, open); line.pts.forEach((p, i) => p.copy(this.lowEdge[i]).lerp(this.topEdge[i], .6)); line.measure();
      /* a hair starts along A and has turned to B at its tip */
      const hair = (len: number, w: number) => {
        path[0].copy(root); for (let k = 1; k < STEPS; k++) { const t = (k - .5) / (STEPS - 1), p = path[k]; dir.copy(A).lerp(B, t * (.6 + .4 * t)).normalize(); p.copy(path[k - 1]).addScaledVector(dir, len / (STEPS - 1));
          this.free(p, e, .0010, skin, normal); }
        side.crossVectors(B, A).normalize();
        for (let k = 0; k < STEPS; k++) { const p = path[k], r = w / 2 * (1 - .95 * (k / (STEPS - 1)) ** .75); dir.copy(path[Math.min(k + 1, STEPS - 1)]).sub(path[Math.max(k - 1, 0)]).normalize(); up.crossVectors(dir, side).normalize();
          for (let j = 0; j < SIDES; j++, v += 3) { const q = j / SIDES * 2 * Math.PI; n3.copy(side).multiplyScalar(Math.cos(q)).addScaledVector(up, Math.sin(q)); n3.toArray(nor, v); pos[v] = p.x + n3.x * r; pos[v + 1] = p.y + n3.y * r; pos[v + 2] = p.z + n3.z * r; } }
      };
      for (let i = 0; i < K.n; i++) {
        const t = K.from + (K.to - K.from) * (i / (K.n - 1) + (roll() - .5) * .35 / K.n), inner = Math.max(0, (t - .15) / .85); line.at(t, root); line.same(t, this.over, U);
        /* F = straight out from the eyeball, U = over the lid */
        F.copy(root).sub(eye).normalize();
        const len = K.len * this.room * (1 - K.grow * inner ** (K.soon || .9)) * (t < .16 && this.kind !== 7 ? .80 + (t - .06) * 2 : 1) * (.88 + .24 * roll()) * (1 - .75 * turn * ss(.68, .84, t)), lean = s * (K.fan * this.room * (1 - 1.1 * inner) + (K.tuft ? K.tuft * ((i % 3) - 1) * .55 : 0) + (roll() - .5) * .14);
        A.copy(F).multiplyScalar(.75).addScaledVector(U, .45 * open - .55 * turn); A.x += lean * 1.15; A.normalize(); B.copy(F).multiplyScalar(.30 + .35 * turn).addScaledVector(U, K.rise * open - .30 * turn); B.x += lean * .62; B.normalize();
        root.addScaledVector(F, -.0004); hair(len, K.w * (.85 + .3 * roll()) * (1 - .55 * inner));
      }
      if (K.low) { const low = this.lows[e];
        for (let i = 0; i < K.low; i++) { const t = .20 + .58 * (i + .4 * roll()) / K.low, lean = s * .75 * (1 - 1.3 * t); low.at(t, root); low.way(t, T); F.copy(root).sub(eye).normalize(); U.crossVectors(F, T).normalize(); if (U.y > 0) U.negate();
          A.copy(F).addScaledVector(U, .5); A.x += lean * .5; A.normalize(); B.copy(F).multiplyScalar(.45).addScaledVector(U, .8); B.x += lean; B.normalize(); root.addScaledVector(U, .0012); hair(.0062 * (1 - .45 * t) * (.85 + .3 * roll()), .00072); } }
    });
    g.getAttribute("position").needsUpdate = g.getAttribute("normal").needsUpdate = true;
  }
  dispose() { this.geometry.dispose(); }
}
