/* Beards and moustaches (grades 7-9). The file keeps only which skin triangles a beard covers, smoothed normals there, and a few numbers
   for every point of the finer mesh (thickness, how far it hangs, light, which lock and which way it runs); the sums are those of `shell` in tools/avatar/beards.py.
   Each point is a skin point plus an offset, so the beard lies on whatever face, chin, mouth and build the figure has,
   and it moves with the skin's own skeleton weights. */
import * as THREE from "three";

export type BeardInfo = {fine: number; tri: number; nt: number; nb: number; nv: number; v: number; s: number; n: number; zero: number; ss: number; mid: number; hs: number; gs: number; down: number[]};
/* the beards that reach up to the hair in front of the ears, and how dense the hair drawn on the skin between the two is (`burn` in shade.ts): stubble, short, full, long, chinstrap. The others only make the sideburn as narrow as it is with those */
export const BURNS: Record<number, number> = {1: .3, 2: .005, 3: .005, 4: 1, 5: 1, 6: 1, 7: .005, 8: 1, 9: .005, 10: .005};
/* on a shaved head there is no hair to meet, so there the sideburn runs out in a point at the top of the ear: its front edge (degrees round from the middle of the face) at a height (degrees down from the top); the same line as in shade.ts */
const bareEdge = (th: number) => 75.5 + Math.max(0, 104 - th) * .5;
/* where stubble grows on the start face, after David's sheet: outlines from the middle of the face, in degrees round from it and down from the top. The moustache and the skin left bare round the mouth are those of the short beard (tools/avatar/beards.py) */
const GROWS = [[0, 119.9], [4.5, 119], [9.7, 120], [14.9, 121.4], [20.3, 123.4], [26, 125], [34, 125.4], [44, 124.4], [54, 121.4], [62, 117.4], [68.5, 112], [73, 106], [75.5, 99], [76, 92], [76, 70], [90, 70], [89.5, 104], [88, 114], [85, 122], [78, 130], [66, 138], [50, 144.5], [30, 148.5], [0, 150.5]];
const BARE = [[0, 122.7], [4.2, 123], [8.8, 123.5], [14, 124.5], [19.5, 125.3], [22.4, 127], [23.4, 129.2], [23.2, 131.8], [21.1, 134.1], [17, 135.3], [13.3, 136], [9.7, 135.9], [5.9, 135.4], [3.8, 133.6], [7, 131.8], [0, 131.3]];
let grows: THREE.DataTexture | null = null;
/* how deep inside its outline every place is: one point to a degree, 0..96 round and 76..152 down; .5 = the edge, 1 = 8 degrees inside. Made when stubble is first worn.
   The two halves of the face are alike and a place is never nearer to the other half's outline than to its own, so one half is enough */
export function stubble() {
  if (grows) return grows; const W = 96, H = 76, D = new Uint8Array(W * H);
  const deep = (P: number[][], x: number, y: number) => { let d = 1e9, ins = false;
    for (let i = 1; i < P.length; i++) { const ax = P[i - 1][0], ay = P[i - 1][1], bx = P[i][0], by = P[i][1], ex = (bx - ax) * .8, ey = by - ay, px = (x - ax) * .8, py = y - ay, t = Math.max(0, Math.min(1, (px * ex + py * ey) / (ex * ex + ey * ey))), u = px - ex * t, v = py - ey * t; d = Math.min(d, u * u + v * v); if (ay > y !== by > y && x < ax + (y - ay) * (bx - ax) / (by - ay)) ins = !ins; }
    return ins ? Math.sqrt(d) : -Math.sqrt(d); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = i + .5, y = 76.5 + j; D[j * W + i] = Math.max(0, Math.min(255, 127.5 + Math.min(deep(GROWS, x, y), -deep(BARE, x, y)) * 255 / 16)); }
  grows = new THREE.DataTexture(D, W, H, THREE.RedFormat); grows.magFilter = grows.minFilter = THREE.LinearFilter; grows.unpackAlignment = 1; grows.needsUpdate = true; return grows;
}
type Rows = (at: number, n: number, k: number, bytes: 1 | 2) => Uint8Array | Uint16Array;

