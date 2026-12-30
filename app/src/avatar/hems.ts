/* Trouser legs over a shoe. The trousers were draped over the first pairs of shoes, and another shoe is higher or longer here and there and would come out through the cloth.
   So a shoe can bring a small table with it (`hem` in its row, made by hemroom() in tools/avatar/cobbler.py): how far it reaches from a point low down in it, for every direction round it and upwards.
   Where the innermost cloth lies further in than that, all the cloth in that direction is moved out by the same distance, so that the layers of a hem and its folds stay as they were sewn.
   In front the hem goes in behind the tongue, as it does on a real shoe, so there nothing is moved: `front` = how many degrees to each side. Less for a leg that lies on top of the laces (trousers.py, slouch): that one is moved out in front too, but by no more than `lace`, or it would crumple there. */
import type * as THREE from "three";
export type Hem = {c: number[]; cols: number; rows: number; lo: number; r: number[]};
const GAP = .0030, MOST = .026, NEAR = .042;
export const LACE = .008;
const soft = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function overShoe(a: Float32Array, h: Hem, front = 42, lace = 0) {
  const {cols, rows, lo, r: R} = h, [cx, cy, cz] = h.c, step = (90 - lo) / (rows - 1), top = cy + .125, n = cols * rows, list: number[] = [];
  /* the place of each point in the table (one half for each leg), and the innermost cloth in every square of it */
  const least = new Float32Array(n * 2).fill(9), U: number[] = [], V: number[] = [], D: number[] = [];
  for (let i = 0; i < a.length; i += 3) {
    if (a[i + 1] > top) continue;
    const x = Math.abs(a[i]) - cx, y = a[i + 1] - cy, z = a[i + 2] - cz, d = Math.hypot(x, y, z), v = Math.min(rows - 1.001, Math.max(0, (Math.asin(y / d) * 180 / Math.PI - lo) / step)), u = (Math.atan2(x, z) / (2 * Math.PI) + 1) % 1 * cols;
    list.push(i); U.push(u); V.push(v); D.push(d); const k = (a[i] < 0 ? n : 0) + Math.round(v) * cols + Math.round(u) % cols, far = R[Math.round(v) * cols + Math.round(u) % cols] / 2000; if (d > far - NEAR && d < least[k]) least[k] = d;
  }
  let push = new Float32Array(n * 2);
  for (let k = 0; k < n * 2; k++) { const c = k % cols, side = Math.min(c, cols - c) / cols * 360, far = R[k % n] / 2000; if (least[k] < 9 && far > .02) { const w = soft(front, front + 30, side); push[k] = Math.min(w * MOST + (1 - w) * lace, Math.max(0, far + GAP - least[k]) * (lace ? 1 : w)); } }
  /* evened out: first the largest of the neighbours, then their mean */
  for (const widest of [true, false, false]) { const q = new Float32Array(n * 2);
    for (let l = 0; l < 2; l++) for (let j = 0; j < rows; j++) for (let c = 0; c < cols; c++) { let m = 0, s = 0, w = 0; for (let e = -1; e <= 1; e++) for (let f = -1; f <= 1; f++) { const J = j + e; if (J < 0 || J >= rows) continue; const p = push[l * n + J * cols + (c + f + cols) % cols], g = (2 - Math.abs(e)) * (2 - Math.abs(f)); m = Math.max(m, p); s += p * g; w += g; } q[l * n + j * cols + c] = widest ? m : s / w; }
    push = q; }
  list.forEach((i, t) => {
    const l = a[i] < 0 ? n : 0, i0 = Math.floor(U[t]) % cols, i1 = (i0 + 1) % cols, j = Math.floor(V[t]), fu = U[t] - Math.floor(U[t]), fv = V[t] - j, at = (k: number) => push[l + k * cols + i0] * (1 - fu) + push[l + k * cols + i1] * fu, m = (at(j) * (1 - fv) + at(j + 1) * fv) * (1 - soft(.095, .125, a[i + 1] - cy));
    if (m < 1e-5) return; const k = 1 + m / D[t], s = l ? -1 : 1; a[i] = s * (cx + (a[i] * s - cx) * k); a[i + 1] = cy + (a[i + 1] - cy) * k; a[i + 2] = cz + (a[i + 2] - cz) * k;
  });
}
/* Long trousers hide the shaft of a boot. A long skirt and trousers with a cuff end above the ankle and come down over the whole boot: it says how far it reaches round the leg, height by height (`hall`, made by reach() in tools/avatar/boots.py), and where the cloth lies further in it is let out */
export type Hall = {c: number[]; y: number[]; cols: number; rows: number; r: number[]; leg: number[]};
export function overBoot(a: Float32Array, h: Hall) {
  const {cols, rows, r: R} = h, [cx, cz] = h.c, [y0, y1] = h.y, n = cols * rows, list: number[] = [], U: number[] = [], V: number[] = []; let push = new Float32Array(n * 2);
  for (let i = 0; i < a.length; i += 3) {
    if (a[i + 1] > y1 + .07) continue; const x = Math.abs(a[i]) - cx, z = a[i + 2] - cz, d = Math.hypot(x, z), v = Math.min(rows - 1.001, Math.max(0, (a[i + 1] - y0) / (y1 - y0) * (rows - 1))), u = (Math.atan2(x, z) / (2 * Math.PI) + 1) % 1 * cols;
    list.push(i); U.push(u); V.push(v); const g = Math.round(v) * cols + Math.round(u) % cols, k = (a[i] < 0 ? n : 0) + g, far = R[g] / 2000 + .004 - d; if (far > 0 && far < .045 && a[i + 1] < y1 + .01) push[k] = Math.max(push[k], far);
  }
  for (const widest of [true, true, false, false]) { const q = new Float32Array(n * 2);
    for (let l = 0; l < 2; l++) for (let j = 0; j < rows; j++) for (let c = 0; c < cols; c++) { let m = 0, s = 0, w = 0; for (let e = -1; e <= 1; e++) for (let f = -1; f <= 1; f++) { const J = Math.min(rows - 1, Math.max(0, j + e)), p = push[l * n + J * cols + (c + f + cols) % cols], g = (2 - Math.abs(e)) * (2 - Math.abs(f)); m = Math.max(m, p); s += p * g; w += g; } q[l * n + j * cols + c] = widest ? m : s / w; }
    push = q; }
  list.forEach((i, t) => {
    const l = a[i] < 0 ? n : 0, i0 = Math.floor(U[t]) % cols, i1 = (i0 + 1) % cols, j = Math.floor(V[t]), fu = U[t] - Math.floor(U[t]), fv = V[t] - j, at = (k: number) => push[l + k * cols + i0] * (1 - fu) + push[l + k * cols + i1] * fu, s = l ? -1 : 1, x = a[i] * s - cx, z = a[i + 2] - cz, d = Math.hypot(x, z) || 1;
    const m = (at(j) * (1 - fv) + at(j + 1) * fv) * (1 - soft(y1, y1 + .07, a[i + 1])) * soft(0, .04, a[i] * s); if (m > 1e-5) { a[i] = s * (cx + x * (1 + m / d)); a[i + 2] = cz + z * (1 + m / d); }
  });
}
/* Leggings go down into a boot. There they lie close to the leg, which has the room it needs in the shaft */
const CLOSE = .0012;
export function intoBoot(a: Float32Array, {c: [cx, cz], y: [y0, y1], cols, rows, leg}: Hall) {
  for (let i = 0; i < a.length; i += 3) {
    if (a[i + 1] > y1 + .05) continue; const s = a[i] < 0 ? -1 : 1, x = a[i] * s - cx, z = a[i + 2] - cz, d = Math.hypot(x, z) || 1, v = Math.min(rows - 1.001, Math.max(0, (a[i + 1] - y0) / (y1 - y0) * (rows - 1))), u = (Math.atan2(x, z) / (2 * Math.PI) + 1) % 1 * cols;
    const i0 = Math.floor(u) % cols, i1 = (i0 + 1) % cols, j = Math.floor(v), fu = u - Math.floor(u), fv = v - j, at = (k: number) => leg[k * cols + i0] * (1 - fu) + leg[k * cols + i1] * fu, most = (at(j) * (1 - fv) + at(j + 1) * fv) / 2000 + CLOSE;
    if (d > most) { const k = 1 + (most / d - 1) * (1 - soft(y1 - .02, y1 + .05, a[i + 1])); a[i] = s * (cx + x * k); a[i + 2] = cz + z * k; }
  }
}
/* An open shoe shows the figure's own foot. The shoe says how the foot stands in it (`bed` in its row, made by standson() in tools/avatar/sandals.py): for some places from the heel to the toes, the middle of the foot before and after,
   how much narrower it gets, how much higher it stands, how much thicker it is, and where that place of it is then. The ankle stays where it is. */
