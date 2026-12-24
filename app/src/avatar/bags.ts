import * as THREE from "three";
/* Bags (tools/avatar/bags.py). A bag is built on the T-shirt and the jeans, the closest clothes. Here it is lifted over whatever really lies under it on
   this figure: a hoodie and its hood, a jacket, a skirt, a head cloth. The piece's row has `probes`: points on its straps and on the side of the bag that
   faces the body, each with the way out. At each probe the clothes under it are measured, the lift is spread to its neighbours, and every point of the
   bag moves with the probes nearest to it. Points are x = across, y = up, z = forward, in metres. */
type Pts = ArrayLike<number>;
const CELL = .02, SIDE = .016, NEAR = .10, GAP = .004, FLAT = .05, HALF = .026;
/* which probes each point of the bag follows, worked out once per piece from its stored points */
const near = new WeakMap<object, {i: Int32Array; w: Float32Array; at: Int32Array; band: Float32Array; far?: Float32Array}>();
function links(rest: Pts, probes: number[][]) {
  const n = rest.length / 3, K = 4, i = new Int32Array(n * K), w = new Float32Array(n * K), at = new Int32Array(probes.length), band = new Float32Array(n);     // band = 1 for a point of a strap, also beside the bag
  probes.forEach((p, k) => { let b = 0, d = 9; for (let j = 0; j < n; j++) { const e = (rest[j * 3] - p[0]) ** 2 + (rest[j * 3 + 1] - p[1]) ** 2 + (rest[j * 3 + 2] - p[2]) ** 2; if (e < d) { d = e; b = j; } } at[k] = b; });
  const best = new Float32Array(K), id = new Int32Array(K);
  for (let j = 0; j < n; j++) {
    best.fill(9); id.fill(0);
    for (let k = 0; k < probes.length; k++) { const p = probes[k], e = Math.hypot(rest[j * 3] - p[0], rest[j * 3 + 1] - p[1], rest[j * 3 + 2] - p[2]); if (e < best[K - 1]) { let q = K - 1; while (q > 0 && best[q - 1] > e) { best[q] = best[q - 1]; id[q] = id[q - 1]; q--; } best[q] = e; id[q] = k; } }
    band[j] = (probes[id[0]]?.[6] ?? 1) > .04 ? 0 : Math.min(1, Math.max(0, (.045 - best[0]) / .011)); let s = 0; for (let q = 0; q < K; q++) { const v = 1 / (best[q] + .008) ** 2; w[j * K + q] = v; s += v; i[j * K + q] = id[q]; } for (let q = 0; q < K; q++) w[j * K + q] /= s;
  }
  return {i, w, at, band};
}
/* how far each point lies outside the bag itself (metres). The pockets, the rings and the hooks up to 4 cm from it belong to it, and then the strap takes over.
   Without this the end of a round bag would follow the strap that is hooked on beside it, and be pulled out of shape. What goes in towards the body and round it is a strap at once.
   size = from the piece's row: the way out from the body (x, z), the two ends along the body, the back and the top */
function beyond(rest: Pts, [nx, nz, lo, hi, back, top]: number[]) {
  const far = new Float32Array(rest.length / 3);
  for (let j = 0; j < far.length; j++) { const x = rest[j * 3], z = rest[j * 3 + 2], u = x * nz - z * nx; far[j] = Math.max(0, Math.hypot(Math.max(0, rest[j * 3 + 1] - top), Math.max(0, lo - u, u - hi), 4 * Math.max(0, back - x * nx - z * nz)) - .04); }
  return far;
}
/* the points of everything under the bag, sorted into cells */
/* the sleeves are left out: a strap goes under the arm, between it and the body. A point belongs to a sleeve when it follows the arm's bones.
   hood = what each point of a hood does: 1 = a thick hood lies over the straps and never lifts them, 2 = the straps go over a hood that hangs flat (FLAT metres out at most). The bag itself lies outside both */