/* every triangle into four, with a new point halfway along each edge (as `finer` in beards.py). A = the three skin points round every point and W = its share of each */
function finer(V: number[], T: number[], N: number[], A: number[], W: number[]) {
  const nv = V.length / 3, nt = T.length / 3, key = new Float64Array(nt * 3);
  for (let b = 0; b < 3; b++) for (let i = 0; i < nt; i++) { const p = T[i * 3 + b], q = T[i * 3 + (b + 1) % 3]; key[b * nt + i] = Math.min(p, q) * nv + Math.max(p, q); }
  const u = Float64Array.from(new Set(key)).sort(), at = new Map<number, number>(); u.forEach((k, i) => at.set(k, nv + i));
  for (const k of u) { const a = Math.floor(k / nv), b = k - a * nv, l = Math.hypot(N[a * 3] + N[b * 3], N[a * 3 + 1] + N[b * 3 + 1], N[a * 3 + 2] + N[b * 3 + 2]) || 1, id: number[] = [], w: number[] = [];
    for (let r = 0; r < 3; r++) { V.push((V[a * 3 + r] + V[b * 3 + r]) / 2); N.push((N[a * 3 + r] + N[b * 3 + r]) / l); }
    for (const p of [a, b]) for (let r = 0; r < 3; r++) if (W[p * 3 + r]) { const o = id.indexOf(A[p * 3 + r]); if (o < 0) { id.push(A[p * 3 + r]); w.push(W[p * 3 + r] / 2); } else w[o] += W[p * 3 + r] / 2; }
    for (let r = 0; r < 3; r++) { A.push(id[r] ?? id[0]); W.push(w[r] || 0); } }
  const out = new Array<number>(nt * 12), m = (b: number, i: number) => at.get(key[b * nt + i])!, put = (j: number, a: number, b: number, c: number) => { out[j * 3] = a; out[j * 3 + 1] = b; out[j * 3 + 2] = c; };
  for (let i = 0; i < nt; i++) { const a = T[i * 3], b = T[i * 3 + 1], c = T[i * 3 + 2], ab = m(0, i), bc = m(1, i), ca = m(2, i); put(i, a, ab, ca); put(nt + i, ab, b, bc); put(2 * nt + i, ca, bc, c); put(3 * nt + i, ab, bc, ca); }
  return out;
}

