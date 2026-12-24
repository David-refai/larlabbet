/* A walk or a run on a road (journey.ts): the steps are made as long as the road needs, each foot comes down as high as the ground lies there, and the head turns to where the figure looks */
import {Quaternion, Vector3} from "three";
import type {Rig, Side} from "./rig";
import {reach, stands, type Stance} from "./legs";

/* how a foot goes on a road (footing.ts): x, z = how far it is moved (m, to the figure's left and ahead), so that it stays where it stands; ground = how high the ground is that it stands on or goes over, seen from the middle of the figure (m);
   less = how much of its recorded lift is left (0 .. 1); free = 1 while it is in the air: there it doesn't pull the hips after it, but stretches as far as the leg goes */
export type Foot = {x: number; z: number; ground: number; less: number; free: number};
/* k = how much longer the steps are than recorded, high = how high the feet are lifted (1 = as recorded; less in a skirt); head = to the figure's left, nod = down (radians); lift = how much higher the hips are carried in short steps, or lower in long ones (m) */
export type Under = {k: number; high: number; head: number; nod: number; feet?: Record<Side, Foot>; lift?: number};
/* what the feet ask of the hips: up = so much higher they would be carried with these steps, down = so far they have to come down for the feet to reach the ground (< 0: so much room there is) */
export type Asks = {up: number; down: number};
const UP = new Vector3(0, 1, 0), SIDE = new Vector3(1, 0, 0), q = new Quaternion(), H = new Vector3(), V = new Vector3(), PART = {neck: .4, head: .6}, LEGS = ["L", "R"] as const, FLAT: Foot = {x: 0, z: 0, ground: 0, less: 1, free: 0};
/* a leg in the air is never quite straight */
const LONG = .985;
export function onRoad(r: Rig, s: Stance, {k, high, head, nod, feet, lift = 0}: Under): Asks {
  const {hips} = r.b, hip = (f: Side) => H.copy(r.rest["leg" + f]).sub(r.rest.hips).applyQuaternion(hips.quaternion).add(hips.position); stands(r, s); let up = 0, sum = 0;
  for (const f of LEGS) {
    const {at} = s[f], {way, turn} = r.foot[f], g = feet?.[f] || FLAT, stood = r.rest["foot" + f], z = at.z - stood.z, off = at.y - stood.y;
    /* halfway between standing and a crouch both feet would be under the ground: they stay on it */
    way.set(g.x, g.ground + (off > 0 ? off * (high * g.less - 1) : -off), z * (k - 1) + g.z); turn.identity();
    /* with shorter steps the feet are more under the body, so it is carried higher: the leg that is most stretched stays as long as it was. Otherwise it would walk with bent knees */
    const long = hip(f).distanceToSquared(at), w = Math.exp(Math.sqrt(long) / .02), out = (H.x - at.x - way.x) ** 2 + (H.z - at.z - way.z) ** 2; up += w * (at.y + way.y + Math.sqrt(Math.max(0, long - out)) - H.y); sum += w;
  }
  hips.position.y += lift;
  for (const f of LEGS) if (feet?.[f].free) {
    const {way} = r.foot[f], most = LONG * (r.rest["leg" + f].distanceTo(r.rest["shin" + f]) + r.rest["shin" + f].distanceTo(r.rest["foot" + f])), far = V.copy(s[f].at).add(way).sub(hip(f)).length(); if (far > most) way.addScaledVector(V, (most / far - 1) * feet[f].free);
  }
  const down = reach(r, s, 3);
  for (const [n, part] of Object.entries(PART)) r.b[n].quaternion.premultiply(q.setFromAxisAngle(UP, head * part)).multiply(q.setFromAxisAngle(SIDE, nod * part));
  return {up: up / sum, down};
}
