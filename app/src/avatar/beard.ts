/* Beards and moustaches (grades 7-9). The file keeps only which skin triangles a beard covers, smoothed normals there, and a few numbers
   for every point of the finer mesh (thickness, how far it hangs, light, which lock and which way it runs); the sums are those of `shell` in tools/avatar/beards.py.
   Each point is a skin point plus an offset, so the beard lies on whatever face, chin, mouth and build the figure has,
   and it moves with the skin's own skeleton weights. */
import * as THREE from "three";

export type BeardInfo = {fine: number; tri: number; nt: number; nb: number; nv: number; v: number; s: number; n: number; zero: number; ss: number; hs: number; gs: number; down: number[]};
type Rows = (at: number, n: number, k: number, bytes: 1 | 2) => Uint8Array | Uint16Array;

/* every triangle into four; a new point halfway along each edge, with the edge's first point as its skin point (as `finer` in beards.py) */
function finer(V: number[], T: number[], N: number[], A: number[]) {
  const nv = V.length / 3, nt = T.length / 3, key = new Float64Array(nt * 3);
  for (let b = 0; b < 3; b++) for (let i = 0; i < nt; i++) { const p = T[i * 3 + b], q = T[i * 3 + (b + 1) % 3]; key[b * nt + i] = Math.min(p, q) * nv + Math.max(p, q); }
  const u = Float64Array.from(new Set(key)).sort(), at = new Map<number, number>(); u.forEach((k, i) => at.set(k, nv + i));
  for (const k of u) { const a = Math.floor(k / nv), b = k - a * nv, l = Math.hypot(N[a * 3] + N[b * 3], N[a * 3 + 1] + N[b * 3 + 1], N[a * 3 + 2] + N[b * 3 + 2]) || 1;
    for (let r = 0; r < 3; r++) { V.push((V[a * 3 + r] + V[b * 3 + r]) / 2); N.push((N[a * 3 + r] + N[b * 3 + r]) / l); } A.push(A[a]); }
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
  const V: number[] = [], N: number[] = [], A: number[] = ids.slice();
  /* the file's normals are in the tools' axes (x, y, z); three.js has (x, z, -y) */
  ids.forEach((v, i) => { for (let r = 0; r < 3; r++) V.push(sp[v * 3 + r]); const x = nb[i * 3], y = nb[i * 3 + 2], z = -nb[i * 3 + 1], l = Math.hypot(x, y, z) || 1; N.push(x / l, y / l, z / l); });
  for (let k = 0; k < b.fine; k++) T = finer(V, T, N, A);
  const n = V.length / 3; if (n !== b.n) console.warn("beard: points", n, b.n);
  const pos = new Float32Array(n * 3), off = new Float32Array(n * 3), low = new Float32Array(n * 3), uv = new Float32Array(n * 2), tint = new Uint8Array(n * 4), ix = new Uint8Array(n * 4), wt = new Uint8Array(n * 4), side = new Float32Array(n), dn = new Float32Array(n), D = b.down;
  let far = 0; for (let i = 0; i < n; i++) far = Math.max(far, val[i * 4 + 1]);
  for (let i = 0; i < n; i++) {
    const h = (val[i * 4] - b.zero) * b.hs, g = val[i * 4 + 1] * b.gs, a = A[i];
    for (let r = 0; r < 3; r++) { pos[i * 3 + r] = V[i * 3 + r] + N[i * 3 + r] * h + D[r] * g; low[i * 3 + r] = D[r] * g; off[i * 3 + r] = pos[i * 3 + r] - low[i * 3 + r] - sp[a * 3 + r]; }
    for (let r = 0; r < 4; r++) { ix[i * 4 + r] = si[a * 4 + r]; wt[i * 4 + r] = sw[a * 4 + r]; }
    /* across the locks and along the hair (in metres), for the strands of the hair shader */
    const m = V[i * 3] < 0 ? -1 : 1, s = m * (lane[i] * b.ss - .5), turn = val[i * 4 + 3] / 255 * Math.PI; side[i] = m * Math.sin(turn); dn[i] = -Math.cos(turn); uv[i * 2] = s * 2.5; uv[i * 2 + 1] = 1.52 - pos[i * 3 + 1];
    const tip = far > 40 ? Math.min(1, Math.max(0, (val[i * 4 + 1] / far - .55) / .45)) : 0;
    tint[i * 4] = val[i * 4 + 2]; tint[i * 4 + 1] = tip * tip * (3 - 2 * tip) * .7 * 255; tint[i * 4 + 2] = (.5 + .38 * Math.sin(Math.round(s) * 2.3)) * 255; tint[i * 4 + 3] = .35 * 255;
  }
  const keep: number[] = []; for (let i = 0; i < T.length; i += 3) if (val[T[i] * 4] > b.zero || val[T[i + 1] * 4] > b.zero || val[T[i + 2] * 4] > b.zero) keep.push(T[i], T[i + 1], T[i + 2]);
  const geo = new THREE.BufferGeometry(), at = (a: THREE.TypedArray, k: number, norm = false) => new THREE.BufferAttribute(a, k, norm);
  geo.setAttribute("position", at(pos, 3)); geo.setAttribute("rest", at(pos, 3)); geo.setAttribute("huv", at(uv, 2)); geo.setAttribute("tint", at(tint, 4, true));
  geo.setAttribute("skinIndex", at(ix, 4)); geo.setAttribute("skinWeight", at(wt, 4, true)); geo.setIndex(at(n > 65535 ? Uint32Array.from(keep) : Uint16Array.from(keep), 1)); geo.computeVertexNormals();
  /* the way the hair grows: down the face, and out from the middle on a moustache */
  const nm = geo.getAttribute("normal").array as Float32Array, al = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const fx = side[i], fy = dn[i], d = fx * nm[i * 3] + fy * nm[i * 3 + 1], x = fx - nm[i * 3] * d, y = fy - nm[i * 3 + 1] * d, z = -nm[i * 3 + 2] * d, l = Math.hypot(x, y, z) || 1; al[i * 3] = x / l; al[i * 3 + 1] = y / l; al[i * 3 + 2] = z / l; }
  geo.setAttribute("along", at(al, 3)); geo.userData.an = A; geo.userData.off = off; geo.userData.low = low; return geo;
}