/* the first time a beard is unpacked: its points on the start face, and the skeleton weights of the skin points under it */
export function beardGeometry(rows: Rows, b: BeardInfo, skin: THREE.BufferGeometry) {
  const sp = skin.getAttribute("rest").array as Float32Array, si = skin.getAttribute("skinIndex").array as Uint8Array, sw = skin.getAttribute("skinWeight").array as Uint8Array, sx = skin.index!.array;
  const tri = rows(b.tri, b.nt, 1, 2), nb = new Int8Array(rows(b.nb, b.nv, 3, 1).buffer), val = rows(b.v, b.n, 4, 1), lane = rows(b.s, b.n, 1, 2);
  const base = new Set<number>(); for (const t of tri) for (let r = 0; r < 3; r++) base.add(sx[t * 3 + r]);
  const ids = [...base].sort((x, y) => x - y), re = new Map<number, number>(); ids.forEach((v, i) => re.set(v, i));
  let T: number[] = []; for (const t of tri) for (let r = 0; r < 3; r++) T.push(re.get(sx[t * 3 + r])!);
  const V: number[] = [], N: number[] = [], A: number[] = ids.flatMap(v => [v, v, v]), W: number[] = ids.flatMap(() => [1, 0, 0]);
  /* the file's normals are in the tools' axes (x, y, z); three.js has (x, z, -y) */
  ids.forEach((v, i) => { for (let r = 0; r < 3; r++) V.push(sp[v * 3 + r]); const x = nb[i * 3], y = nb[i * 3 + 2], z = -nb[i * 3 + 1], l = Math.hypot(x, y, z) || 1; N.push(x / l, y / l, z / l); });
  for (let k = 0; k < b.fine; k++) T = finer(V, T, N, A, W);
  const n = V.length / 3; if (n !== b.n) console.warn("beard: points", n, b.n);
  const pos = new Float32Array(n * 3), off = new Float32Array(n * 3), low = new Float32Array(n * 3), cut = new Float32Array(n * 3), uv = new Float32Array(n * 2), tint = new Uint8Array(n * 4), ix = new Uint8Array(n * 4), wt = new Uint8Array(n * 4), side = new Float32Array(n), dn = new Float32Array(n), edge = new Float32Array(n), D = b.down;
  let far = 0; for (let i = 0; i < n; i++) far = Math.max(far, val[i * 4 + 1]);
  for (let i = 0; i < n; i++) {
    const h = (val[i * 4] - b.zero) * b.hs, g = val[i * 4 + 1] * b.gs, a = A[i * 3];
    const qx = V[i * 3], qy = V[i * 3 + 1] - 1.538, qz = V[i * 3 + 2] + .012, th = Math.acos(qy / Math.hypot(qx, qy, qz)) * 57.2958;
    if (th < 112) { const less = (h - Math.max(-.002, (Math.abs(Math.atan2(qx, qz)) * 57.2958 - bareEdge(th)) * .0008)) * Math.min(1, (112 - th) / 8); if (less > 0) for (let r = 0; r < 3; r++) cut[i * 3 + r] = N[i * 3 + r] * less; }
    for (let r = 0; r < 3; r++) { pos[i * 3 + r] = V[i * 3 + r] + N[i * 3 + r] * h + D[r] * g; low[i * 3 + r] = D[r] * g; off[i * 3 + r] = N[i * 3 + r] * h; }
    for (let r = 0; r < 4; r++) { ix[i * 4 + r] = si[a * 4 + r]; wt[i * 4 + r] = sw[a * 4 + r]; }
    /* s = which lock (its middle at a whole number), so metres across the locks and along the hair for the strands of the hair shader (a lock is 13 mm wide in a beard and 6 mm in a moustache, and the strands are a fifth as wide as on the head, as they lie side by side here and not in thin locks). edge = how near the groove between two locks */
    const m = V[i * 3] < 0 ? -1 : 1, l = lane[i] * b.ss, lip = l > b.mid / 2 + 10, s = lip ? l - b.mid - .5 : m * (l - .5), turn = val[i * 4 + 3] / 255 * Math.PI; side[i] = m * Math.sin(turn); dn[i] = -Math.cos(turn); uv[i * 2] = s * (lip ? .032 : .075); uv[i * 2 + 1] = 1.6 - pos[i * 3 + 1]; edge[i] = Math.abs(s - Math.round(s)) * 1.5;
    const tip = far > 40 ? Math.min(1, Math.max(0, (val[i * 4 + 1] / far - .55) / .45)) : 0;
    tint[i * 4] = val[i * 4 + 2]; tint[i * 4 + 1] = (.5 + tip * tip * (3 - 2 * tip) * .5) * 255; tint[i * 4 + 2] = (.6 + .22 * Math.sin(Math.round(s) * 2.3)) * 255; tint[i * 4 + 3] = .35 * 255;
  }
  const keep: number[] = []; for (let i = 0; i < T.length; i += 3) if (val[T[i] * 4] > b.zero || val[T[i + 1] * 4] > b.zero || val[T[i + 2] * 4] > b.zero) keep.push(T[i], T[i + 1], T[i + 2]);
  const geo = new THREE.BufferGeometry(), at = (a: THREE.TypedArray, k: number, norm = false) => new THREE.BufferAttribute(a, k, norm);
  geo.setAttribute("position", at(pos, 3)); geo.setAttribute("rest", at(pos, 3)); geo.setAttribute("huv", at(uv, 2)); geo.setAttribute("tint", at(tint, 4, true));
  geo.setAttribute("skinIndex", at(ix, 4)); geo.setAttribute("skinWeight", at(wt, 4, true)); geo.setIndex(at(n > 65535 ? Uint32Array.from(keep) : Uint16Array.from(keep), 1)); geo.computeVertexNormals();
  /* the way the hair grows: down the face, and out from the middle on a moustache */
  const nm = geo.getAttribute("normal").array as Float32Array, al = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const fx = side[i], fy = dn[i], d = fx * nm[i * 3] + fy * nm[i * 3 + 1], x = fx - nm[i * 3] * d, y = fy - nm[i * 3 + 1] * d, z = -nm[i * 3 + 2] * d, l = Math.hypot(x, y, z) || 1; al.set([x / l, y / l, z / l, edge[i]], i * 4); }
  geo.setAttribute("along", at(al, 4)); geo.userData.an = Uint16Array.from(A); geo.userData.share = Float32Array.from(W); geo.userData.off = off; geo.userData.low = low; geo.userData.cut = cut; return geo;
}

