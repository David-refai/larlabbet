/* The shoulder. In the files the cloth and the skin on top of it go over from the body to the arm a little at a time all the way from the neck, and between two places a point goes the straight way: the shoulder of a
   lifted arm sank in towards its joint, the arm came out of the side of the neck, and beside the collar the cloth folded over itself (David 2026-12-24: "the hand seems to take the shoulders away when it turns, where are
   the shoulders?"). In his pictures the shoulder stays a level line from the collar out, and the arm goes on from it.

   So eight more joints lie where the arm's own one is. Seven caps take an eighth of its turn, two eighths and so on, so that the cloth goes round the shoulder as over a ball, and the last one, `ball`, takes the whole of it. The
   rounding alone leaves a step where the arm begins, a different one on every build, so the caps are also led along one smooth line from the edge of the shoulder to the arm (`yoke`). They are not in the files: `cover`
   hands them their part of the weights when a mesh is unpacked */
import {Quaternion, Vector3, type TypedArray} from "three";
import {soft, type Rig, type Side} from "./rig";

const N = 7, SIDES: Side[] = ["L", "R"];
/* the joints: name, the one it sits on, where it lies */
export const CAPS: [string, string, string][] = SIDES.flatMap(s => [...Array(N + 1).keys()].map((i): [string, string, string] => [(i < N ? "cap" + (i + 1) : "ball") + s, "shoulder" + s, "arm" + s]));
/* the outline of a T-shirt over the top of the left shoulder on the body that everybody has, as it is seen from the front, metres: two places before the sleeve begins, one for each cap and one for the ball. They follow
   the build (figure.ts) */
const OUT = [[.1048, 1.2913], [.1162, 1.2870], [.1371, 1.2774], [.1519, 1.2708], [.1647, 1.2638], [.1765, 1.2557], [.1877, 1.2445], [.1991, 1.2301], [.2111, 1.2084], [.2265, 1.1694]];
export const LINE: [string, number[]][] = SIDES.flatMap(s => OUT.map(([x, y], i): [string, number[]] => ["over" + i + s, [s === "L" ? x : -x, y, -.038]]));
/* On top (ABOVE, metres over the arm's joint) the sleeve begins where a sleeve is sewn on: SEAM = metres from the slanting plane of that seam. What lies further in belongs to the shoulder more and more from the neck out
   (YOKE, metres from the middle), and what lies further down is as in the files. Between DOWN metres along the arm the ball goes over into the arm's own shape, slowly, for the cloth that a raised arm pushes together
   needs the room */
const ABOVE = [-.01, .04], SEAM = [-.05, .08], YOKE = [.05, .21], DOWN = [.03, .18], FIRST = .16, ROUND = [.02, .13], ARM = /^(arm|fore|hand|index|middle|grip|little|thumb)/;
/* a hood that lies on the shoulders goes with them only so much, or its edge would stand up beside the neck like a horn when they are lifted. And the edge of a vest is one stiff band round the armhole: from EDGE metres on (as in
   SEAM) all of it turns as one, over the sleeve that comes out from under it, or it would be folded up into a small tongue */
export const LIES: Record<string, number> = {hood: 1, vest: 2}; const LYING = .5, EDGE = [-.004, .012];
/* from the shoulder to the arm along the seam distance: half even, half soft at the ends */
const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t / 2 + t * t * (3 - 2 * t) / 2; };
/* how much of each point goes with the arms as the files have it, for the shape of the builds and the straps of a bag: by its weights */
export const armOf = new WeakMap<object, Float32Array>();

