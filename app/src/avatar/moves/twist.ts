/* An arm turns round its own length all the way down, not in one place. When the palm turns to the front, the forearm turns with it a little at a time from the elbow to the wrist, and
   when the elbow swings out the upper arm does the same from the shoulder. With only one joint at each end the whole turn lands in the wrist, and the hand looks as if it were put on
   (David 2026-12-23: "the hand feels like a piece of its own, not joined to the body"). So two more joints lie along each arm: `turn` in the upper arm and `roll` in the forearm. They are not in the
   files: `along` hands them a part of the weights when a mesh is unpacked, and `twist` spreads the turn over them after every move */
import {BufferAttribute, Quaternion, Vector3, type BufferGeometry, type Vector4} from "three";
import {soft, type Rig, type Side} from "./rig";
import {calm, finer} from "./sleeve";
import {cover, LIES, yoke} from "./yoke";

/* the new joint, the one it sits on, the one that bone leads to, where along the bone it takes over (0 = its upper end, 1 = the next joint), and from which joint. `turn` has half of the upper arm's turn and `low` the whole */
export const MORE: [string, string, string, number, number, string][] = ["L", "R"].flatMap((s): [string, string, string, number, number, string][] => [["turn" + s, "arm" + s, "fore" + s, .08, .55, "arm" + s], ["low" + s, "arm" + s, "fore" + s, .50, .92, "turn" + s], ["roll" + s, "fore" + s, "hand" + s, .10, .80, "fore" + s]]);

/* And the elbow. In the files the upper arm goes over into the forearm a little at a time over 18 cm, so a bent arm was one round curve like a hose, and it shrank to a third in the middle (David 2026-12-24: the arm looks
   thin at the elbow, and then: the angle of the elbow is not right). A real arm is two straight parts that meet in a corner on the outside and press against each other in a fold on the inside. So where a point lies decides
   which part it goes with, not its weights in the file, and shade.ts (`mitre`) fits the two together. A sleeve that ends at the elbow (SHORT, metres past it) stays with the upper arm. One that ends just below it (LONG) goes
   round the elbow, but shows the bare arm in its opening, so it keeps its own width */
const SHORT = .03, LONG = .07, NEAR = .095, LAID = .25, ALOFT = .6;

