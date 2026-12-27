/* What lies on the shoulders goes with them. A head cloth and the straps of a bag are made on a figure that stands with its arms down, and they follow the chest: when an arm is lifted,
   the shoulder of the jumper would come up through them. So each of their points that lies close to the top gets as much of the shoulder and the arm as the cloth under it has. Neck and chest count too: a scarf
   that went with the head all the way down was pressed into the shoulder when the head leant or turned */
import {BufferAttribute, type BufferGeometry} from "three";
import {soft} from "./rig";

/* closer than NEAR a point lies on the cloth, further away than FAR it hangs free (m); nothing below LOW lies on a shoulder. The cloth under it is seen as one point for every STEP, and what lies WIDTH further away than the nearest says a third as much */
const NEAR = .018, FAR = .055, LOW = 1.0, STEP = .015, WIDTH = .006, PART = /^(shoulder|cap\d|ball|arm|turn|low)[LR]$/, STEM = /^(spine|chest|neck|head)$/;
const cell = (x: number, y: number, z: number, s: number) => (Math.floor(x / s) + 128) * 65536 + (Math.floor(y / s) + 128) * 256 + Math.floor(z / s) + 128;
type Under = {joints: number[]; at: number[][]; near: Map<number, number[]>};
/* the clothes around the shoulders: places, each with its share of the joints that are asked for */
function under(tops: BufferGeometry[], joints: number[]): Under {
  const sum = new Map<number, number[]>(), slot = new Map(joints.map((j, i) => [j, 4 + i]));
  for (const t of tops) {
    const p = t.getAttribute("position").array, ix = t.getAttribute("skinIndex").array, wt = t.getAttribute("skinWeight").array;
    for (let v = 0, i = 0; i < p.length; v += 4, i += 3) if (p[i + 1] > LOW - FAR) {
      const c = cell(p[i], p[i + 1], p[i + 2], STEP); let s = sum.get(c); if (!s) sum.set(c, s = new Array(4 + joints.length).fill(0));
      s[0]++; s[1] += p[i]; s[2] += p[i + 1]; s[3] += p[i + 2]; for (let e = 0; e < 4; e++) { const k = wt[v + e] && slot.get(ix[v + e]); if (k) s[k] += wt[v + e] / 255; }
    }
  }
  const at = [...sum.values()].map(s => s.map((x, i) => i ? x / s[0] : x)), near = new Map<number, number[]>();
  at.forEach((s, k) => { const c = cell(s[1], s[2], s[3], FAR), l = near.get(c); if (l) l.push(k); else near.set(c, [k]); });
  return {joints, at, near};
}
/* g = the piece as this figure wears it, own = the piece as it was made, tops = the clothes it can lie on, names = the joints in the order of the skeleton.
   free = a cloth that hangs from the head (the ghutra): it goes with the shoulder and less with the arm, which comes up in front of it */
export function onShoulders(g: BufferGeometry, own: BufferGeometry, tops: BufferGeometry[], names: string[], free = false) {
  const key = [g, ...tops].map(q => q.id + "," + q.userData.key).join("|"); if (!own.getAttribute("skinIndex") || g.userData.shoulders === key) return; g.userData.shoulders = key;
  const {joints, at, near} = under(tops, names.flatMap((n, j) => PART.test(n) || !free && STEM.test(n) ? [j] : [])), stem = joints.map(j => STEM.test(names[j])), much = joints.map(j => free && names[j][0] !== "s" ? .4 : 1), n = joints.length;
  const I = own.getAttribute("skinIndex").array, W = own.getAttribute("skinWeight").array, ix = new Uint8Array(I), wt = new Uint8Array(W), p = g.getAttribute("position").array, share = new Float64Array(n);
  for (let v = 0, i = 0; i < p.length; v += 4, i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2]; if (y < LOW) continue; share.fill(0); let all = 0, d0 = FAR;
    const by: [number, number[]][] = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const q of near.get(cell(x + a * FAR, y + b * FAR, z + c * FAR, FAR)) || []) {
      const s = at[q], d = Math.sqrt((s[1] - x) ** 2 + (s[2] - y) ** 2 + (s[3] - z) ** 2); if (d < FAR) { by.push([d, s]); if (d < d0) d0 = d; } }
    /* the cloth right under it says most, however far down it lies */
    for (const [d, s] of by) { const w = Math.exp((d0 - d) / WIDTH); all += w; for (let e = 0; e < n; e++) share[e] += w * s[4 + e]; }
    const k = 1 - soft(NEAR, FAR, d0); if (!all || !k) continue;
    /* the shoulder and the arm take their part, and what the point had of the other joints shares the rest */
    const mine: [number, number][] = [], rest: [number, number][] = []; let part = 0, left = 0;
    for (let e = 0; e < n; e++) { let had = 0; for (let r = 0; r < 4; r++) if (I[v + r] === joints[e]) had += W[v + r] / 255; const w = share[e] / all * much[e] - had; had += (stem[e] ? w : Math.max(0, w)) * k; if (had > .002) { mine.push([joints[e], had]); part += had; } }
    if (!part) continue; for (let r = 0; r < 4; r++) if (W[v + r] && !joints.includes(I[v + r])) { rest.push([I[v + r], W[v + r] / 255]); left += W[v + r] / 255; }
    const less = left ? Math.max(0, 1 - part) / left : 0, best = [...mine, ...rest.map(([j, w]): [number, number] => [j, w * less])].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = best.reduce((a, b) => a + b[1], 0);
    /* the four that weigh most, together 255 */
    let to = 255; for (let r = 3; r >= 0; r--) { const [j, w] = best[r] || [0, 0], q = r ? Math.round(w / sum * 255) : to; ix[v + r] = j; wt[v + r] = q; to -= q; }
  }
  g.setAttribute("skinIndex", new BufferAttribute(ix, 4)); g.setAttribute("skinWeight", new BufferAttribute(wt, 4, true));
}
