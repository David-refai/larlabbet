/* A skirt between two legs that go far apart. Its points follow the thighs and the shins, and those in the middle follow a part of each leg: they lie on a straight line from one leg to the other. In a long
   step or a crouch that line goes through the leg in front, so the knee came out through the cloth. A real skirt is carried by the leg that pushes it furthest out, in front by the one and at the back by the other
   (`carried`), and it lies round the legs: no point is nearer to the middle of a leg than its skin (`out`), or than it is in the stance (tights, and a narrow skirt at the side of a leg).
   All of it is plain numbers in long arrays, because it is done for every picture of a walk, also on a phone. */
import {Mesh, BufferAttribute, BufferGeometry, Matrix4, SkinnedMesh, type Material} from "three";

/* a thigh or a shin: a line from one end to the other (in the stance of the file), and how thick the leg is at each of PLACES places along it */
type Limb = {joint: number; from: number[]; to: number[]; r: Float32Array};
/* the same at one moment: A = where it begins, d = from there to its end, l2 = how long that is, times itself, o = where its joint's numbers begin */
type Line = {A: number[]; d: number[]; l2: number; o: number; r: Float32Array};
const PLACES = 12, ROOM = .005, SOFT = .004, WIDE = .016, SIDES = ["L", "R"], MIDDLE = -.03;
/* measured on the skin itself, so it fits every build. `ends` = the heights of the hip, the knee and the ankle */
function limbs(skin: BufferGeometry, names: string[], ends: number[]): Limb[] {
  const p = skin.getAttribute("position").array, si = skin.getAttribute("skinIndex").array, sw = skin.getAttribute("skinWeight").array, half = (sw instanceof Uint8Array ? 255 : 1) / 2, out: Limb[] = [];
  for (const q of SIDES) for (const [k, n] of ["leg", "shin"].entries()) {
    const joint = names.indexOf(n + q), top = ends[k], end = ends[k + 1], mine: number[] = [];
    for (let i = 0; i < p.length / 3; i++) { let w = 0; for (let j = i * 4; j < i * 4 + 4; j++) if (si[j] === joint) w += sw[j]; if (w > half && p[i * 3 + 1] > end - .01 && p[i * 3 + 1] < top + .01) mine.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); }
    /* the middle of the leg near both ends of what there is of it, and the line through them */
    const ys = mine.filter((_, i) => i % 3 === 1), y0 = Math.max(...ys) - .02, y1 = Math.min(...ys) + .02, mid = (y: number) => { let a = 9, b = -9, c = 9, d = -9; for (let i = 0; i < mine.length; i += 3) if (Math.abs(mine[i + 1] - y) < .02) { a = Math.min(a, mine[i]); b = Math.max(b, mine[i]); c = Math.min(c, mine[i + 2]); d = Math.max(d, mine[i + 2]); } return [(a + b) / 2, (c + d) / 2]; };
    const a = mid(y0), b = mid(y1), on = (y: number) => { const u = (y0 - y) / (y0 - y1); return [a[0] + (b[0] - a[0]) * u, y, a[1] + (b[1] - a[1]) * u]; }, r = new Float32Array(PLACES);
    for (let i = 0; i < mine.length; i += 3) { const [x, , z] = on(mine[i + 1]), j = Math.max(0, Math.min(PLACES - 1, Math.round((top - mine[i + 1]) / (top - end) * (PLACES - 1)))); r[j] = Math.max(r[j], Math.hypot(mine[i] - x, mine[i + 2] - z)); }
    /* above the thighs of the file, which end inside the clothes, they go on as they were */
    for (let j = PLACES - 2; j >= 0; j--) r[j] ||= r[j + 1]; for (let j = 1; j < PLACES; j++) r[j] ||= r[j - 1]; out.push({joint, from: on(top), to: on(end), r: r.map(v => v + ROOM)});
  }
  return out;
}
/* 0 at a, 1 at b, softly */
const between = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/* how much a point goes with the leg that carries it further out (0..1), when it went with it by `w` before and that leg takes it `far` metres further than the other one */
const TAIL = .05, carried = (w: number, far: number) => { const k = .3 + .7 * Math.exp(-far / .10), a = TAIL ** k; return ((w + TAIL) ** k - a) / ((1 + TAIL) ** k - a); };
const thick = (r: Float32Array, u: number) => { const f = u * (PLACES - 1), j = Math.min(PLACES - 2, Math.floor(f)); return r[j] + (r[j + 1] - r[j]) * (f - j); };