type Cloth = {at: Pts; bone?: Pts; weight?: Pts; hood?: Uint8Array};
const onArm = (c: Cloth, i: number, arm: Set<number>) => { let w = 0; if (c.bone && c.weight) for (let q = 0; q < 4; q++) if (arm.has(c.bone[i * 4 + q])) w += c.weight[i * 4 + q]; return w > 140; };
function cells(under: Cloth[], arm: Set<number>, size?: number[]) {
  const m = new Map<number, number[]>(), key = (x: number, y: number, z: number) => (Math.floor(x / CELL) + 512) * 1048576 + (Math.floor(y / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512;
  under.forEach(o => { const u = o.at; for (let i = 0; i < u.length; i += 3) { if (onArm(o, i / 3, arm)) continue; const k = key(u[i], u[i + 1], u[i + 2]); let c = m.get(k); if (!c) m.set(k, c = []); c.push(u[i], u[i + 1], u[i + 2], o.hood ? o.hood[i / 3] : 0); } });
  return {m, key};
}
/* a = the bag's points as they are drawn (after the build), rest = as stored, probes = [x, y, z, out x, out y, out z, the most it may be lifted] each, under = the clothes and cloths it lies on, arm = the numbers of the arms' bones, size = the bag without its straps (trunk) */
export function fitBag(a: Float32Array, rest: Pts, probes: number[][], under: Cloth[], arm: Set<number>, size?: number[]) {
  if (!probes?.length) return; let L = near.get(rest as object); if (!L) near.set(rest as object, L = links(rest, probes));
  const stiff = probes.map(p => (p[6] ?? 0) > .04), way = probes.find((_, k) => stiff[k]), far = way && size?.length ? (L.far ??= beyond(rest, size)) : null;
  /* a bag on the back rests against it, so it also comes in to the clothes. A bag on the round hip hangs from its strap and is only lifted out */
  const rests = !!way && way[5] < -.9;
  /* a wider or thinner body moves every point after its place, and would bend a bag that hangs half in front of an arm. The bag keeps its shape and goes along as one thing, as far as its back does on the whole */
  if (far) {
    const go = [0, 0, 0]; let n = 0; probes.forEach((_, k) => { if (stiff[k]) { n++; for (let r = 0; r < 3; r++) go[r] += a[L!.at[k] * 3 + r] - rest[L!.at[k] * 3 + r]; } });
    for (let j = 0; j < far.length; j++) if (far[j] < .12) for (let r = 0; r < 3; r++) a[j * 3 + r] += (1 - far[j] / .12) * (rest[j * 3 + r] + go[r] / n - a[j * 3 + r]);
  }
  const {m, key} = cells(under, arm), lift = new Float32Array(probes.length), room = new Float32Array(probes.length), r = Math.ceil(NEAR / CELL);
  /* below the armpit a strap goes round everything the trunk wears, however wide it is */
  probes.forEach((p, k) => {
    const j = L!.at[k] * 3, x = a[j], y = a[j + 1], z = a[j + 2], [nx, ny, nz] = p.slice(3), most = !stiff[k] && p[6] > .039 ? .09 : p[6] ?? NEAR, close = stiff[k] && rests, deep = rests ? -.06 : -.03; let up = -9;
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL);
    for (let i = -r; i <= r; i++) for (let jj = -r; jj <= r; jj++) for (let q = -r; q <= r; q++) {
      const c = m.get(key((cx + i) * CELL + 1e-6, (cy + jj) * CELL + 1e-6, (cz + q) * CELL + 1e-6)); if (!c) continue;
      for (let t = 0; t < c.length; t += 4) { const hd = stiff[k] ? 0 : c[t + 3], side = hd ? HALF : SIDE; if (hd === 1) continue; const dx = c[t] - x, dy = c[t + 1] - y, dz = c[t + 2] - z, h = dx * nx + dy * ny + dz * nz; if (h < deep || h > (hd ? Math.max(most, FLAT) : most) || h + GAP <= up) continue; const sx = dx - h * nx, sy = dy - h * ny, sz = dz - h * nz; if (sx * sx + sy * sy + sz * sz < side * side) up = h + GAP; }
    }
    room[k] = up; lift[k] = close ? up : Math.max(0, up);
  });
  /* a strap's lift reaches its neighbours: first the most within 2.5 cm, then evened out over 4 cm. On the back the bag's own probes also say how far in the clothes lie (below zero), or -9 where there are none */
  const P = probes.length, d = (i: number, j: number) => Math.hypot(a[L!.at[i] * 3] - a[L!.at[j] * 3], a[L!.at[i] * 3 + 1] - a[L!.at[j] * 3 + 1], a[L!.at[i] * 3 + 2] - a[L!.at[j] * 3 + 2]);
  const big = new Float32Array(P), even = new Float32Array(P);
  for (let i = 0; i < P; i++) { let b = Math.max(0, lift[i]); for (let j = 0; j < P; j++) if (lift[j] > b && d(i, j) < .025) b = lift[j]; big[i] = b; }
  for (let i = 0; i < P; i++) { let s = 0, t = 0; for (let j = 0; j < P; j++) { const e = d(i, j); if (e < .04) { const w = 1 - e / .04; s += big[j] * w; t += w; } } even[i] = stiff[i] && rests ? lift[i] : Math.max(lift[i], s / t); }
  /* the bag itself is stiffer than its straps: it is moved and tilted as one thing (an even slope through what its back side would need), so that nothing that is sewn on it sinks into it.
     Its probes are those that may be lifted far; a point near the straps' ends goes softly over from the one to the other */
  const T = slope(probes.map((p, k) => stiff[k] && lift[k] > -1 ? [a[L!.at[k] * 3], a[L!.at[k] * 3 + 1], a[L!.at[k] * 3 + 2], even[k]] : null).filter(q => q) as number[][], rests ? .35 : .6);
  const {i: I, w: Wt, band} = L;
  for (let j = 0; j < a.length / 3; j++) {
    let x = 0, y = 0, z = 0, body = 0, free = 0; const o = far && far[j] < .04 ? 1 - far[j] / .04 : 0;
    for (let q = 0; q < 4; q++) { const k = I[j * 4 + q], v = Wt[j * 4 + q]; if (stiff[k] && T) { body += v; continue; } const w = v * even[k], p = probes[k]; x += p[3] * w; y += p[4] * w; z += p[5] * w; free += v * Math.min(0, Math.max(-.06, room[k])); }
    if (T && way) {
      /* a strap beside the bag goes along with it, but never in under its own cloth */
      const t = T[0] + T[1] * a[j * 3] + T[2] * a[j * 3 + 1] + T[3] * a[j * 3 + 2], h = t > 0 ? t * (body + (1 - body) * o) : rests ? o * (body * t + Math.max((1 - body) * t, free)) : 0;
      const up = Math.hypot(x, y, z), s = 1 - o + (up > 1e-5 ? o * band[j] * Math.max(0, 1 - Math.max(0, h) / up) : 0); x *= s; y *= s; z *= s; x += way[3] * h; y += way[4] * h; z += way[5] * h;
    } a[j * 3] += x; a[j * 3 + 1] += y; a[j * 3 + 2] += z;
  }
}
/* the even slope h = t0 + t1 x + t2 y + t3 z nearest to the points [x, y, z, h], raised by a part of what it leaves out (press): a bag may press a little into soft clothes, which nobody sees behind it */
function slope(P: number[][], press: number) {
  if (P.length < 4) return null; const c = [0, 1, 2].map(i => P.reduce((s, q) => s + q[i], 0) / P.length), M = Array.from({length: 4}, () => new Float64Array(5));
  for (const q of P) { const f = [1, q[0] - c[0], q[1] - c[1], q[2] - c[2]]; for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) M[i][j] += f[i] * f[j]; M[i][4] += f[i] * q[3]; } }
  for (let i = 1; i < 4; i++) M[i][i] += P.length * .0004;                              // holds the tilt back where the points say little about it
  for (let i = 0; i < 4; i++) for (let r = 0; r < 4; r++) if (r !== i) { const k = M[r][i] / M[i][i]; for (let j = i; j < 5; j++) M[r][j] -= k * M[i][j]; }
  const t = M.map((r, i) => r[4] / r[i]); let more = 0; for (const q of P) more = Math.max(more, q[3] - t[0] - t[1] * (q[0] - c[0]) - t[2] * (q[1] - c[1]) - t[3] * (q[2] - c[2]));
  return [t[0] + more * press - t[1] * c[0] - t[2] * c[1] - t[3] * c[2], t[1], t[2], t[3]];
}
/* the points of a top's hood. row = first corner, number of corners, how it hangs (`Cloth`) */
export type Hood = [number, number, number];
const hoods = new WeakMap<object, Uint8Array>();
function hoodOf(u: THREE.BufferGeometry, row?: Hood) {
  const i = u.index?.array; if (!row || !i) return undefined; let h = hoods.get(i); if (!h) { h = new Uint8Array(u.getAttribute("rest").count); for (let k = row[0]; k < row[0] + row[1]; k++) h[i[k]] = row[2]; hoods.set(i, h); } return h;
}
/* called from wear() after every piece has its shape: g = the bag's own copy, probes = from its row, under = the other pieces, arm = the numbers of the arms' bones, size = the bag without its straps, hood = the hood of each of the others, if it has one.
   form() leaves the points alone when nothing about the bag itself changed, so the shape before the lift is kept and used again */