const own = (g: THREE.BufferGeometry, name: string) => { const a = g.getAttribute(name); if (g.userData.mine?.[name]) return a.array as Float32Array; const n = new THREE.BufferAttribute(new Float32Array(a.array.length), 3); g.setAttribute(name, n); (g.userData.mine ||= {})[name] = 1; return n.array as Float32Array; };
/* lays a figure's copy of a beard on that figure's skin: every point follows its place between three skin points, the offset turns with the skin's normal there (the smallest turn from the start face's normal to this one),
   while the part that hangs keeps hanging straight down, whatever the neck under it looks like. bare = a shaved head */
export function onSkin(g: THREE.BufferGeometry, shared: THREE.BufferGeometry, skin: THREE.BufferGeometry, start: THREE.BufferGeometry, bare = false) {
  const {an, share, off, low, cut} = shared.userData as {an: Uint16Array; share: Float32Array; off: Float32Array; low: Float32Array; cut: Float32Array}, less = bare ? 1 : 0, sp = skin.getAttribute("position").array as Float32Array;
  const n0 = start.getAttribute("normal").array as Float32Array, n1 = (skin.getAttribute("normal") || start.getAttribute("normal")).array as Float32Array, pos = own(g, "position");
  for (let i = 0; i < off.length; i += 3) {
    const a = an[i] * 3, b = an[i + 1] * 3, c = an[i + 2] * 3, u = share[i], v = share[i + 1], w = share[i + 2], at = (q: Float32Array, r: number) => q[a + r] * u + q[b + r] * v + q[c + r] * w;
    const ox = off[i] - cut[i] * less, oy = off[i + 1] - cut[i + 1] * less, oz = off[i + 2] - cut[i + 2] * less;
    let ax = at(n0, 0), ay = at(n0, 1), az = at(n0, 2), bx = at(n1, 0), by = at(n1, 1), bz = at(n1, 2); const la = Math.hypot(ax, ay, az) || 1, lb = Math.hypot(bx, by, bz) || 1; ax /= la; ay /= la; az /= la; bx /= lb; by /= lb; bz /= lb;
    let kx = ay * bz - az * by, ky = az * bx - ax * bz, kz = ax * by - ay * bx, x = ox, y = oy, z = oz; const s = Math.hypot(kx, ky, kz), e = ax * bx + ay * by + az * bz;
    if (s > 1e-6 && e > -.99) { kx /= s; ky /= s; kz /= s; const d = kx * ox + ky * oy + kz * oz, q = 1 - e;
      x = ox * e + (ky * oz - kz * oy) * s + kx * d * q; y = oy * e + (kz * ox - kx * oz) * s + ky * d * q; z = oz * e + (kx * oy - ky * ox) * s + kz * d * q; }
    pos[i] = at(sp, 0) + x + low[i]; pos[i + 1] = at(sp, 1) + y + low[i + 1]; pos[i + 2] = at(sp, 2) + z + low[i + 2];
  }
  own(g, "normal"); g.getAttribute("position").needsUpdate = true; g.computeVertexNormals();
}