/* `first` = the number of the first cap; `worn` = the skin and what covers the shoulders. The elbow's joints have their part already (`along` in twist.ts), with numbers after those of the file */
export function cover(bones: [string, string | null, number[]][], p: ArrayLike<number>, ix: TypedArray, wt: TypedArray, first: number, worn: boolean, lies?: Uint8Array | null) {
  const at = Object.fromEntries(bones.map(([n, , q], i) => [n, {i, p: q}])), part = bones.map(([n]) => ARM.test(n)), limb = (i: number) => part[i] ?? true, share = new Float32Array(ix.length / 4);
  for (let k = 0; k < ix.length; k++) if (wt[k] && limb(ix[k])) share[k >> 2] += wt[k] / 255; armOf.set(wt, share);
  SIDES.forEach((s, m) => {
    const arm = at["arm" + s].i, own = at["shoulder" + s].i, j0 = at["arm" + s].p, d = at["fore" + s].p.map((x, i) => x - j0[i]), l = Math.hypot(...d), sg = m ? -1 : 1, id = first + m * (N + 1), chain = [own, ...Array(N + 1).keys()].map((i, k) => k ? id + i : i);
    for (let v = 0; v < ix.length; v += 4) {
      const j = v / 4 * 3, body: [number, number][] = [], low: [number, number][] = []; let a = 0, o = 0, all = 0, far = 0;
      for (let k = v; k < v + 4; k++) if (wt[k]) { all += wt[k]; if (ix[k] === arm) a = wt[k]; else if (ix[k] === own) o = wt[k]; else if (limb(ix[k])) { low.push([ix[k], wt[k]]); far += wt[k]; } else body.push([ix[k], wt[k]]); }
      if (!(a + o)) continue; a += far;
      const x = p[j] - j0[0], y = p[j + 1] - j0[1], top = worn ? soft(ABOVE[0], ABOVE[1], y) : 0; let k = a < all ? o / (all - a) : 1;
      /* on the outside of the arm, from the shoulder down, the files give what lies in a fold to the arm sooner or later than what lies beside it, and a lifted arm pushed the cloth over itself there. So the place alone decides */
      const z = p[j + 2] - j0[2], along = (x * d[0] + y * d[1] + z * d[2]) / l, u = along / l, px = x - u * d[0], py = y - u * d[1], pz = z - u * d[2], outer = (px * -d[1] * sg + py * d[0] * sg) / Math.hypot(d[0], d[1]) / Math.max(1e-6, Math.hypot(px, py, pz)), by = worn ? soft(-.2, .4, outer) * soft(-.01, .03, along) : 0;
      if (by) a += (all * (1 - FIRST * (1 - ease(ROUND[0], ROUND[1], along))) - a) * by;
      const how = lies?.[v / 4], seam = .983 * x * sg - .184 * y;
      if (top) { a += (all * ease(SEAM[0], SEAM[1], how === LIES.vest ? seam - plus(seam - EDGE[0], EDGE[1]) : seam) - a) * top; k += (soft(YOKE[0], YOKE[1], p[j] * sg) - k) * top; }
      const part_ = how === LIES.hood ? LYING : 1, both = (a + (all - a) * k) * part_, turn = both ? (a * part_ / both + (a / all - a * part_ / both) * top) * part_ * (N + 1) : 0, n = Math.min(N, Math.floor(turn)), f = turn - n, down = ease(DOWN[0], DOWN[1], along), sum = body.reduce((q, [, w]) => q + w, 0);
      const to: [number, number][] = body.map(([i, w]) => [i, w / sum * (all - both)]); if (!sum) to.push([at.chest.i, all - both]);
      to.push([chain[n], both * (1 - f)]); if (n < N) to.push([chain[n + 1], both * f]); else { const whole = Math.max(0, both * f - far); to.push([id + N, whole * (1 - down)], [arm, whole * down], ...low); }
      /* four joints at most move a point: the weakest goes over to the strongest of its kind */
      to.sort((q, w) => w[1] - q[1]); while (to.length > 4) { const [i, w] = to.pop()!, b = body.some(q => q[0] === i); (to.find(q => body.some(e => e[0] === q[0]) === b) || to[0])[1] += w; }
      let left = all; for (let e = 3; e >= 0; e--) { const w = !to[e] ? 0 : e ? Math.min(left, Math.round(to[e][1])) : left; ix[v + e] = w ? to[e][0] : 0; wt[v + e] = w; left -= w; }
    }
  });
}

/* The line of a lifted arm. It begins at the edge of the shoulder and ends on the arm, where the ball is. The ball keeps its own shape as long as the arm's upper side comes out of the shoulder between NEAR metres inside that
   edge and FAR metres outside it. An arm that is held out lies too low for that: then the ball is fuller on the side the arm goes to (as the muscle over the joint is when it is pressed together), measured from HEEL metres
   on the other side. A thick arm that points up is pressed flat there instead (FULL = how much at most). None of it when the arm hangs (SWUNG, radians). When the arm points up the shoulder meets it further out, and then the
   ball slides along it to PAST metres beyond that place, so that the line has room to turn; and if they meet inside the edge, the line begins LEAD metres before that */
