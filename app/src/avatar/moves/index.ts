/* Every movement of the figure is a piece of its own here. A base move sets the whole body (idle, walk, run); a gesture is laid over standing
   with a weight from 0 to 1, so it can come and go softly and one can go over into the next. A new one is a new clip in motion.py
   and a line in gestures.ts; nothing else has to change, because clothes, hair and everything worn follow the joints, and a beard or a head cloth the face (mimic.ts). */
import type {Move} from "./rig";
import {idle} from "./idle";
import {arrive, arriveTwin, run, start, startTwin, stop, stroll, strollTwin, walk} from "./gait";
import {glance} from "./glance";
import {RECORDED} from "./gestures";
import {SELFIE} from "./selfie";

export const BASES = {idle, walk, run} satisfies Record<string, Move>;
export const GESTURES = {...RECORDED, glance, start, stop, startTwin, stroll, strollTwin, arrive, arriveTwin,
  ...SELFIE,
} satisfies Record<string, Move>;
export type Base = keyof typeof BASES;
export type Gesture = keyof typeof GESTURES;
/* a gesture laid over the base move: t seconds since it began, w = how much of it is on */
export type Layer = {mv: Gesture; t: number; w: number};
export type {Rig, Move} from "./rig";
export {FACE, MUSCLES, PART, mood, type Mood, type Part} from "./face";
export {breathe} from "./idle";
export {ROUND, joined} from "./gait";
export {AWAY, PLAIN, LAST, feeling, winks} from "./gestures";
export {swell} from "./rig";
export {reach, stance, stands} from "./legs";
export {onRoad, type Asks, type Foot, type Under} from "./road";
export {Skirt} from "./skirt";
export {MORE, along, folded, lifted, shrug, twist} from "./twist";
export {CAPS, LINE, armOf} from "./yoke";
export {onShoulders} from "./shoulders";
export {Around} from "./clear";
export {carry, gripAt, hangFrom, stanceOf, type Hold} from "./carry";
export {cupped, upright} from "./hands";
export {Life} from "./life";
/* posing by hand, for stills: every part of the arm and the hand by its number, or a hand brought to a place by name ("Arms and hands by hand" in docs/avatar.md) */
export {FINGER_LIMITS, HANDS, LIMITS, POSES, THUMB_LIMITS, grip, readArm, setArm, setHand, type ArmPose, type HandShape, type Shape} from "./arm";
export {PLACES, checkHands, reach as touch, type Part as HandPart, type Place, type Reached, type Touch} from "./touch";
