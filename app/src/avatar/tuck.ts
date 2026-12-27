import * as THREE from "three";

/* A thin top is tucked into trousers with a high waist, so that the waistband, the belt or the bow is seen. The trousers say how high they reach and how wide they are there (`rise` in their row, tools/avatar/highwaist.py).
   A thick top or a jacket hangs outside as it always did, and presses the waistband flat instead (the move `under` in the trousers' file) */
export type Rise = {top: number; at: number[]; r: number[]};
/* the tops that are thin enough to be tucked in */
export const THIN = ["top-tee", "top-fit", "top-stripe", "top-blouse", "top-bowblouse", "top-polo", "top-shirt", "top-turtle"];
/* the cloth lies this far inside the edge of the waistband, and swells out again to its own width above it: SWELL = how fast (metres). GATHER = how deep its small folds are there, FADE = how far up they run */
const INSIDE = .0075, SWELL = .013, GATHER = .0062, FADE = .052;
/* small, uneven gathers all the way round: how far out they stand (-1 to 1) at an angle. Fewer of them higher up */
const wave = (t: number, n: number, p: number) => Math.sin(n * t + 1.4 * Math.sin(3 * t + p) + .9 * Math.sin(7 * t + 2 * p));
const gathers = (t: number, h: number) => (wave(t, 17, .7) * .62 + wave(t, 29, 2.1) * .38 * Math.exp(-h / .025)) * (.62 + .38 * Math.sin(5 * t + 1.7));
/* a = the points of the top, arms = how much of each one goes with the arms (they stay where they are). Gives back how much of each point's direction is new, for the light */
export function tuckIn(a: Float32Array, w: Rise, arms: Float32Array) {
  const n = w.r.length, lit = new Float32Array(arms.length);
  for (let i = 0; i < a.length; i += 3) {
    const own = 1 - arms[i / 3], h = a[i + 1] - w.top; if (own <= 0 || h > .16) continue;
    const x = a[i] - w.at[0], z = a[i + 2] - w.at[1], r = Math.hypot(x, z) || 1e-6, t = Math.atan2(x, z), u = (t / (2 * Math.PI) + 1) % 1 * n, j = Math.floor(u), f = u - j, band = (w.r[j % n] * (1 - f) + w.r[(j + 1) % n] * f) * 1e-4, inn = band - INSIDE;
    /* above the waistband the cloth hangs over its edge a little; below it lies inside, drawn together so that the hem never reaches down to where the legs part */
    const up = Math.max(h, 0), full = Math.max(r, band + .005) + .003 * Math.exp(-(((up - .020) / .022) ** 2)), to = h < 0 ? Math.min(r, inn - .012 * Math.min(1, -h / .020)) : inn + (full - inn) * (1 - Math.exp(-up / SWELL)) + gathers(t, up) * GATHER * Math.exp(-up / FADE) * Math.min(1, up / .008), k = own * (to / r - 1);
    a[i] += x * k; a[i + 2] += z * k; a[i + 1] -= h < 0 ? h * .6 * own : .006 * own * Math.exp(-(((h - .012) / .014) ** 2)); lit[i / 3] = own * Math.min(1, (.16 - h) / .06);
  }
  return lit;
}
/* the direction of each point as the cloth lies now, mixed into the stored one (`stored`) where it has moved */
export function relit(a: Float32Array, stored: ArrayLike<number>, index: THREE.BufferAttribute, lit: Float32Array) {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3)); g.setIndex(index); g.computeVertexNormals(); const n = g.getAttribute("normal").array as Float32Array;
  for (let i = 0; i < lit.length; i++) for (let k = 0; k < 3; k++) n[i * 3 + k] = stored[i * 3 + k] * (1 - lit[i]) + n[i * 3 + k] * lit[i];
  return n;
}