const FULL = [-.25, .2], HEEL = .05, FAR = .035, NEAR = .012, PAST = .02, LEAD = .006, SWUNG = [.25, 1.1], MU = 1.05, M = 24;
/* x where it is positive, with a soft corner of the width `w` */
const plus = (x: number, w: number) => (x + Math.hypot(x, w)) / 2;
const kept = (i: number) => soft(YOKE[0], YOKE[1], OUT[i][0]), v = () => new Vector3(), one = new Quaternion(), q = new Quaternion(), back = new Quaternion(), j1 = v(), a1 = v(), e = v(), e1 = v(), dir = v(), edge = v(), t0 = v(), w = v(), p = v(), end = v(), n = v(), c1 = v(), c2 = v(), way = Array.from({length: M + 1}, v), len = new Float64Array(M + 1);
/* `swing` = how the arm is turned in the frame of the shoulder, `u` = the way it lies at rest */
export function yoke(r: Rig, s: Side, swing: Quaternion, u: Vector3) {
  const {b, rest} = r, S = b["shoulder" + s], J = rest["arm" + s], over = (i: number) => rest["over" + i + s];
  for (let i = 0; i <= N; i++) { const h = b[CAPS[(s === "L" ? 0 : N + 1) + i][0]]; h.quaternion.copy(one).slerp(swing, (i + 1) / (N + 1)); h.matrixAutoUpdate = false; h.updateMatrix(); h.matrixWorldNeedsUpdate = true; }
  a1.copy(u).applyQuaternion(swing); const g = soft(SWUNG[0], SWUNG[1], u.angleTo(a1)); e.copy(a1).addScaledVector(u, -a1.dot(u)); if (!g || e.lengthSq() < 1e-9) return; e.normalize(); e1.copy(e).applyQuaternion(swing);
  /* everything as seen from the chest, as if it stood as at rest: where the arm's joint is, and the edge of the shoulder with its slope */
  j1.copy(J).sub(rest["shoulder" + s]).applyQuaternion(S.quaternion).add(S.position).add(rest.chest); back.copy(S.quaternion).invert(); dir.copy(a1).applyQuaternion(S.quaternion);
  const room = (o: Vector3, i: number) => o.copy(over(i)).sub(J).applyQuaternion(S.quaternion).add(j1).lerp(over(i), 1 - kept(i)); room(edge, 1); t0.copy(edge).sub(room(p, 0)).normalize();
  /* how full the ball is, where the arm comes out of the shoulder (`meet`, metres from the edge) and how far along the arm that is */
  p.copy(over(N + 2)).sub(J); w.copy(edge).sub(j1); way[0].copy(e1).applyQuaternion(S.quaternion); const r0 = p.dot(e), side = r0 / Math.max(1e-6, n.copy(p).addScaledVector(u, -p.dot(u)).length()), high = w.dot(way[0]), up = -t0.dot(way[0]), c = t0.dot(dir);
  const at = [high + NEAR * up, high - FAR * up], wide = FULL[1] - FULL[0], asked = (plus(Math.min(...at) - r0, .006) - plus(r0 - Math.max(...at), .006)) / (r0 + HEEL), full = .1 + (FULL[0] + wide * soft(FULL[0] - .3 * wide, FULL[1] + .3 * wide, asked) - .1) * soft(.3, .8, side);
  const level = soft(.6, 1, c), meet = FAR * level + (1 - level) * Math.min(FAR, Math.max(-.03, (high - r0 - full * (r0 + HEEL)) / Math.max(up, .3))), k = g * full, B = b["ball" + s].matrix.elements;
  e1.multiplyScalar(k).addScaledVector(a1, g * plus(w.dot(dir) + meet * c + PAST - p.dot(u), .01) / (r0 + HEEL));
  for (let i = 0; i < 3; i++) { const f = e.getComponent(i); B[i * 4] += f * e1.x; B[i * 4 + 1] += f * e1.y; B[i * 4 + 2] += f * e1.z; } B[12] += HEEL * e1.x; B[13] += HEEL * e1.y; B[14] += HEEL * e1.z;
  end.copy(p).applyQuaternion(swing).addScaledVector(e1, r0 + HEEL).applyQuaternion(S.quaternion).add(j1);
  /* the line: from the edge the way the shoulder goes, to the ball the way the arm goes, and it turns where the two meet */
  edge.addScaledVector(t0, -plus(LEAD - meet, .004)); w.copy(end).sub(edge); const D = w.length(), x = w.dot(t0) + (MU - 1) * D / 2, y = w.dot(dir) + (MU - 1) * D / 2, det = MU * MU - c * c, hold = (z: number) => Math.min(1.2 * D, Math.max(.1 * D, z)) * 2 / 3;
  c1.copy(edge).addScaledVector(t0, hold((MU * x - c * y) / det)); c2.copy(end).addScaledVector(dir, -hold((MU * y - c * x) / det));
  for (let i = 0; i <= M; i++) { const t = i / M, o = 1 - t; way[i].copy(edge).multiplyScalar(o * o * o).addScaledVector(c1, 3 * t * o * o).addScaledVector(c2, 3 * t * t * o).addScaledVector(end, t * t * t); len[i] = i ? len[i - 1] + way[i].distanceTo(way[i - 1]) : 0; }
  for (let i = 0, at = 1; i < N; i++) {
    const part = (i + 1) / (N + 1), to = part * len[M], h = b["cap" + (i + 1) + s], P = over(i + 2), all = part + (1 - part) * kept(i + 2); while (at < M && len[at] < to) at++;
    /* where the outline is to go here, less what of it stays with the body, and from there how far the cap is moved: whole at the outline, none at HEEL on the other side */
    p.copy(way[at - 1]).lerp(way[at], (to - len[at - 1]) / Math.max(1e-9, len[at] - len[at - 1])).addScaledVector(P, all - 1).divideScalar(all).sub(j1).applyQuaternion(back);
    n.copy(P).sub(J); const l = n.length(); p.sub(w.copy(n).applyQuaternion(h.quaternion)).multiplyScalar(g / (l + HEEL)); n.divideScalar(l); const m = h.matrix.elements;
    for (let z = 0; z < 3; z++) { const f = n.getComponent(z); m[z * 4] += f * p.x; m[z * 4 + 1] += f * p.y; m[z * 4 + 2] += f * p.z; } m[12] += HEEL * p.x; m[13] += HEEL * p.y; m[14] += HEEL * p.z;
  }
}
