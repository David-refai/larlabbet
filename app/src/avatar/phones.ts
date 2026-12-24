/* Headphones (tools/avatar/specs.py, phones) go together with whatever is on the head: the band is widened and lifted until it clears a cap or a
   head cloth, hair is pressed under the band and the cups, and with a hat that has a brim they hang round the neck instead.
   Points are x = across, y = up, z = forward, in metres. */
type Pts = ArrayLike<number>;
export type Seat = {up: number; out: number; neck: boolean};
const CY = 1.466, CZ = -.045, RZ = .054, RY = .073; /* the middle and the size of the cups */
const HY = 1.524, BW = .180, BH = .200, BZ = -.042; /* the inside of the band: an arch BW wide and BH high from the height HY */
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const oval = (y: number, z: number) => Math.hypot((z - CZ) / RZ, (y - CY) / RY);
/* what the thing on the head (a hat or a cloth) needs. Hair is soft: it lifts the band a little and is pressed down for the rest */
export function seat(cover: Pts, soft = false): Seat {
  let up = 0, out = 0, brim = 0;
  for (let i = 0; i < cover.length; i += 3) { const x = Math.abs(cover[i]), y = cover[i + 1], z = cover[i + 2]; if (oval(y, z) < 1) { out = Math.max(out, x - .146); if (x > .185) brim++; } if (Math.abs(z - BZ) < .03 && y > 1.54 && y < 1.63) out = Math.max(out, x / Math.sqrt(Math.max(.2, 1 - ((y - HY) / (BH + .03)) ** 2)) - BW); }
  const a = BW + out; for (let i = 0; i < cover.length; i += 3) { const x = Math.abs(cover[i]) / a, y = cover[i + 1]; if (Math.abs(cover[i + 2] - BZ) < .024 && y > 1.6 && x < .85) up = Math.max(up, (y - HY) / Math.sqrt(1 - x * x) - BH); }
  if (soft) return {up: Math.min(.034, up * .6), out: Math.min(.010, out * .3), neck: false};
  return {up, out, neck: brim > 3 || out > .045 || up > .075};
}
/* hair under the headphones: pressed together, but the layers keep their order */
export function underPhones(a: Float32Array, s: Seat) {
  if (s.neck) return; const w = BW + s.out - .004, h = BH + s.up - .004;
  for (let i = 0; i < a.length; i += 3) {
    const x = a[i], y = a[i + 1], z = a[i + 2], k = 1 - ss(.018, .046, Math.abs(z - BZ));
    if (k > 0 && y > HY - .02) { const e = Math.hypot(x / w, Math.max(0, y - HY) / h); if (e > .92) { const f = 1 + ((1 - .08 * Math.exp((.92 - e) / .08)) / e - 1) * k; a[i] = x * f; if (y > HY) a[i + 1] = HY + (y - HY) * f; } }
    const c = 1 - ss(1, 1.4, oval(a[i + 1], z)), l = .122 + s.out; if (c > 0 && Math.abs(a[i]) > l) a[i] = Math.sign(a[i]) * (Math.abs(a[i]) + (l - Math.abs(a[i])) * c);
  }
}
/* a cloth that hangs down over the neck (a ghutra, a shemagh) covers the band: in every direction from the neck the band is led in until it lies inside the cloth */
function underHanging(p: Float32Array, rest: Pts, cloth: Pts) {
  const N = 48, on = (y: number) => ss(1.53, 1.60, y), r = (a: Pts, i: number) => Math.hypot(a[i], a[i + 2]), way = (a: Pts, i: number) => (Math.atan2(a[i], -a[i + 2]) / Math.PI + 1) * N / 2;
  const far = Array(N).fill(0), near = Array(N).fill(9), low = Array(N).fill(9), high = Array(N).fill(-9);
  for (let i = 0; i < p.length; i += 3) if (on(rest[i + 1]) === 1) { const k = Math.floor(way(p, i)) % N; far[k] = Math.max(far[k], r(p, i)); low[k] = Math.min(low[k], p[i + 1]); high[k] = Math.max(high[k], p[i + 1]); }
  for (let i = 0; i < cloth.length; i += 3) { const k = Math.floor(way(cloth, i)) % N; if (cloth[i + 1] > low[k] - .015 && cloth[i + 1] < high[k] + .015) near[k] = Math.min(near[k], r(cloth, i)); }
  const at = (a: number[], k: number) => a[(k + N) % N]; let inn = far.map((f, k) => Math.max(0, f - near[k] + .008)); inn = inn.map((_, k) => Math.max(at(inn, k - 1), at(inn, k), at(inn, k + 1)));
  for (let n = 0; n < 2; n++) inn = inn.map((_, k) => (at(inn, k - 1) + 2 * at(inn, k) + at(inn, k + 1)) / 4);
  for (let i = 0; i < p.length; i += 3) { const w = way(p, i) - .5, k = Math.floor(w), f = 1 - (at(inn, k) * (k + 1 - w) + at(inn, k + 1) * (w - k)) * on(rest[i + 1]) / r(p, i); p[i] *= f; p[i + 2] *= f; }
}
/* the headphones themselves: p = where they are drawn, rest = as they are stored, under = the points of the clothes they lie on when they hang round the neck, cloth = the points of a head cloth that hangs down over them */
export function setPhones(p: Float32Array, rest: Pts, s: Seat, under: Pts[], cloth?: Pts) {
  if (!s.neck) { const f = 1 + s.out / BW; for (let i = 0; i < p.length; i += 3) { p[i] = rest[i] * f; p[i + 1] = rest[i + 1] + s.up * ss(1.545, 1.62, rest[i + 1]); p[i + 2] = rest[i + 2]; } return; }
  const A = -78 * Math.PI / 180, c = Math.cos(A), n = Math.sin(A), G = .012, top = new Map<number, number>(), key = (x: number, z: number) => Math.round(x / G) * 1000 + Math.round(z / G);
  for (const u of under) for (let i = 0; i < u.length; i += 3) if (u[i + 1] > 1.05 && u[i + 1] < 1.29) { const k = key(u[i], u[i + 2]); top.set(k, Math.max(top.get(k) ?? 0, u[i + 1])); }
  const gap: number[] = [];
  for (let i = 0; i < p.length; i += 3) { const y = rest[i + 1] - CY, z = rest[i + 2] - CZ; p[i] = rest[i] * .84; p[i + 1] = 1.24 + y * c - z * n; p[i + 2] = .055 + y * n + z * c; const t = top.get(key(p[i], p[i + 2])); if (t) gap.push(t - p[i + 1]); }
  gap.sort((a, b) => a - b); const lift = gap.length ? gap[Math.floor(gap.length * .985)] : 0; for (let i = 1; i < p.length; i += 3) p[i] += lift;
  if (cloth) underHanging(p, rest, cloth);
}
/* the arms of a pair of glasses go in under a cloth that lies close round the face (a hijab, a turban): on the way back from the front they are led in to
   the edge of the cloth, and behind the edge they lie inside the head. a = the glasses, cloth = the points of the cloth */
