/* The selfies the pupil can pick from (David 2026-12-24, after Snapchat's "Välj en selfie"): the ones that differ the most and are used the most.
   Left out on purpose: the rainbow mouth, masks with marks or slogans, and money eyes (a school app for ages 8 to 15).
   Saved by id, so an id keeps its meaning; new ones go last. Hands: `at` = the wrist from the head's joint, which sits where the neck meets the head
   (metres, x = the figure's left, y up, z to the front; the chin is about y .04 z .12, the cheeks y .11 z .11, the eyes y .18). Faces: the muscles hold up to about 1.6 */
import type {Hand, Selfie} from "./selfie";
import {grip} from "./moves/arm";

const grin = {upL: 1.3, upR: 1.3, jaw: .55, upper: .5, cheekL: 1.1, cheekR: 1.1}, smile = {upL: .9, upR: .9, cheekL: .6, cheekR: .6, jaw: .12};
const both = (h: Hand) => ({L: h, R: h});

export const SELFIES: Selfie[] = [
  {id: "calm", name: "Lugn", head: [0, .12, .06], yaw: -8, face: {upL: .6, upR: .5, cheekL: .4, cheekR: .3}},
  {id: "smile", name: "Stort leende", head: [-.04, -.1, -.08], face: grin, plain: 1},
  {id: "wave", name: "Hej!", head: [0, 0, -.08], see: .8, face: {...grin, jaw: .7}, plain: 1, R: {at: "besideHead", hand: "spread", gap: .11, off: [.02, .06, .02], palm: [-.2, 0, 1], point: [.25, 1, 0]}},
  /* a wink: the brow comes down over the shut eye and the cheek up under it (David 2026-12-24) */
  {id: "wink", name: "Blinkar", head: [0, .1, .14], face: {upL: .5, upR: 1.6, outR: .7, cheekR: 1, lidR: 1.14, inR: -.5, tailR: -.5, inL: .5, tailL: .5}, press: [0, 1], plain: 1},
  {id: "thumbs", name: "Tummar upp", face: {...grin, jaw: .8}, plain: 1, ...both({at: [.14, -.1, .27], hand: "thumb", point: [-.1, .6, .8], palm: [-1, 0, 0]})},
  {id: "think", name: "Tänker", head: [-.04, .16, .1], face: {upR: .3, upL: -.2, lower: .5, rise: .24, side: .3, inL: .7, tailR: .6}, away: true, R: {at: "chin", by: "index", hand: "point", point: [-.25, 1, .1], palm: [-1, 0, .25]}},
  {id: "doubt", name: "Skeptisk", head: [-.04, -.2, -.08], yaw: 12, face: {lower: 1, upper: .3, upL: -.6, outR: .8, upR: .3, side: -.38, tailL: 1.5, inL: .6, inR: -.6, lidR: .45, lidL: -.1}, away: true},
  {id: "chin", name: "Händer under kinderna", head: [-.03, 0, .1], see: .7, face: {upL: 1.2, upR: 1.2, cheekL: 1.6, cheekR: 1.6, jaw: .2, lidL: .35, lidR: .35, underL: .6, underR: .6}, plain: 1, ...both({at: "underJaw", hand: "cup"})},
  {id: "cheeks", name: "Wow!", face: {jaw: 1.6, upper: .6, upL: .3, upR: .3, inL: 1.5, inR: 1.5, mid: 1.5, lidL: -1, lidR: -1}, plain: 1, ...both({at: "cheek", hand: "open"})},
  {id: "giggle", name: "Fnissar", head: [.06, 0, .1], face: {lidL: .75, lidR: .75, underL: .6, underR: .6, cheekL: 1.4, cheekR: 1.4, inL: .8, inR: .8}, plain: 1, R: {at: "mouth", hand: "cup", point: [-.8, .55, -.1], off: [0, -.02, 0]}},
  {id: "shh", name: "Hyssj", head: [.04, .08, 0], face: {lower: 1, upper: .3, outL: -.3, outR: -.3, lidL: .2, lidR: .2, inL: .6, inR: .6, mid: .4}, plain: 1, R: {at: "chin", by: "index", hand: "point", point: [-.1, 1, .1], palm: [-1, 0, .25], off: [0, .034, .012]}},
  {id: "cheer", name: "Jublar", clip: ["cheer", 1.8], hands: "fist", see: .95, face: {...grin, jaw: 1.4, lidL: .4, lidR: .4}, plain: 1},
  {id: "fist", name: "Kämpar", see: .78, cx: -.05, face: {upL: .8, upR: .8, jaw: .25, upper: .4, inL: -1.2, inR: -1.2, mid: -.6, lidL: .25, lidR: .25}, plain: 1, R: {at: "besideHead", hand: "fist", gap: .1, off: [0, -.05, .06], palm: [-.2, 0, 1], point: [0, 1, 0]}},
  {id: "chill", name: "Avslappnad", head: [-.08, 0, 0], see: .92, face: {...smile, upL: 1.1, lidL: .45, lidR: .45}, plain: 1, ...both({at: "behindHead", hand: "cup", elbow: .62})},
  {id: "heart", name: "Ett hjärta till dig", head: [0, 0, .12], see: .8, face: {...smile, upL: 1.1, upR: 1.1}, plain: 1, props: ["heldHeart"], ...both({at: [.075, -.10, .20], by: "palm", palm: [-1, 0, .15], point: [0, .75, .65], hand: grip(.05)})},
  {id: "tongue", name: "Busar med tungan", head: [0, -.08, -.16], face: {jaw: .55, upL: 1.2, upR: .6, lidL: 1.14, cheekL: 1, inL: -.4, tailL: -.4, inR: .4}, press: [1, 0], plain: 1, props: ["tongue"]},
  {id: "laugh", name: "Skrattar så det rinner", head: [-.16, 0, .08], face: {jaw: 1.8, upper: .8, upL: 1.6, upR: 1.6, cheekL: 1.6, cheekR: 1.6, lidL: 1.1, lidR: 1.1, underL: .6, underR: .6, inL: .8, inR: .8}, plain: 1, props: ["tears"]},
  {id: "sleep", name: "Sover", head: [.12, 0, .26], room: .07, face: {lidL: 1.1, lidR: 1.1, jaw: 1.1, upL: -1.2, upR: -1.2, outL: -.5, outR: -.5, lower: -.3, inL: .3, inR: .3}, plain: 1, props: ["zzz"]},
  {id: "angel", name: "Ängel", head: [-.05, 0, .1], room: .08, face: {lidL: 1.1, lidR: 1.1, upL: 1, upR: 1, cheekL: .7, cheekR: .7, inL: .6, inR: .6}, plain: 1, props: ["halo"]},
  {id: "imp", name: "Busig", head: [.08, .12, -.04], face: {upL: 1.5, upR: .6, cheekL: 1.2, jaw: .2, inL: -1.4, inR: -1.4, tailL: .9, tailR: .9, lidL: .35, lidR: .35, side: -.25}, plain: 1, away: true, props: ["horns"]},
  {id: "love", name: "Kär", head: [-.04, 0, .14], room: .07, face: {upL: .9, upR: .9, cheekL: .6, cheekR: .6, rise: .26, inL: 1.2, inR: 1.2, mid: .6}, plain: 1, away: true, props: ["hearts"], add: ["blush"]},
  {id: "hearteyes", name: "Hjärtögon", head: [-.04, .08, -.06], face: {...grin, jaw: 1.2}, plain: 1, props: ["heartEyes"]},
  {id: "stareyes", name: "Stjärnögon", head: [-.06, -.06, .06], face: {jaw: 1.6, upper: .5, upL: 1, upR: 1, mid: 1, inL: 1, inR: 1}, plain: 1, props: ["starEyes"], add: ["sparkle"]},
  {id: "dizzy", name: "Snurrig", head: [0, .06, .22], room: .11, face: {upL: .6, upR: -.6, outL: .6, jaw: .3, lidL: .5, lidR: .2, inL: 1.2, inR: 1.2, rise: .22, side: .3}, plain: 1, away: true, props: ["stars"]},
  {id: "cold", name: "Fryser", head: [.08, 0, .06], face: {upper: 1.1, jaw: .05, outL: .8, outR: .8, lidL: .9, lidR: .9, underL: .4, underR: .4, inL: 1.5, inR: 1.5, mid: 1}, plain: 1, tint: ["#7fb0ff", .6], props: ["snow"]},
  {id: "angry", name: "Arg", head: [.1, 0, 0], face: {lower: 1.4, upper: .6, upL: -1.4, upR: -1.4, outL: .3, outR: .3, inL: -1.6, inR: -1.6, mid: -1.6, lidL: .3, lidR: .3}, plain: 1, tint: ["#ff2f22", .6], props: ["steam"]},
  {id: "hungry", name: "Hungrig", see: .78, face: {jaw: .5, upL: 1, upR: .7, cheekL: .6, rise: .2, side: .3, inL: .6, inR: .6}, plain: 1, props: ["tongue", "cutlery"], ...both({at: [.15, -.11, .27], hand: "fist", point: [-.1, .6, .8], palm: [-1, 0, 0]})},
  {id: "spa", name: "Spadag", head: [-.12, 0, 0], face: {upL: .7, upR: .7, cheekL: .4, cheekR: .4, lidL: 1.1, lidR: 1.1}, plain: 1, props: ["cucumber"]},
  {id: "puppy", name: "Valp", head: [0, 0, .12], face: {jaw: .7, upL: 1.2, upR: 1.2, cheekL: .8, cheekR: .8, inL: .6, inR: .6}, plain: 1, props: ["puppy", "tongue"]},
  {id: "idea", name: "Jag har en idé!", head: [-.06, .06, .06], room: .06, face: {upL: 1.1, upR: 1.1, jaw: .6, upper: .3, mid: 1.2, inL: 1, inR: 1, lidL: -.6, lidR: -.6}, plain: 1, props: ["bulb"], R: {at: "besideHead", hand: "point", gap: .1, off: [0, -.05, .06], palm: [-.2, 0, 1], point: [0, 1, 0]}},
];
export const SELFIE = Object.fromEntries(SELFIES.map(s => [s.id, s]));