export function liftBag(g: THREE.BufferGeometry, probes: number[][], under: THREE.BufferGeometry[], arm: Set<number>, size?: number[], hood: (Hood | undefined)[] = []) {
  const rest = g.getAttribute("rest").array as Float32Array;
  if (!g.userData.key || g.getAttribute("position") === undefined) { g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(rest), 3)); g.userData.key = "[[],0]"; g.userData.fitted = ""; }
  const p = g.getAttribute("position") as THREE.BufferAttribute, a = p.array as Float32Array, b = g.userData.built as Float32Array | undefined;
  if (!b || b.length !== a.length || g.userData.fitted !== g.userData.key) g.userData.built = a.slice(); else a.set(b);
  fitBag(a, rest, probes, under.map((u, i) => ({at: u.getAttribute("position").array, bone: u.getAttribute("skinIndex")?.array, weight: u.getAttribute("skinWeight")?.array, hood: hoodOf(u, hood[i])})), arm, size); g.userData.fitted = g.userData.key; p.needsUpdate = true;
}
/* hair and a hanging cloth lie over a bag. Seen from a line straight up through the body, the bag reaches out so far in each direction and at each height
   (AN directions, a cell per CM metres of height). That outline is spread upwards and downwards with a slope, and evened out, so hair coming down the back
   goes softly out over the top of a backpack and in again below it. Whatever lies inside that outline is moved out to it, but not up at the neck: straps lie beside it, not behind it.
   g = the hair or the cloth, bag = the bag's own copy (null: no bag, the stored shape comes back) */