export function underCloth(a: Float32Array, cloth: Pts) {
  for (const s of [1, -1]) {
    let y = 0, n = 0; for (let i = 0; i < a.length; i += 3) if (a[i] * s > .11 && a[i + 2] > .045 && a[i + 2] < .075) { y += a[i + 1]; n++; } if (!n) continue; y /= n;
    /* the edge just above and just below the arm */
    const [p, q] = [1, -1].map(u => { let b = [0, y, -1]; for (let i = 0; i < cloth.length; i += 3) { const d = (cloth[i + 1] - y) * u; if (d >= 0 && d < .014 && cloth[i] * s > .09 && cloth[i + 2] > b[2]) b = [cloth[i] * s, cloth[i + 1], cloth[i + 2]]; } return b; }); if (p[2] < 0 || q[2] < 0) continue;
    const at = (k: number, h: number) => q[k] + (p[k] - q[k]) * (h - q[1]) / Math.max(p[1] - q[1], 1e-4), z = at(2, y);
    let out = 0; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i + 2] - z) < .005) out = Math.max(out, a[i] * s); out = Math.max(0, out - at(0, y) - .003);
    for (let i = 0; i < a.length; i += 3) if (a[i] * s > .09) { const e = at(2, a[i + 1]), k = Math.max(0, Math.min(1, (e + .034 - a[i + 2]) / .034)); a[i] -= s * (out * k + .016 * ss(e - .001, e - .008, a[i + 2])); }
  }
}