/* the skirt as it hangs in one moment: a mesh of its own beside the real one. `lay` moves it to where the joints are now and gives it new light.
   A dress, and a coat with a skirt, has sleeves too, and they need what the shader does at the elbow and on the shoulder (shade.ts), which only a piece that hangs on the joints gets. So the sleeves are drawn by the joints as when the
   figure stands (`sleeves`), and the rest is laid here. One row of triangles is drawn by both, and beside it the new light goes over into the old one, over RINGS rows of points. `whole` = all of it as it hangs, for the picture that legs are
   measured against (veil.ts) */
const RINGS = 8;
export class Skirt {
  mesh: Mesh; sleeves: SkinnedMesh | null = null; readonly whole: BufferGeometry; private fresh: Float32Array | null = null; private old: Float32Array | null = null; private limbs: Limb[]; private leg: number[]; private legs: Float32Array; private side: Float32Array; private M: Float32Array; private m = new Matrix4(); private index: ArrayLike<number>; private bend: number; private hips: number[]; readonly short: number; readonly hem: number;
  /* ends = how high the hip, the knee and the ankle are in the stance of the file. tights = the corners of the tights that are sewn into a skirt, [the first, how many]: they are no cloth that hangs, they go with their legs */
  constructor(readonly of: SkinnedMesh, skin: BufferGeometry, ends: number[], tights: number[][] = []) {
    const was = of.geometry, g = new BufferGeometry(), p = was.getAttribute("position"), n = p.count, names = of.skeleton.bones.map(b => b.name), si = was.getAttribute("skinIndex").array, sw = was.getAttribute("skinWeight").array, all = sw instanceof Uint8Array ? 255 : 1;
    for (const [k, a] of Object.entries(was.attributes)) if (!/^(position|normal|skin.+)$/.test(k)) g.setAttribute(k, a); g.setIndex(was.index); g.groups = was.groups; this.index = was.index!.array; this.whole = g;
    for (const k of ["position", "normal"]) g.setAttribute(k, new BufferAttribute(new Float32Array(n * 3), 3).setUsage(35048));
    /* how much each point goes with the left leg and with the right one */
    this.leg = names.map(k => /^(leg|shin)L$/.test(k) ? 1 : /^(leg|shin)R$/.test(k) ? 2 : 0); this.legs = new Float32Array(n * 2); for (let i = 0; i < n * 4; i++) { const q = this.leg[si[i]]; if (q) this.legs[(i >> 2) * 2 + q - 1] += sw[i] / all; }
    for (const [a, k] of tights) for (let i = a; i < a + k; i++) { const q = this.index[i] * 2; this.legs[q] = this.legs[q + 1] = 0; }
    const arm = names.map(k => /^(arm|fore|hand|turn|low|roll|cap|ball)/.test(k)), ring = new Uint8Array(n).fill(RINGS); let own = g, some = false; for (let i = 0; i < n * 4; i++) if (sw[i] && arm[si[i]]) { ring[i >> 2] = 0; some = true; } if (some) own = this.part(of, ring);
    /* from where down the cloth goes with the shins: from the knee, or not at all when the hem is about there. It lies on the thighs then, and a knee comes out under it */
    let hem = 9; for (let i = 0; i < n; i++) if (this.legs[i * 2] + this.legs[i * 2 + 1] > .5) hem = Math.min(hem, p.getY(i)); this.hem = hem; this.short = between(ends[1] - .12, ends[1] - .02, hem); this.bend = ends[1] - .10 * this.short;
    /* on which side of each leg a point lies in the stance (x and z, one long), and how far from its middle */
    this.limbs = limbs(skin, names, ends); this.side = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) for (const k of [0, 1]) { const y = p.getY(i), l = this.limbs[k * 2 + (y < ends[1] ? 1 : 0)], u = Math.max(0, Math.min(1, (l.from[1] - y) / (l.from[1] - l.to[1]))), x = p.getX(i) - l.from[0] - (l.to[0] - l.from[0]) * u, z = p.getZ(i) - l.from[2] - (l.to[2] - l.from[2]) * u, r = Math.hypot(x, z) || 1; this.side.set([x / r, z / r, r], i * 6 + k * 3); }
    this.hips = [names.indexOf("hips") * 12, ends[0]]; this.M = new Float32Array(names.length * 12); this.mesh = new Mesh(own, of.material); for (const m of this.meshes) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; }
  }
  get meshes(): Mesh[] { return this.sleeves ? [this.mesh, this.sleeves] : [this.mesh]; }
  wear(m: Material | Material[]) { for (const q of this.meshes) q.material = m; }
  /* parts a piece in `sleeves` and the rest, which it hands back. ring = 0 for a point that goes with an arm. What is not drawn of the piece (its groups) isn't drawn of these two either */
  private part(of: SkinnedMesh, ring: Uint8Array) {
    const was = of.geometry, t = this.index, n = ring.length, drawn = was.groups.length ? was.groups : [{start: 0, count: t.length, materialIndex: 0}], low = (i: number) => Math.min(ring[t[i]], ring[t[i + 1]], ring[t[i + 2]]);
    for (let r = 1; r < RINGS; r++) for (let i = 0; i < t.length; i += 3) if (low(i) === r - 1) for (let k = i; k < i + 3; k++) ring[t[k]] = Math.min(ring[t[k]], r);
    this.fresh = Float32Array.from(ring, r => between(2, RINGS, r)); this.old = new Float32Array(n * 3);
    const some = (from: BufferGeometry, mine: (i: number) => boolean) => {
      const g = new BufferGeometry(), idx: number[] = []; for (const [k, a] of Object.entries(from.attributes)) g.setAttribute(k, a);
      for (const q of drawn) { const was = idx.length; for (let i = q.start; i < q.start + q.count; i += 3) if (mine(i)) idx.push(t[i], t[i + 1], t[i + 2]); if (idx.length > was) g.addGroup(was, idx.length - was, q.materialIndex); }
      g.setIndex(new BufferAttribute(n > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx), 1)); return g; };
    this.sleeves = new SkinnedMesh(some(was, i => low(i) < 2), of.material); this.sleeves.bind(of.skeleton, of.bindMatrix); this.sleeves.customDepthMaterial = of.customDepthMaterial; const g = some(this.whole, i => low(i) > 0); this.index = g.index!.array; return g;
  }
  lay() {
    const {of, M, m, leg, legs} = this, {bones, boneInverses} = of.skeleton, g = of.geometry, p = g.getAttribute("position").array, si = g.getAttribute("skinIndex").array, sw = g.getAttribute("skinWeight").array, all = sw instanceof Uint8Array ? 1 / 255 : 1, P = this.whole.getAttribute("position"), a = P.array as Float32Array, n = a.length / 3, {fresh, old} = this, N = g.getAttribute("normal").array;
    bones.forEach((b, i) => { const e = m.multiplyMatrices(of.bindMatrixInverse, b.matrixWorld).multiply(boneInverses[i]).multiply(of.bindMatrix).elements; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) M[i * 12 + c * 3 + r] = e[c * 4 + r]; });
    const at = (j: number, v: number[]) => [0, 1, 2].map(k => M[j * 12 + k] * v[0] + M[j * 12 + 3 + k] * v[1] + M[j * 12 + 6 + k] * v[2] + M[j * 12 + 9 + k]), lines = this.limbs.map((l): Line => { const A = at(l.joint, l.from), d = at(l.joint, l.to).map((v, k) => v - A[k]); return {A, d, o: l.joint * 12, l2: d[0] * d[0] + d[1] * d[1] + d[2] * d[2], r: l.r}; });
    /* how far apart the ankles are: the further, the wider the cloth between the legs is drawn, with fewer points, so it needs more room */
    const apart = Math.min(1, Math.hypot(...[0, 1, 2].map(k => lines[1].A[k] + lines[1].d[k] - lines[3].A[k] - lines[3].d[k])) / .6), wide = WIDE * apart * apart, v = new Float32Array(3), Q = [v, new Float32Array(3), new Float32Array(3)], [, L, R] = Q;
    for (let i = 0; i < n; i++) {
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], l = legs[i * 2], r = legs[i * 2 + 1]; for (const q of Q) q[0] = q[1] = q[2] = 0;
      for (let k = i * 4; k < i * 4 + 4; k++) { const w = sw[k] * all; if (!w) continue; const o = si[k] * 12, q = Q[leg[si[k]]]; q[0] += w * (M[o] * x + M[o + 3] * y + M[o + 6] * z + M[o + 9]); q[1] += w * (M[o + 1] * x + M[o + 4] * y + M[o + 7] * z + M[o + 10]); q[2] += w * (M[o + 2] * x + M[o + 5] * y + M[o + 8] * z + M[o + 11]); }
      let a1 = 1, a2 = 1, s = r / (l + r || 1); if (l && r) { const w = l + r, zz = z - MIDDLE, far = ((R[0] / r - L[0] / l) * x + (R[2] / r - L[2] / l) * zz) / (Math.sqrt(x * x + zz * zz) || 1); s = far > 0 ? carried(s, far) : 1 - carried(l / w, -far); a1 = (1 - s) * w / l; a2 = s * w / r; }
      for (let k = 0; k < 3; k++) v[k] += L[k] * a1 + R[k] * a2;
      if (l + r > .01) this.out(v, i, y, Math.min(1, (l + r) / .12), s, 4 * l * r * wide, lines); a[i * 3] = v[0]; a[i * 3 + 1] = v[1]; a[i * 3 + 2] = v[2];
      if (old && fresh![i] < 1) { const x = N[i * 3], y = N[i * 3 + 1], z = N[i * 3 + 2]; let a = 0, b = 0, c = 0; for (let k = i * 4; k < i * 4 + 4; k++) { const w = sw[k], o = si[k] * 12; if (w) { a += w * (M[o] * x + M[o + 3] * y + M[o + 6] * z); b += w * (M[o + 1] * x + M[o + 4] * y + M[o + 7] * z); c += w * (M[o + 2] * x + M[o + 5] * y + M[o + 8] * z); } } const l = 1 / (Math.hypot(a, b, c) || 1); old[i * 3] = a * l; old[i * 3 + 1] = b * l; old[i * 3 + 2] = c * l; }
    }
    /* the shade under a top's hem goes by how high a point is on the body (`below` in shade.ts), so in a jump or a crouch the mesh moves with the hips and not its points */
    const [h, y] = this.hips, lift = M[h + 4] * y + M[h + 10] - y; for (let i = 1; i < a.length; i += 3) a[i] -= lift; this.mesh.position.y = lift; P.needsUpdate = true; this.light(a);
  }
  /* what is inside a leg goes out to its skin, on the side where it belongs. y = how high the point is in the stance: what lies over the thighs is not led round a shin, or a short skirt would close under the knee.
     s = how much it goes with the right leg. The other leg leaves it alone, or the cloth folds where one leg passes the other (veil.ts keeps that leg out of the picture) */
  private out(v: Float32Array, i: number, y: number, much: number, s: number, room: number, lines: Line[]) {
    const {M, side, bend, short} = this, by = [between(bend - .10, bend - .02, y), between(bend + .06, bend - .02, y)];
    for (let l = 0; l < lines.length; l++) {
      const mine = l > 1 ? s : 1 - s, own = much * by[l & 1] * between(l & 1 ? 0 : .3, .7, mine); if (!own) continue;
      const {A, d, o, l2, r} = lines[l], u = Math.max(0, Math.min(1, ((v[0] - A[0]) * d[0] + (v[1] - A[1]) * d[1] + (v[2] - A[2]) * d[2]) / l2)), k = i * 6 + (l >> 1) * 3, R = Math.min(side[k + 2], thick(r, u) + room), x = v[0] - A[0] - d[0] * u, y = v[1] - A[1] - d[1] * u, z = v[2] - A[2] - d[2] * u, far = Math.sqrt(x * x + y * y + z * z), q = (far - R) / SOFT; if (q > 5) continue;
      const g = 1.5 * Math.max(0, R - far) * Math.min(1, 1 - short + 2 * mine), a = side[k] * g, b = side[k + 1] * g, ex = x + M[o] * a + M[o + 6] * b, ey = y + M[o + 1] * a + M[o + 7] * b, ez = z + M[o + 2] * a + M[o + 8] * b, to = (R + SOFT * Math.log(1 + Math.exp(Math.max(-30, q)))) / (Math.sqrt(ex * ex + ey * ey + ez * ez) || 1);
      v[0] += (ex * to - x) * own; v[1] += (ey * to - y) * own; v[2] += (ez * to - z) * own;
    }
  }
  private light(a: Float32Array) {
    const N = this.whole.getAttribute("normal"), b = N.array as Float32Array, t = this.index, {fresh, old} = this; b.fill(0);
    for (let i = 0; i < t.length; i += 3) {
      const A = t[i] * 3, B = t[i + 1] * 3, C = t[i + 2] * 3, x = a[C] - a[B], y = a[C + 1] - a[B + 1], z = a[C + 2] - a[B + 2], u = a[A] - a[B], v = a[A + 1] - a[B + 1], w = a[A + 2] - a[B + 2], nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u;
      b[A] += nx; b[A + 1] += ny; b[A + 2] += nz; b[B] += nx; b[B + 1] += ny; b[B + 2] += nz; b[C] += nx; b[C + 1] += ny; b[C + 2] += nz;
    }
    for (let i = 0; i < b.length; i += 3) { const l = 1 / (Math.hypot(b[i], b[i + 1], b[i + 2]) || 1), w = fresh ? fresh[i / 3] : 1; for (let k = i; k < i + 3; k++) b[k] = b[k] * l * w + (w < 1 ? old![k] * (1 - w) : 0); }
    N.needsUpdate = true;
  }
  dispose() { for (const m of this.meshes) { m.removeFromParent(); m.geometry.dispose(); } this.whole.dispose(); }
}
