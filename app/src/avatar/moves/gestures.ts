/* The gestures: people who were recorded while they waved, pointed, thought (clips/, one file each, made by tools/avatar/motion.py).
   They stand facing the front; the figure can be turned, so a gesture that is meant for somebody turns to the one who looks at it (`to`), and a pointing arm all the way (`arm`) */
import {Quaternion, Vector3} from "three";
import type {Move, Rig} from "./rig";
import {feel, lasts, play, type Clip} from "./clip";
import type {Mood} from "./face";
import {arrive} from "./clips/arrive";
import {cheer} from "./clips/cheer";
import {giggle} from "./clips/giggle";
import {hop} from "./clips/hop";
import {idea} from "./clips/idea";
import {laugh} from "./clips/laugh";
import {look} from "./clips/look";
import {look2} from "./clips/look2";
import {nod} from "./clips/nod";
import {offer} from "./clips/offer";
import {point} from "./clips/point";
import {ponder} from "./clips/ponder";
import {sad} from "./clips/sad";
import {start} from "./clips/start";
import {stop} from "./clips/stop";
import {stroll} from "./clips/stroll";
import {thumb} from "./clips/thumb";
import {wave} from "./clips/wave";
import {wave2} from "./clips/wave2";
import {wow} from "./clips/wow";

const UP = new Vector3(0, 1, 0), q = new Quaternion(), MOST = .7;
/* the turn is shared out from the back to the head, as when a person turns to somebody */
const SHARE = {spine: .10, chest: .18, neck: .26, head: .36};
function toward(r: Rig, to: number, arm: number) {
  const y = Math.max(-MOST, Math.min(MOST, r.you)) * to; if (!y) return;
  for (const n in SHARE) r.b[n].quaternion.premultiply(q.setFromAxisAngle(UP, y * SHARE[n as keyof typeof SHARE]));
  if (arm) r.b.armR.quaternion.premultiply(q.setFromAxisAngle(UP, y * arm));
}
const made = (c: Clip, to = 0, arm = 0): Move => (r, t) => { play(r, c, t); toward(r, to, arm); };
export const RECORDED = {
  wave: made(wave, 1), wave2: made(wave2, 1), cheer: made(cheer, .8), ponder: made(ponder, .4), idea: made(idea, .5), look: made(look), look2: made(look2),
  nod: made(nod, 1), point: made(point, 1, .6), offer: made(offer), thumb: made(thumb, 1, .3), hop: made(hop),
  laugh: made(laugh, .7), giggle: made(giggle, .7), sad: made(sad, .6), wow: made(wow, 1),
};
export const CLIPS = {wave, wave2, cheer, ponder, idea, look, look2, nod, point, offer, thumb, laugh, giggle, sad, wow, hop, start, stop, stroll, arrive, startTwin: start, strollTwin: stroll, arriveTwin: arrive};
/* how long each of them lasts (s) */
export const LAST = Object.fromEntries(Object.entries(CLIPS).map(([n, c]) => [n, lasts(c)])) as Record<keyof typeof CLIPS, number>;
const clip = (mv: string): Clip | undefined => CLIPS[mv as keyof typeof CLIPS];
/* the face of the person who was recorded, if there is one, and when that person blinked */
export const feeling = (mv: string, t: number): Mood | null => { const c = clip(mv); return c ? feel(c, t) : null; };
export const winks = (mv: string) => clip(mv)?.b || [];
/* in these the eyes look where that person looked (away, or at what is shown); in all others they look at the pupil */
export const PLAIN = new Set<string>(["laugh", "giggle", "sad", "wow"]); // a feeling takes the whole face: the look's own expression gives way
export const AWAY = new Set<string>(["look", "look2", "ponder", "idea", "offer", "sad"]);