export function along(bones: [string, string | null, number[]][], g: BufferGeometry, worn = false, cloth = false, parts?: [string, number, number][]) {
  const at = Object.fromEntries(bones.map(([n, , p], i) => [n, {i, p}])), read = () => [g.getAttribute("skinIndex").array, g.getAttribute("skinWeight").array, g.getAttribute("rest").array] as [Uint8Array, Uint8Array, Float32Array]; let [ix, wt, p] = read();
  const arms = ["L", "R"].map(q => {
    const u = at["arm" + q].i, l = at["fore" + q].i, e0 = at["fore" + q].p, way = (a: number[], b: number[]) => { const d = b.map((x, i) => x - a[i]), n = Math.hypot(...d); return d.map(x => x / n); };
    const d1 = way(at["arm" + q].p, e0), d2 = way(e0, at["hand" + q].p), d = way([0, 0, 0], d1.map((x, i) => x + d2[i]));
    /* how far beyond the elbow a point lies along the arm, in metres, and how much of it is arm */
    const past = (v: number) => (p[v * 3] - e0[0]) * d[0] + (p[v * 3 + 1] - e0[1]) * d[1] + (p[v * 3 + 2] - e0[2]) * d[2], share = (v: number) => { let s = 0; for (let k = v * 4; k < v * 4 + 4; k++) if (ix[k] === u || ix[k] === l) s += wt[k]; return s; };
    let end = -1; for (let v = 0; v < ix.length / 4; v++) if (share(v) > 100) end = Math.max(end, past(v));
    return {q, u, l, e0, d, past, share, end};
  });
  /* a sleeve that goes on past the elbow is bent with the arm (sleeve.ts) */
  const long = cloth ? arms.filter(a => a.end >= SHORT) : []; if (long.length) { finer(g, parts, v => long.some(a => Math.abs(a.past(v)) < NEAR && a.share(v) > 128)); [ix, wt, p] = read(); }
  const n = ix.length / 4 * 3, loose = cloth ? new Float32Array(n) : null, even = cloth ? new Int8Array(n) : null, a = new Float32Array(n / 3); if (loose && even) { { const q = g.getAttribute("normal"), k = q.array instanceof Float32Array ? 127 : 1; for (let i = 0; i < n; i++) even[i] = Math.round(q.array[i] * k); } g.setAttribute("loose", new BufferAttribute(loose, 3)); g.setAttribute("even", new BufferAttribute(even, 3, true)); }
  /* where the cloth lay before it fell. The body of a dress says that it lay ALOFT metres higher (dresses.py): here it is back beside its sleeves, or they would part from it when they are laid smooth */
  const laid = loose && Float32Array.from(g.getAttribute("cut").array); if (laid) for (let i = 1; i < n; i += 3) if (laid[i] - p[i] > ALOFT / 2) laid[i] -= ALOFT;
  /* a hood and a vest lie on the shoulder and are no part of the sleeve beside them */
  const lying = (parts || []).filter(q => LIES[q[0]]), lies = lying.length ? new Uint8Array(ix.length / 4) : null; if (lies) for (const [name, from, m] of lying) for (let i = from; i < from + m; i++) lies[g.index!.array[i]] = LIES[name];
  for (const {q, u, l, e0, d, past, share, end} of arms) {
    for (let v = 0; v < a.length; v++) a[v] = past(v); if (loose && even && end >= LONG) g.userData.wide = calm(p, laid!, v => lies?.[v] ? 0 : share(v), loose, even, a, q === "L" ? 1 : -1, e0, d);
    for (let v = 0; v < ix.length; v += 4) {
      let sum = 0, one = -1; for (let k = v; k < v + 4; k++) if (wt[k] && (ix[k] === u || ix[k] === l)) { if (one < 0) one = k; else { wt[one] += wt[k]; wt[k] = 0; ix[k] = 0; } sum = wt[one]; }
      if (sum) ix[one] = end < SHORT || a[v / 4] < 0 ? u : l;
    }
    if (end < SHORT) g.userData.past = 0; else if (end < LONG && cloth) g.userData.past = 2;
  }
  cover(bones, p, ix, wt, bones.length + MORE.length, worn, lies);
  /* a short sleeve hangs from the shoulder: it follows only a little of the arm's turn, or its hem is wrung */
  const part = g.userData.past === 0 ? .5 : 1;
  MORE.forEach(([n, on, next, from, to, off], m) => {
    if (part < 1 && n.startsWith("low")) return;
    const a = at[on].p, d = at[next].p.map((v, i) => v - a[i]), dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], me = at[off]?.i ?? bones.length + MORE.findIndex(q => q[0] === off), id = bones.length + m;
    for (let v = 0; v < ix.length; v += 4) for (let k = 0; k < 4; k++) if (ix[v + k] === me && wt[v + k]) {
      const j = v / 4 * 3, w = Math.round(wt[v + k] * (n.startsWith("turn") ? part : 1) * soft(from, part < 1 ? .85 : to, ((p[j] - a[0]) * d[0] + (p[j + 1] - a[1]) * d[1] + (p[j + 2] - a[2]) * d[2]) / dd)); if (!w) break;
      if (w >= wt[v + k]) { ix[v + k] = id; break; }
      /* four joints at most move a point: without a free place the weakest other one gives way */
      let f = -1; for (let e = 0; e < 4; e++) if (e !== k && (f < 0 || wt[v + e] < wt[v + f])) f = e;
      wt[v + k] += wt[v + f] - w; ix[v + f] = id; wt[v + f] = w; break;
    }
  });
}
const swing = new Quaternion(), spin = new Quaternion(), hinge = new Quaternion(), q = new Quaternion(), axis = new Vector3(), way = new Vector3(), front = new Vector3(), out = new Vector3(), one = new Quaternion();
/* the part of a turn that goes round `axis` */
function round(q: Quaternion, out: Quaternion) { const d = q.x * axis.x + q.y * axis.y + q.z * axis.z; out.set(axis.x * d, axis.y * d, axis.z * d, q.w); return out.lengthSq() < 1e-9 ? out.identity() : out.normalize(); }
export function twist(r: Rig) {
  const {b, rest} = r;
  for (const s of ["L", "R"]) {
    const arm = b["arm" + s].quaternion, fore = b["fore" + s].quaternion, hand = b["hand" + s].quaternion;
    /* the shoulder: the arm's joint goes where it went, but what lies on the shoulder is lifted with it instead of being tipped into the neck: LAID = how much of its turn is left */
    { const S = b["shoulder" + s], c = way.copy(rest["arm" + s]).sub(rest["shoulder" + s]); S.position.copy(rest["shoulder" + s]).sub(rest.chest).add(out.copy(c).applyQuaternion(S.quaternion)); q.copy(one).slerp(S.quaternion, LAID); S.position.sub(c.applyQuaternion(q)); arm.premultiply(S.quaternion).premultiply(hinge.copy(q).invert()); S.quaternion.copy(q); }
    /* the upper arm: the shoulder end only swings; the turn grows along it and is whole at the elbow */
    axis.copy(rest["fore" + s]).sub(rest["arm" + s]).normalize(); round(arm, spin); swing.copy(spin).invert().premultiply(arm); arm.copy(swing);
    yoke(r, s as Side, swing, axis);
    /* The elbow is a hinge: it only bends to the front of the arm, where it is bent a little at rest already. A hand that is held at a place (selfie.ts) or a recording can bend it to another side, and then the fold lay across
       the arm and the point of the elbow beside the corner. So the upper arm is turned round its own length until its front faces the way it bends, the forearm turns back as much, and what this leaves of a turn round the
       forearm goes on to the hand. No joint moves by this */
    way.copy(rest["hand" + s]).sub(rest["fore" + s]).normalize(); front.copy(way).addScaledVector(axis, -way.dot(axis)).normalize(); out.copy(way).applyQuaternion(fore); const far = soft(.35, .95, axis.angleTo(out));
    hinge.setFromAxisAngle(axis, Math.atan2(out.dot(way.crossVectors(axis, front)), out.dot(front)) * far); spin.multiply(hinge); fore.premultiply(hinge.invert());
    way.copy(rest["hand" + s]).sub(rest["fore" + s]).normalize(); hinge.setFromUnitVectors(way, out.copy(way).applyQuaternion(fore)); hand.premultiply(fore.premultiply(q.copy(hinge).invert())); fore.copy(hinge);
    fore.premultiply(spin); b["turn" + s].quaternion.copy(one).slerp(spin, .5); b["low" + s].quaternion.copy(spin);
    /* the forearm: how much the hand is turned round it */
    axis.copy(rest["hand" + s]).sub(rest["fore" + s]).normalize(); round(hand, spin); b["roll" + s].quaternion.copy(one).slerp(spin, .60);
  }
}
/* The shoulder lifts with the arm. In the recordings it does (6 cm when the arm is level or higher, measured over all of them); an arm that is reached to a place needs it said, or it comes out of the side of the chest with a notch beside
   the neck. `y` = how far up the arm points in the directions of the chest, -1 down to 1 up */
