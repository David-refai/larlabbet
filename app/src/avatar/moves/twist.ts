/* An arm turns round its own length all the way down, not in one place. When the palm turns to the front, the forearm turns with it a little at a time from the elbow to the wrist, and
   when the elbow swings out the upper arm does the same from the shoulder. With only one joint at each end the whole turn lands in the wrist, and the hand looks as if it were put on
   (David 2026-12-23: "the hand feels like a piece of its own, not joined to the body"). So two more joints lie along each arm: `turn` in the upper arm and `roll` in the forearm. They are not in the
   files: `along` hands them a part of the weights when a mesh is unpacked, and `twist` spreads the turn over them after every move */
import {Quaternion, Vector3} from "three";
import type {BufferAttribute, BufferGeometry} from "three";
import {soft, type Rig, type Side} from "./rig";

/* the new joint, the one it sits on, and where along that bone it takes over (0 = its upper end, 1 = the next joint) */
export const MORE: [string, string, string, number, number][] = [["turnL", "armL", "foreL", .12, .85], ["rollL", "foreL", "handL", .10, .80], ["turnR", "armR", "foreR", .12, .85], ["rollR", "foreR", "handR", .10, .80]];

/* And one in the elbow, `bend`, that takes half of the bend. With only the two bones a point in the middle of the elbow lies half way between two turns that are far from each other, close to the bone: in a deep
   bend (a hand at the cheek or behind the head) the arm shrank to a third there, and the sleeve lay in hard ridges. ROUND = how much of the two bones is left in the very middle, or the elbow would get a corner;
   PUSH = metres the elbow comes out in a deep bend. A small bend, as when the figure stands or walks, looks as before */
export const HALF: [string, string, string][] = [["bendL", "armL", "foreL"], ["bendR", "armR", "foreR"]];
const ROUND = .1, PUSH = .006;

export function along(bones: [string, string | null, number[]][], g: BufferGeometry) {
  const at = Object.fromEntries(bones.map(([n, , p], i) => [n, {i, p}])), ix = (g.getAttribute("skinIndex") as BufferAttribute).array, wt = (g.getAttribute("skinWeight") as BufferAttribute).array, p = g.getAttribute("rest").array;
  HALF.forEach(([, on, next], m) => {
    const u = at[on].i, l = at[next].i, id = bones.length + MORE.length + m;
    for (let v = 0; v < ix.length; v += 4) {
      let a = -1, f = -1, e = -1; for (let k = v; k < v + 4; k++) if (!wt[k]) e = k; else if (ix[k] === u) a = k; else if (ix[k] === l) f = k;
      if (a < 0 || f < 0) continue; const s = wt[a] + wt[f], q = soft(0, 1, wt[f] / s);
      if (e >= 0) { const w = Math.max(0, Math.round(s * (1 - 2 * Math.hypot(q - .5, ROUND)))); ix[e] = id; wt[e] = w; wt[f] = Math.max(0, Math.round(s * q - w / 2)); wt[a] = s - w - wt[f]; continue; }
      /* no free place for a third joint: the smaller of the two gives way */
      const w = Math.round(s * 2 * Math.min(q, 1 - q)); if (q <= .5) { wt[a] = s - w; ix[f] = id; wt[f] = w; } else { wt[f] = s - w; ix[a] = id; wt[a] = w; }
    }
  });
  MORE.forEach(([, on, next, from, to], m) => {
    const a = at[on].p, d = at[next].p.map((v, i) => v - a[i]), dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], me = at[on].i, id = bones.length + m;
    for (let v = 0; v < ix.length; v += 4) for (let k = 0; k < 4; k++) if (ix[v + k] === me && wt[v + k]) {
      const j = v / 4 * 3, w = Math.round(wt[v + k] * soft(from, to, ((p[j] - a[0]) * d[0] + (p[j + 1] - a[1]) * d[1] + (p[j + 2] - a[2]) * d[2]) / dd)); if (!w) break;
      if (w >= wt[v + k]) { ix[v + k] = id; break; }
      /* four joints at most move a point: without a free place the weakest other one gives way */
      let f = -1; for (let e = 0; e < 4; e++) if (e !== k && (f < 0 || wt[v + e] < wt[v + f])) f = e;
      wt[v + k] += wt[v + f] - w; ix[v + f] = id; wt[v + f] = w; break;
    }
  });
}
const swing = new Quaternion(), spin = new Quaternion(), axis = new Vector3(), out = new Vector3(), one = new Quaternion();
/* the part of a turn that goes round `axis` */
function round(q: Quaternion, out: Quaternion) { const d = q.x * axis.x + q.y * axis.y + q.z * axis.z; out.set(axis.x * d, axis.y * d, axis.z * d, q.w); return out.lengthSq() < 1e-9 ? out.identity() : out.normalize(); }
export function twist(r: Rig) {
  const {b, rest} = r;
  for (const s of ["L", "R"]) {
    const arm = b["arm" + s].quaternion, fore = b["fore" + s].quaternion, hand = b["hand" + s].quaternion;
    /* the upper arm: the shoulder end only swings; the turn grows along it and is whole at the elbow */
    axis.copy(rest["fore" + s]).sub(rest["arm" + s]).normalize(); round(arm, spin); swing.copy(spin).invert().premultiply(arm); arm.copy(swing); b["bend" + s].quaternion.copy(one).slerp(fore, .5).premultiply(spin); fore.premultiply(spin); b["turn" + s].quaternion.copy(one).slerp(spin, .55);
    /* the elbow comes out on the outside of the bend */
    out.copy(rest["hand" + s]).sub(rest["fore" + s]).normalize().applyQuaternion(fore); out.subVectors(axis, out).multiplyScalar(.5); b["bend" + s].position.copy(rest["fore" + s]).sub(rest["arm" + s]).addScaledVector(out, PUSH * soft(.35, .85, out.length()));
    /* the forearm: how much the hand is turned round it */
    axis.copy(rest["hand" + s]).sub(rest["fore" + s]).normalize(); round(hand, spin); b["roll" + s].quaternion.copy(one).slerp(spin, .60);
  }
}
/* how far an arm is lifted away from the body: 0 = it hangs, or is held out a little, 1 = straight out or higher (then the shade under it goes away, shade.ts) */
export const lifted = (r: Rig, s: Side) => soft(.12, .62, 1 + axis.copy(r.rest["fore" + s]).sub(r.rest["arm" + s]).normalize().applyQuaternion(r.b["arm" + s].quaternion).y);