const AN = 144, CM = .01, Y0 = .70, YN = 70, AX = -.026, UPS = .55, DOWNS = 1.1;
export function overBag(g: THREE.BufferGeometry, bag: THREE.BufferGeometry | null, cloth = false) {
  if (!g.userData.key) { const r = g.getAttribute("rest"); if (!r) return; g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(r.array as Float32Array), 3)); g.userData.key = "[[],0]"; }
  const p = g.getAttribute("position") as THREE.BufferAttribute, a = p.array as Float32Array, b = g.userData.unbagged as Float32Array | undefined;
  if (!b || b.length !== a.length || g.userData.bagFor !== g.userData.key) g.userData.unbagged = a.slice(); else a.set(b);
  g.userData.bagFor = g.userData.key; p.needsUpdate = true; if (!bag) return;
  const N = g.getAttribute("normal")?.array, F = outline(bag), deep = .30, layer = cloth ? .05 : .06;
  for (let i = 0; i < a.length; i += 3) {
    const x = a[i], y = a[i + 1], z = a[i + 2] - AX, r = Math.hypot(x, z), yi = (y - Y0) / CM - .5; if (yi < 0 || yi >= YN - 1 || r < .02) continue;
    const t = (Math.atan2(x, z) / Math.PI + 1) / 2 * AN - .5, i0 = Math.floor(t), j0 = Math.floor(yi), ft = t - i0, fy = yi - j0, at = (u: number, v: number) => F[(((u % AN) + AN) % AN) * YN + v];
    const R = (at(i0, j0) * (1 - ft) + at(i0 + 1, j0) * ft) * (1 - fy) + (at(i0, j0 + 1) * (1 - ft) + at(i0 + 1, j0 + 1) * ft) * fy;
    /* what lay deeper still lies a little deeper, so that the layers of the hair stay in order, and the side of a cloth or a lock that faces the body stays inside the other */
    const back = N && N[i] * x + N[i + 2] * z < 0 ? .0035 : 0, to = R + deep * Math.max(-.2 * layer, r - R + layer) - back; if (R > .02 && to + back > r) { const up = Math.min(1, Math.max(0, (1.36 - y) / .08)), k = 1 + (to / r - 1) * up; a[i] = x * k; a[i + 2] = z * k + AX; }
  }
}
function outline(bag: THREE.BufferGeometry) {
  const q = bag.getAttribute("position").array as Float32Array;
  let F = new Float32Array(AN * YN);
  for (let j = 0; j < q.length; j += 3) {
    const x = q[j], y = q[j + 1], z = q[j + 2] - AX, yi = Math.round((y - Y0) / CM - .5); if (yi < 0 || yi >= YN) continue;
    const u = Math.floor((Math.atan2(x, z) / Math.PI + 1) / 2 * AN) % AN, r = Math.hypot(x, z) + .008; if (r > F[u * YN + yi]) F[u * YN + yi] = r;
  }
  /* the hair and the cloth have fewer points than the bag, so a strap counts a little wider and higher than it is */
  { const G = F.slice(); for (let u = 0; u < AN; u++) for (let v = 1; v < YN - 1; v++) for (let du = -2; du <= 2; du++) for (let dv = -1; dv <= 1; dv++) G[u * YN + v] = Math.max(G[u * YN + v], F[((u + du + AN) % AN) * YN + v + dv]); F = G; }
  /* a cell with no point of the bag between two that have one is filled; then the slopes above and below, and two rounds of evening out round and up */
  for (let n = 0; n < 2; n++) { const G = F.slice(); for (let u = 0; u < AN; u++) for (let v = 0; v < YN; v++) if (!F[u * YN + v]) { const l = F[((u + AN - 1) % AN) * YN + v], r = F[((u + 1) % AN) * YN + v], d = v ? F[u * YN + v - 1] : 0, e = v < YN - 1 ? F[u * YN + v + 1] : 0; if (l && r) G[u * YN + v] = (l + r) / 2; else if (d && e) G[u * YN + v] = (d + e) / 2; } F = G; }
  for (let u = 0; u < AN; u++) { for (let v = 1; v < YN; v++) F[u * YN + v] = Math.max(F[u * YN + v], F[u * YN + v - 1] - CM * UPS); for (let v = YN - 2; v >= 0; v--) F[u * YN + v] = Math.max(F[u * YN + v], F[u * YN + v + 1] - CM * DOWNS); }
  for (let n = 0; n < 2; n++) { const G = F.slice(); for (let u = 0; u < AN; u++) for (let v = 1; v < YN - 1; v++) { let s = 0, w = 0; for (let du = -2; du <= 2; du++) for (let dv = -1; dv <= 1; dv++) { const k = F[((u + du + AN) % AN) * YN + v + dv], c = 1 / (1 + du * du + dv * dv); s += k * c; w += c; } G[u * YN + v] = s / w; } F = G; }
  return F;
}
