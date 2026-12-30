/* The profile selfies (../selfie.ts) are stills: standing, perhaps a moment of a recorded clip, and the hands brought to a place on the face, round the head or in front of the chest.
   The hands are written with touch.ts: a place by its name, the hand's shape, and only what the picture needs more; it fits every face, build, hairstyle and head turn.
   Laid over standing like a gesture (`selfie` in GESTURES), and never picked by Life. `hold()` says which selfie the next pose is; `said` holds what touch() and checkHands() had to say about it */
import * as THREE from "three";
import type {Rig} from "./rig";
import {play} from "./clip";
import {CLIPS} from "./gestures";
import {setHand, type HandShape, type Shape} from "./arm";
import {checkHands, reach, type Touch} from "./touch";

type Side = "L" | "R";
/* a hand brought to a place (touch.ts): numbers with a direction count + to the arm's own side, so both hands are written alike */
export type Hand = Touch;
/* the body of a selfie: a moment of a recorded gesture under everything (`only` = just that arm of it, `hands` = the shape of the hands in it), the head (down +, turn to the figure's left +, tilt to its left shoulder +, radians), the hands */
export type Pose = {clip?: [keyof typeof CLIPS, number]; only?: Side; hands?: HandShape | Shape; head?: [number, number, number]; L?: Hand; R?: Hand};
const ARMS = ["shoulder", "arm", "fore", "hand"], FINGERS = ["index", "middle", "grip", "little", "thumb"].flatMap(f => [f, f + "Mid", f + "Tip", f + "End"]), kept = [...ARMS, ...FINGERS].map(() => new THREE.Quaternion());
const q = new THREE.Quaternion();

let now: Pose | null = null;
export const hold = (p: Pose | null) => { now = p; };
export const said: string[] = [];
/* the selfie as a move, laid over standing like any gesture, so the feet stay and the arms are spread along by twist() afterwards */
function selfieMove(r: Rig, _t: number) {
  const s = now; if (!s) return; said.length = 0;
  /* a recorded moment: the whole body of that person, or with `only` one arm of it while the other hangs as it did */
  const other = s.only === "R" ? "L" : "R", names = [...ARMS, ...FINGERS]; if (s.clip && s.only) names.forEach((n, i) => r.b[n + other] && kept[i].copy(r.b[n + other].quaternion));
  if (s.clip) play(r, CLIPS[s.clip[0]], s.clip[1]);
  if (s.clip && s.only) names.forEach((n, i) => r.b[n + other] && r.b[n + other].quaternion.copy(kept[i]));
  if (s.clip && s.hands) for (const side of ["L", "R"] as Side[]) if (side !== (s.only && other)) setHand(r, side, s.hands, said);
  if (s.head) { const [x, y, z] = s.head; for (const [j, k] of [["neck", .45], ["head", .55]] as const) r.b[j].quaternion.multiply(q.setFromEuler(new THREE.Euler(x * k, y * k, z * k))); }
  const sides = (["L", "R"] as Side[]).filter(side => s[side]);
  for (const side of sides) said.push(...reach(r, side, s[side]!).over.map(o => `${side}: ${o}`));
  if (sides.length) said.push(...checkHands(r, sides));
}
export const SELFIE = {selfie: selfieMove};
