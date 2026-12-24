/* Earrings (tools/avatar/specs.py, rings) sit on fixed points of the ear, but the ear is not always to be seen: hair hangs over it, headphones lie on it.
   Every ring is judged by itself, on each ear: one whose place is covered is left out, or it would seem to come out of the hair. When the lobe is covered, so is the ear.
   Points are x = across, y = up, z = forward, in metres. */
import type {BufferGeometry} from "three";
type Pts = ArrayLike<number>;
/* the single rings, each as the places its corners have in the index: corners that share a point, and pieces that touch (the ball of a stud and its shine) */
function split(p: Pts, idx: Pts): number[][] {
  const up = Array.from({length: p.length / 3}, (_, i) => i), top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < idx.length; i += 3) { up[top(idx[i + 1])] = top(idx[i]); up[top(idx[i + 2])] = top(idx[i]); }
  const all = new Map<number, {at: number[]; lo: number[]; hi: number[]}>();
  for (let i = 0; i < idx.length; i++) { const k = top(idx[i]); let q = all.get(k); if (!q) all.set(k, q = {at: [], lo: [9, 9, 9], hi: [-9, -9, -9]}); q.at.push(i); for (let r = 0; r < 3; r++) { const v = p[idx[i] * 3 + r]; q.lo[r] = Math.min(q.lo[r], v); q.hi[r] = Math.max(q.hi[r], v); } }
  const out: {at: number[]; lo: number[]; hi: number[]}[] = [];
  for (const q of all.values()) { const o = out.find(o => o.lo.every((v, r) => v < q.hi[r] && o.hi[r] > q.lo[r])); if (o) { o.at.push(...q.at); o.lo = o.lo.map((v, r) => Math.min(v, q.lo[r])); o.hi = o.hi.map((v, r) => Math.max(v, q.hi[r])); } else out.push(q); }
  return out.map(q => q.at);
}
/* how much of each ring (0..1) something lies over, seen from the side or `turn` radians further to the front. What the ring sticks out through covers it too, so everything counts that lies further out than the ring's inside, or than the ear where it sits (`on`, places in `skin`): under a hat hair and ear are pressed in */
function hidden(p: Pts, at: number[][], idx: Pts, skin: Pts, on: number[], over: BufferGeometry[], turn = 0): number[] {
  const C = Math.cos(turn), S = Math.sin(turn);
  const rings = at.map((a, n) => { const side = p[idx[a[0]] * 3] < 0 ? -1 : 1, step = Math.max(1, Math.floor(a.length / 90)), q: number[][] = []; for (let i = 0; i < a.length; i += step) { const k = idx[a[i]] * 3, x = p[k] * side, z = p[k + 2]; q.push([x * C + z * S, p[k + 1], z * C - x * S]); }
    const lim = (f: (...v: number[]) => number, r: number) => f(...q.map(v => v[r])); return {side, q, hit: new Uint8Array(q.length), near: Math.min(lim(Math.min, 0), skin[on[n]] * side * C + skin[on[n] + 2] * S), y0: lim(Math.min, 1), y1: lim(Math.max, 1), z0: lim(Math.min, 2), z1: lim(Math.max, 2)}; });
  for (const g of over) {
    const a = g.getAttribute("position").array, t = g.index!.array, end = Math.min(t.length, g.drawRange.count);
    for (let i = 0; i < end; i += 3) {
      const A = t[i] * 3, B = t[i + 1] * 3, D = t[i + 2] * 3, ya = a[A + 1], yb = a[B + 1], yd = a[D + 1];
      for (const r of rings) {
        if (a[A] * r.side < .06 || ya < r.y0 && yb < r.y0 && yd < r.y0 || ya > r.y1 && yb > r.y1 && yd > r.y1) continue;
        const z = (k: number) => a[k + 2] * C - a[k] * r.side * S, x = (k: number) => a[k] * r.side * C + a[k + 2] * S, za = z(A), zb = z(B), zd = z(D);
        if (za < r.z0 && zb < r.z0 && zd < r.z0 || za > r.z1 && zb > r.z1 && zd > r.z1) continue; const area = (yb - ya) * (zd - za) - (yd - ya) * (zb - za); if (Math.abs(area) < 1e-12) continue;
        for (let n = 0; n < r.q.length; n++) if (!r.hit[n]) { const y = r.q[n][1] - ya, w = r.q[n][2] - za, u = (y * (zd - za) - (yd - ya) * w) / area, v = ((yb - ya) * w - y * (zb - za)) / area; if (u >= 0 && v >= 0 && u + v <= 1 && x(A) * (1 - u - v) + x(B) * u + x(D) * v > r.near) r.hit[n] = 1; }
      }
    }
  }
  return rings.map(r => r.hit.reduce((s, h) => s + h, 0) / r.hit.length);
}
/* how far the lobe can be out of sight before the ear counts as covered (the mean of the side and halfway to the front: a lock that only hangs beside it hides it from one of them),
   and how much of a small ring on the rim, where the hair lies close, before that ring is left out */
const EAR = .4, RIM = .3;
const parts = new WeakMap<Pts, {at: number[]; on: number}[]>();
/* the point of the skin nearest to the middle of a ring */
function nearest(p: Pts, idx: Pts, at: number[], skin: Pts) {
  const c = [0, 1, 2].map(r => at.reduce((s, i) => s + p[idx[i] * 3 + r], 0) / at.length); let best = 9, k = 0;
  for (let i = 0; i < skin.length; i += 3) { const d = Math.hypot(skin[i] - c[0], skin[i + 1] - c[1], skin[i + 2] - c[2]); if (d < best) { best = d; k = i; } } return k;
}
/* the corners to draw. p = the points as they are now, idx = all corners, of which the first `end` can be seen at all (a turban, a beanie), over = what may lie over the ears, moved into place.
   start = the points of the rings and of the skin on the start figure, skin = the skin as it is now */
export function seenRings(p: Pts, idx: Pts, end: number, start: [Pts, Pts], skin: Pts, over: BufferGeometry[]): number[] {
  let all = parts.get(idx); if (!all) parts.set(idx, all = split(start[0], idx).map(at => ({at, on: nearest(start[0], idx, at, start[1])})));
  const use = all.filter(q => q.at[0] < end), at = use.map(q => q.at), on = use.map(q => q.on), side = hidden(p, at, idx, skin, on, over), front = hidden(p, at, idx, skin, on, over, .8), out: number[] = [], height = (q: number[]) => p[idx[q[0]] * 3 + 1];
  for (const s of [1, -1]) {
    const ear = at.map((_, n) => n).filter(n => p[idx[at[n][0]] * 3] * s > 0).sort((a, b) => height(at[a]) - height(at[b])), [lobe, ...rim] = ear;
    if (lobe === undefined || (side[lobe] + front[lobe]) / 2 > EAR) continue;
    for (const n of [lobe, ...rim.filter(n => side[n] <= RIM)]) for (const i of at[n]) out.push(idx[i]);
  }
  return out;
}