/* how far the shoulder is lifted (radians) when the upper arm points `y` up: -1 = it hangs, 0 = level */
export const rise = (y: number) => .47 * soft(-.85, .05, y);
export function shrug(r: Rig, s: Side, y: number) { r.b["shoulder" + s].quaternion.setFromAxisAngle(out.set(0, 0, s === "L" ? 1 : -1), rise(y)); }
/* how far an arm is lifted away from the body: 0 = it hangs, or is held out a little, 1 = straight out or higher (then the shade under it goes away, shade.ts) */
export const lifted = (r: Rig, s: Side) => soft(.12, .62, 1 + axis.copy(r.rest["fore" + s]).sub(r.rest["arm" + s]).normalize().applyQuaternion(r.b["arm" + s].quaternion).y);
/* how far the left and the right elbow are bent, radians, for the fold in shade.ts (0 = straight) */
export function folded(r: Rig, v: Vector4) {
  const [a, b] = (["L", "R"] as const).map(s => { out.copy(r.rest["hand" + s]).sub(r.rest["fore" + s]).normalize().applyQuaternion(r.b["fore" + s].quaternion); return axis.copy(r.rest["fore" + s]).sub(r.rest["arm" + s]).normalize().angleTo(out); });
  v.x = a; v.y = b;
}
