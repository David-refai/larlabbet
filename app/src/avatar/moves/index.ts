/* Every movement of the figure has a file of its own here. A base move sets the whole body (idle, walk); a gesture is laid over it
   with a weight from 0 to 1, so it can come and go softly and two can be mixed (point + glance). Laughing, being sad, running and jumping
   come later as new files in this list; nothing else has to change, because clothes, hair and everything worn follow the joints. */
import type {Move} from "./rig";
import {idle} from "./idle";
import {walk} from "./walk";
import {wave} from "./wave";
import {cheer} from "./cheer";
import {glance, ponder} from "./glance";
import {nod} from "./nod";
import {point} from "./point";
import {offer} from "./offer";
import {thumb} from "./thumb";
import {jump} from "./jump";

export const BASES = {idle, walk, jump} satisfies Record<string, Move>;
export const GESTURES = {wave, cheer, glance, ponder, nod, point, offer, thumb} satisfies Record<string, Move>;
export type Base = keyof typeof BASES;
export type Gesture = keyof typeof GESTURES;
/* a gesture laid over the base move: t seconds since it began, w = how much of it is on */
export type Layer = {mv: Gesture; t: number; w: number};
export type {Rig, Move} from "./rig";
export {Life} from "./life";