export type Bed = number[][];
export function onBed(a: Float32Array, bed: Bed) {
  for (let i = 0; i < a.length; i += 3) {
    if (a[i + 1] > .13) continue; const s = a[i] < 0 ? -1 : 1, z = a[i + 2]; let j = 0; while (j < bed.length - 2 && z > bed[j + 1][0]) j++;
    const p = bed[j], q = bed[j + 1], u = soft(p[0], q[0], z), at = (k: number) => p[k] + (q[k] - p[k]) * u, f = 1 - soft(.055, .125, a[i + 1]), x = a[i] * s;
    a[i] = s * (x + f * (at(2) + (x - at(1)) * at(3) - x)); a[i + 1] += f * (at(4) + a[i + 1] * (at(5) - 1)); a[i + 2] += f * (at(6) - (p[0] + (q[0] - p[0]) * u));
  }
}
/* Trousers with a cuff and long skirts end above the ankle, and the legs aren't drawn under them. In a shoe without a sock the foot would then end in the air: the lowest part of the leg is drawn there after all.
   Puts its triangles last among those of the legs, once for all figures; gives how many indices they are */
const SHIN = .17;
export function shin(g: THREE.BufferGeometry, parts: [string, number, number][]): number {
  const p = g.getAttribute("rest"), index = g.index!.array, [, from, count] = parts.find(q => q[0] === "legs")!, rest: number[] = [], near: number[] = [];
  for (let i = from; i < from + count; i += 3) { const f = [index[i], index[i + 1], index[i + 2]]; (f.some(q => p.getY(q) < SHIN) ? near : rest).push(...f); }
  index.set([...rest, ...near], from); return near.length;
}
