/* The 30 selfies the pupil can pick from (David 2026-12-24, after Snapchat's "Välj en selfie"): the ones that differ the most and are used the most.
   Left out on purpose: the rainbow mouth, masks with marks or slogans, and money eyes (a school app for ages 8 to 15).
   Saved by id, so an id keeps its meaning; new ones go last. Hands: `at` = the wrist from the head's joint (metres, x = the figure's left, y up, z to the front) */
import type {Hand, Selfie} from "./selfie";

const open = {index: 0, grip: 0, thumb: 0}, fist = {index: 1.3, grip: 1.3, thumb: 2}, thumbUp = {index: 1.3, grip: 1.3, thumb: 0};
const smile = {upL: .6, upR: .6, cheekL: .3, cheekR: .3}, grin = {upL: .85, upR: .85, jaw: .3, cheekL: .5, cheekR: .5};
const both = (h: Hand): {L: Hand; R: Hand} => ({L: h, R: {...h, at: [-h.at[0], h.at[1], h.at[2]], point: [-h.point[0], h.point[1], h.point[2]], palm: [-h.palm[0], h.palm[1], h.palm[2]], pole: h.pole && [-h.pole[0], h.pole[1], h.pole[2]]}});

export const SELFIES: Selfie[] = [
  {id: "calm", name: "Lugn", face: {upL: .3, upR: .3}},
  {id: "smile", name: "Stort leende", face: grin, plain: 1},
  {id: "wave", name: "Hej!", head: [0, 0, -.08], face: {...grin, jaw: .2}, plain: 1, R: {at: [-.2, .06, .07], point: [-.15, 1, .1], palm: [0, 0, 1], grip: open, pole: [-1, -.6, -.2]}},
  {id: "wink", name: "Blinkar", head: [0, .05, .1], face: {upL: .3, upR: .8, cheekR: .5, lidR: 1, tailR: -.2, inL: .3}, plain: 1},
  {id: "thumbs", name: "Tummar upp", face: grin, plain: 1, ...both({at: [.15, -.13, .15], point: [0, .3, 1], palm: [-1, 0, 0], grip: thumbUp})},
  {id: "think", name: "Tänker", head: [0, .1, .08], face: {upR: .3, rise: .2, side: .2, inL: .4}, R: {at: [-.03, -.03, .16], point: [.2, 1, .1], palm: [0, 0, -1], grip: {index: .2, grip: 1.1, thumb: 1}}},
  {id: "doubt", name: "Skeptisk", head: [-.03, -.12, -.06], face: {lower: .4, upL: -.1, outR: .3, side: -.25, tailL: .6, inL: .2, lidR: .25, lidL: .05}},
  {id: "chin", name: "Händer under hakan", head: [0, 0, .12], face: smile, ...both({at: [.035, -.02, .14], point: [.75, .55, .3], palm: [0, 1, .3], grip: {index: .15, grip: .15}})},
  {id: "cheeks", name: "Wow!", face: {jaw: .45, upL: .5, upR: .5, inL: .6, inR: .6, mid: .5, lidL: -.3, lidR: -.3}, plain: 1, ...both({at: [.09, 0, .07], point: [0, 1, .1], palm: [-1, 0, 0]})},
  {id: "giggle", name: "Fnissar", face: {lidL: .45, lidR: .45, cheekL: .6, cheekR: .6, inL: .4, inR: .4}, ...both({at: [.03, 0, .16], point: [-.5, .7, .3], palm: [0, 0, -1], grip: {index: .2, grip: .2}})},
  {id: "shh", name: "Hyssj", face: {lower: .4, lidL: .1, lidR: .1, inL: .2, inR: .2}, R: {at: [-.01, -.06, .15], point: [.05, 1, .2], palm: [0, 0, -1], grip: {index: 0, grip: 1.3, thumb: 2}}},
  {id: "cheer", name: "Jublar", clip: ["cheer", 1.0], face: {...grin, jaw: .4}, plain: 1},
  {id: "fist", name: "Kämpar", face: {upL: .2, upR: .2, inL: -.3, inR: -.3, lower: .2}, R: {at: [-.22, .22, 0], point: [0, 1, 0], palm: [0, 0, -1], grip: fist, pole: [-1, -.5, 0]}},
  {id: "chill", name: "Avslappnad", head: [-.05, 0, .15], face: {...smile, lidL: .2, lidR: .2}, ...both({at: [.09, .17, -.1], point: [-1, .2, 0], palm: [0, -.3, 1], pole: [1, .3, .2]})},
  {id: "heart", name: "Ett hjärta till dig", face: smile, add: ["heldHeart"], ...both({at: [.07, -.25, .2], point: [-.4, .8, .45], palm: [-.6, .3, .4], grip: {index: .3, grip: .3}})},
  {id: "tongue", name: "Busar med tungan", head: [0, -.05, -.12], face: {jaw: .25, upL: .7, upR: .5, lidL: 1, cheekL: .5}, plain: 1, add: ["tongue"]},
  {id: "laugh", name: "Skrattar så det rinner", clip: ["laugh", 1.5], face: {jaw: .6, upL: 1, upR: 1, cheekL: 1, cheekR: 1, lidL: .9, lidR: .9, inL: .3, inR: .3}, plain: 1, add: ["tears"]},
  {id: "sleep", name: "Sover", head: [.1, 0, .22], face: {lidL: 1, lidR: 1, jaw: .25}, plain: 1, add: ["zzz"]},
  {id: "angel", name: "Ängel", head: [0, 0, .06], face: {lidL: 1, lidR: 1, upL: .5, upR: .5}, plain: 1, add: ["halo"]},
  {id: "imp", name: "Busig", head: [.04, .08, 0], face: {upL: .9, upR: .6, cheekL: .5, cheekR: .3, inL: -.4, inR: -.4, tailL: .3, tailR: .3, lidL: .2, lidR: .2}, plain: 1, add: ["horns"]},
  {id: "love", name: "Kär", head: [0, 0, .1], face: {upL: .4, upR: .4, rise: .25, inL: .5, inR: .5}, add: ["hearts", "blush"]},
  {id: "hearteyes", name: "Hjärtögon", face: {...grin, jaw: .35}, plain: 1, add: ["heartEyes"]},
  {id: "stareyes", name: "Stjärnögon", face: {jaw: .45, upL: .6, upR: .6, mid: .4}, plain: 1, add: ["starEyes", "sparkle"]},
  {id: "dizzy", name: "Snurrig", head: [0, 0, .16], face: {upL: .2, upR: -.1, outL: .2, lidL: .3, lidR: .3, inL: .5, inR: .5, rise: .2, side: .2}, plain: 1, add: ["stars"]},
  {id: "cold", name: "Fryser", face: {upper: .5, lower: .2, outL: .5, outR: .5, lidL: .7, lidR: .7, inL: .7, inR: .7}, plain: 1, tint: ["#8fb8ff", .45], add: ["snow"]},
  {id: "angry", name: "Arg", face: {lower: .5, upL: -.3, upR: -.3, inL: -.7, inR: -.7, mid: -.4, lidL: .2, lidR: .2}, plain: 1, tint: ["#ff3b2e", .4], add: ["steam"]},
  {id: "hungry", name: "Hungrig", face: {jaw: .2, upL: .6, upR: .4, rise: .15, side: .2}, plain: 1, add: ["tongue", "cutlery"]},
  {id: "spa", name: "Spadag", head: [-.06, 0, 0], face: {upL: .35, upR: .35, lidL: 1, lidR: 1}, plain: 1, add: ["cucumber"]},
  {id: "puppy", name: "Valp", face: {jaw: .3, upL: .7, upR: .7}, plain: 1, add: ["puppy", "tongue"]},
  {id: "idea", name: "Jag har en idé!", clip: ["idea", 1.4], face: {upL: .7, upR: .7, jaw: .2, mid: .5}, plain: 1, add: ["bulb"]},
];
export const SELFIE = Object.fromEntries(SELFIES.map(s => [s.id, s]));
