/* Small round curls (afro, high top, puffs): each is a soft ball wound of one thick strand. The file only holds where each one lies, which way it faces, its size,
   how much light reaches it and which strands it shows; `knots` in tools/avatar/cuts.py does the same sums. */
import * as THREE from "three";
export type Curls = {m: number; rings: number; segs: number; turns: number; r: number; lo: number[]; sc: number[]; p: number; q: number};
type Read = (at: number, n: number, k: number, bytes: 1 | 2) => ArrayLike<number>;
const soft = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function curlGeometry(read: Read, sets: Curls[]) {
  let nv = 0, ni = 0; for (const c of sets) { nv += c.m * c.rings * (c.segs + 1); ni += c.m * c.segs * (c.rings * 2 - 3) * 3; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), tan = new Int8Array(nv * 4), tint = new Uint8Array(nv * 4), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const N = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), out = new THREE.Vector3(), t = new THREE.Vector3(), s8 = (x: number) => x > 127 ? x - 256 : x; let v = 0, o = 0;
  for (const c of sets) {
    const p = read(c.p, c.m, 3, 2), q = read(c.q, c.m, 8, 1), row = c.segs + 1;
    for (let i = 0; i < c.m; i++) {
      const k = i * 8, R = q[k + 3] / 255 * c.r, way = q[k + 4] & 128 ? -1 : 1, spin = (q[k + 4] & 127) / 127 * Math.PI * 2, light = q[k + 7] / 255, v0 = v, mid = [0, 1, 2].map(x => c.lo[x] + p[i * 3 + x] / 65536 * c.sc[x]);
      N.set(s8(q[k]), s8(q[k + 1]), s8(q[k + 2])).normalize(); a.crossVectors(N, Math.abs(N.y) < .9 ? t.set(0, 1, 0) : t.set(1, 0, 0)).normalize(); b.crossVectors(N, a); e1.copy(a).multiplyScalar(Math.cos(spin)).addScaledVector(b, Math.sin(spin)); e2.crossVectors(N, e1);
      for (let r = 0; r < c.rings; r++) for (let s = 0; s < row; s++, v++) {
        const Q = (r / (c.rings - 1)) ** .85, A = s / c.segs * Math.PI * 2, B = Q * 2, f = way * A - 2 * Math.PI * c.turns * Q, hump = Math.sin(Math.PI * Q), w = 1 + .13 * Math.cos(f) * Math.max(0, hump) ** .6, dark = (1 - .62 * soft(.38, .95, Q)) * (1 - .10 * Math.cos(f + 2.6) * hump);
        out.copy(e1).multiplyScalar(Math.cos(A)).addScaledVector(e2, Math.sin(A)); t.copy(e1).multiplyScalar(-Math.sin(A) * way).addScaledVector(e2, Math.cos(A) * way).addScaledVector(out, Math.cos(B) * .55).addScaledVector(N, -Math.sin(B) * .55).normalize();
        for (let x = 0; x < 3; x++) { pos[v * 3 + x] = mid[x] + R * (out.getComponent(x) * Math.sin(B) * w + N.getComponent(x) * (Math.cos(B) * .92 * w - .25)); tan[v * 4 + x] = t.getComponent(x) * 127; }
        uv[v * 2] = f / (2 * Math.PI) * R * 1.1 + i * .013; uv[v * 2 + 1] = (A * Q + 2 * Q) * R + i * .031;
        tint[v * 4] = Math.min(1, light * 1.35) * dark * 255; tint[v * 4 + 1] = light * light * .5 * dark * 255; tint[v * 4 + 2] = q[k + 5]; tint[v * 4 + 3] = q[k + 6];
        if (r && s) { const y = v - 1, z = v - row; if (r > 1) { idx[o++] = z - 1; idx[o++] = v; idx[o++] = z; } idx[o++] = z - 1; idx[o++] = y; idx[o++] = v; }
      }
      const at = (r: number, s: number, x: number) => pos[(v0 + r * row + s) * 3 + x];
      for (let r = 0; r < c.rings; r++) for (let s = 0; s < row; s++) {
        const r1 = Math.min(r + 1, c.rings - 1), r0 = Math.max(r - 1, 0), s1 = s === c.segs ? 1 : s + 1, s0 = s ? s - 1 : c.segs - 1, w = (v0 + r * row + s) * 3;
        if (r) { a.set(at(r1, s, 0) - at(r0, s, 0), at(r1, s, 1) - at(r0, s, 1), at(r1, s, 2) - at(r0, s, 2)); b.set(at(r, s1, 0) - at(r, s0, 0), at(r, s1, 1) - at(r, s0, 1), at(r, s1, 2) - at(r, s0, 2)); out.crossVectors(a, b).normalize(); } else out.copy(N);
        nor[w] = out.x; nor[w + 1] = out.y; nor[w + 2] = out.z;
      }
    }
  }
  const g = new THREE.BufferGeometry(), set = (n: string, x: THREE.TypedArray, k: number, norm = false) => g.setAttribute(n, new THREE.BufferAttribute(x, k, norm));
  set("position", pos, 3); set("rest", pos, 3); set("normal", nor, 3); set("along", tan, 4, true); set("tint", tint, 4, true); set("huv", uv, 2); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
