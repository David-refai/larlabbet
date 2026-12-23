/* a real jump, one hop per second (David 2026-12-23: "not like a block that is moved up"): the knees bend and the arms swing back,
   the legs push off as the arms swing up, the body stretches in the air, and it lands softly on bent knees before it stands again.
   The feet stay on the ground while the knees bend: the hips go down by as much as the bent legs are shorter. */
import type {Rig} from "./rig";

/* time in the hop (0..1) -> [thigh forward, knee bend, height in the air (m), lean forward, arms forward (- = back), arms out, elbows, toes down] */
type Key = [number, number, number, number, number, number, number, number, number];
const KEYS: Key[] = [
  [0, .05, .10, 0, .02, 0, -.34, .12, 0],
  [.24, .62, 1.20, 0, .26, .55, -.30, .30, 0],      // crouch, arms back
  [.34, .10, .15, .03, .06, -.80, -.20, .30, .55],  // push off, arms forward and up, on the toes
  [.50, .25, .35, .17, -.02, -1.0, -.12, .45, .35], // top of the hop, a little tucked
  [.66, .10, .15, .03, .02, -.60, -.22, .30, .25],   // reaching down for the ground
  [.78, .55, 1.05, 0, .22, -.10, -.32, .35, 0],      // soft landing on bent knees
  [1, .05, .10, 0, .02, 0, -.34, .12, 0],
];
const THIGH = .315, SHIN = .33; /* lengths of the leg bones (rig.py), for how far the hips go down */
const smooth = (x: number) => x * x * (3 - 2 * x);
export function hop(p: number): Key {
  p = ((p % 1) + 1) % 1; let i = 0; while (KEYS[i + 1][0] < p) i++;
  const a = KEYS[i], b = KEYS[i + 1], k = smooth((p - a[0]) / (b[0] - a[0]));
  return a.map((v, j) => v + (b[j] - v) * k) as Key;
}
export function jump(r: Rig, t: number) {
  const {b, rx, arm, bend} = r, [, th, kn, air, lean, ax, out, el, toe] = hop(t);
  /* the shin's angle to the vertical is thigh - knee; the hips come down so the feet stay where they are */
  const drop = THIGH * (1 - Math.cos(th)) + SHIN * (1 - Math.cos(kn - th));
  b.hips.position.y += air - drop; b.hips.position.z += -.02 * kn;
  rx("hips", lean * .5); rx("spine", lean * .6); rx("chest", lean * .3); rx("neck", -lean * .5); rx("head", -lean * .4);
  for (const q of ["L", "R"] as const) {
    const s = q === "L" ? 1 : -1;
    rx("leg" + q, -th - lean * .5, 0, s * -.03); rx("shin" + q, kn); rx("foot" + q, th - kn + toe, 0, s * .03);
    arm(q, ax, out); bend(("fore" + q) as "foreL" | "foreR", el); rx("hand" + q, 0, 0, s * -.05);
  }
}
/* jumping for joy: the same jump, with both arms up in a V */
export function joy(r: Rig, t: number) {
  jump(r, t); const {rx, arm, bend} = r, [, , , air] = hop(t), up = .15 + .85 * Math.min(1, air / .08);
  for (const q of ["L", "R"] as const) { arm(q, -.25, -.30 + up * 2.55); bend(("fore" + q) as "foreL" | "foreR", .25); rx("hand" + q, 0, 0, 0); }
}