const own = (g: THREE.BufferGeometry, name: string) => { const a = g.getAttribute(name); if (g.userData.mine?.[name]) return a.array as Float32Array; const n = new THREE.BufferAttribute(new Float32Array(a.array.length), 3); g.setAttribute(name, n); (g.userData.mine ||= {})[name] = 1; return n.array as Float32Array; };
/* lays a figure's copy of a beard on that figure's skin: the offset turns with the skin's normal (the smallest turn from the start face's normal to this one),
   while the part that hangs keeps hanging straight down, whatever the neck under it looks like */
export function onSkin(g: THREE.BufferGeometry, shared: THREE.BufferGeometry, skin: THREE.BufferGeometry, start: THREE.BufferGeometry) {
  const an = shared.userData.an as number[], off = shared.userData.off as Float32Array, low = shared.userData.low as Float32Array, sp = skin.getAttribute("position").array as Float32Array;
  const n0 = start.getAttribute("normal").array as Float32Array, n1 = (skin.getAttribute("normal") || start.getAttribute("normal")).array as Float32Array, pos = own(g, "position");
  for (let i = 0; i < an.length; i++) {
    const a = an[i] * 3, ox = off[i * 3], oy = off[i * 3 + 1], oz = off[i * 3 + 2];
    const ax = n0[a], ay = n0[a + 1], az = n0[a + 2], bx = n1[a], by = n1[a + 1], bz = n1[a + 2], c = ax * bx + ay * by + az * bz;
    let kx = ay * bz - az * by, ky = az * bx - ax * bz, kz = ax * by - ay * bx; const s = Math.hypot(kx, ky, kz); let x = ox, y = oy, z = oz;
    if (s > 1e-6 && c > -.99) { kx /= s; ky /= s; kz /= s; const d = kx * ox + ky * oy + kz * oz, q = 1 - c;
      x = ox * c + (ky * oz - kz * oy) * s + kx * d * q; y = oy * c + (kz * ox - kx * oz) * s + ky * d * q; z = oz * c + (kx * oy - ky * ox) * s + kz * d * q; }
    pos[i * 3] = sp[a] + x + low[i * 3]; pos[i * 3 + 1] = sp[a + 1] + y + low[i * 3 + 1]; pos[i * 3 + 2] = sp[a + 2] + z + low[i * 3 + 2];
  }
  own(g, "normal"); g.getAttribute("position").needsUpdate = true; g.computeVertexNormals();
}
