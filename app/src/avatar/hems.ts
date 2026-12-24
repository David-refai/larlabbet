/* Trouser legs over a shoe. The trousers were draped over the first pairs of shoes, and another shoe is higher or longer here and there and would come out through the cloth.
   So a shoe can bring a small table with it (`hem` in its row, made by hemroom() in tools/avatar/cobbler.py): how far it reaches from a point low down in it, for every direction round it and upwards.
   Where the innermost cloth lies further in than that, all the cloth in that direction is moved out by the same distance, so that the layers of a hem and its folds stay as they were sewn.
   In front the hem goes in behind the tongue, as it does on a real shoe, so there nothing is moved. */
export type Hem = {c: number[]; cols: number; rows: number; lo: number; r: number[]};
const GAP = .0030, MOST = .026, NEAR = .042;
const soft = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function overShoe(a: Float32Array, h: Hem) {
  const {cols, rows, lo, r: R} = h, [cx, cy, cz] = h.c, step = (90 - lo) / (rows - 1), top = cy + .125, n = cols * rows, list: number[] = [];
  /* the place of each point in the table (one half for each leg), and the innermost cloth in every square of it */
  const least = new Float32Array(n * 2).fill(9), U: number[] = [], V: number[] = [], D: number[] = [];
  for (let i = 0; i < a.length; i += 3) {
    if (a[i + 1] > top) continue;
    const x = Math.abs(a[i]) - cx, y = a[i + 1] - cy, z = a[i + 2] - cz, d = Math.hypot(x, y, z), v = Math.min(rows - 1.001, Math.max(0, (Math.asin(y / d) * 180 / Math.PI - lo) / step)), u = (Math.atan2(x, z) / (2 * Math.PI) + 1) % 1 * cols;
    list.push(i); U.push(u); V.push(v); D.push(d); const k = (a[i] < 0 ? n : 0) + Math.round(v) * cols + Math.round(u) % cols, far = R[Math.round(v) * cols + Math.round(u) % cols] / 2000; if (d > far - NEAR && d < least[k]) least[k] = d;
  }
  let push = new Float32Array(n * 2);
  for (let k = 0; k < n * 2; k++) { const c = k % cols, side = Math.min(c, cols - c) / cols * 360, far = R[k % n] / 2000; if (least[k] < 9 && far > .02) push[k] = Math.min(MOST, Math.max(0, far + GAP - least[k])) * soft(42, 72, side); }
  /* evened out: first the largest of the neighbours, then their mean */
  for (const widest of [true, false, false]) { const q = new Float32Array(n * 2);
    for (let l = 0; l < 2; l++) for (let j = 0; j < rows; j++) for (let c = 0; c < cols; c++) { let m = 0, s = 0, w = 0; for (let e = -1; e <= 1; e++) for (let f = -1; f <= 1; f++) { const J = j + e; if (J < 0 || J >= rows) continue; const p = push[l * n + J * cols + (c + f + cols) % cols], g = (2 - Math.abs(e)) * (2 - Math.abs(f)); m = Math.max(m, p); s += p * g; w += g; } q[l * n + j * cols + c] = widest ? m : s / w; }
    push = q; }
  list.forEach((i, t) => {
    const l = a[i] < 0 ? n : 0, i0 = Math.floor(U[t]) % cols, i1 = (i0 + 1) % cols, j = Math.floor(V[t]), fu = U[t] - Math.floor(U[t]), fv = V[t] - j, at = (k: number) => push[l + k * cols + i0] * (1 - fu) + push[l + k * cols + i1] * fu, m = (at(j) * (1 - fv) + at(j + 1) * fv) * (1 - soft(.095, .125, a[i + 1] - cy));
    if (m < 1e-5) return; const k = 1 + m / D[t], s = l ? -1 : 1; a[i] = s * (cx + (a[i] * s - cx) * k); a[i + 1] = cy + (a[i + 1] - cy) * k; a[i + 2] = cz + (a[i + 2] - cz) * k;
  });
}
