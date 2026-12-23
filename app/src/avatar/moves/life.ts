/* What makes the figure on the design page feel alive: it blinks every few seconds (now and then twice), looks at the pupil or to the side
   for a moment, and reacts when the pupil changes something: it points at them, gives a thumb up, nods, holds out its hand or looks at them.
   It only chooses what happens and when; the moves themselves are the files beside it. */
import type {Gesture, Layer} from "./index";
import {swell} from "./rig";

type Act = {mv: Gesture; at: number; len: number; a: number; z: number};
/* a blink: shut over .08 s, closed .04 s, open again over .13 s */
const SHUT = .08, HOLD = .04, OPEN = .13, BLINK = SHUT + HOLD + OPEN;
const lidAt = (u: number) => u < 0 || u > BLINK ? 0 : u < SHUT ? u / SHUT : u < SHUT + HOLD ? 1 : 1 - (u - SHUT - HOLD) / OPEN;
const LEN: Record<string, [number, number]> = {glance: [1.6, 2.6], ponder: [1.4, 2.2], point: [1.9, 2.3], offer: [1.9, 2.3], thumb: [1.8, 2.2], nod: [1.3, 1.5]};
/* how long a gesture takes to come and to go (s): an arm that goes up needs longer than a head that turns, or it looks like a jump (David 2026-12-23) */
const FADE: Record<string, [number, number]> = {point: [.55, .75], offer: [.55, .75], thumb: [.55, .75], wave: [.5, .8], cheer: [.3, .6]};
/* gestures that take the whole body: while one is on, nothing else starts */
const BIG = new Set<Gesture>(["wave", "cheer"]);

export class Life {
  private acts: Act[] = []; private blinks: number[] = []; private nextBlink: number; private nextIdle: number; private lastReact = -99;
  constructor(t: number, private rnd: () => number = Math.random) { this.nextBlink = t + 1.5 + rnd() * 1.5; this.nextIdle = t + 5 + rnd() * 3; }
  private pick<T>(xs: [T, number][]): T { let r = this.rnd() * xs.reduce((a, x) => a + x[1], 0); for (const [x, w] of xs) if ((r -= w) <= 0) return x; return xs[0][0]; }
  /* starts a gesture now; one that is still on fades out */
  start(mv: Gesture, t: number, len?: number) {
    const [a, z] = FADE[mv] || [.4, .55];
    for (const o of this.acts) if (o.at + o.len > t + o.z) o.len = t - o.at + o.z;
    const [lo, hi] = LEN[mv] || [1.5, 2]; this.acts.push({mv, at: t, len: len ?? lo + this.rnd() * (hi - lo), a, z});
    if (this.rnd() < .5) this.blinks.push(t + .05); /* people often blink when they turn their head */
    this.nextIdle = t + 6 + this.rnd() * 5;
  }
  /* the pupil changed something on the figure */
  react(t: number) { if (t - this.lastReact >= 2.2) this.wanted = t; }
  private wanted = -1;
  /* the reaction waits until the small pictures are drawn (they hold up the page), at most 1.5 s, so that it is not played in jerks */
  private answer(t: number, you: number) {
    this.wanted = -1; this.lastReact = t;
    this.start(this.pick<Gesture>(Math.abs(you) < .7 ? [["point", 3], ["thumb", 3], ["nod", 3], ["offer", 1], ["glance", 1]] : [["glance", 5], ["nod", 3], ["thumb", 2]]), t);
  }
  /* true while something moves, so the page keeps drawing */
  busy(t: number) { return this.acts.length > 0 || this.wanted >= 0 || this.blinks.some(b => t >= b - .02); }
  /* a whole-body move (wave, cheer) for `len` seconds, coming and going softly */
  play(mv: Gesture, t: number, len: number) { this.start(mv, t, len + (FADE[mv]?.[1] ?? .5)); }
  /* the gestures to lay over standing, and how far the eyes are shut (0 .. 1). `still` = another move is on (wave, cheer): only blink */
  frame(t: number, you: number, calm = true): {layers: Layer[]; lid: number} {
    if (t >= this.nextBlink) { this.blinks.push(t); if (this.rnd() < .18) this.blinks.push(t + BLINK + .08); this.nextBlink = t + 2.2 + this.rnd() * 3.6; }
    this.blinks = this.blinks.filter(b => t < b + BLINK); const lid = this.blinks.reduce((k, b) => Math.max(k, lidAt(t - b)), 0);
    this.acts = this.acts.filter(a => t < a.at + a.len);
    const big = this.acts.some(a => BIG.has(a.mv) && t < a.at + a.len - a.z);
    if (big) { this.nextIdle = Math.max(this.nextIdle, t + 3); this.wanted = -1; }
    else if (this.wanted >= 0 && (calm || t - this.wanted > 1.5)) this.answer(t, you);
    else if (t >= this.nextIdle) this.start(this.pick<Gesture>(Math.abs(you) < .7 ? [["glance", 6], ["ponder", 3], ["point", 1], ["offer", 1]] : [["glance", 7], ["ponder", 3]]), t);
    return {layers: this.acts.map(a => ({mv: a.mv, t: t - a.at, w: swell(t - a.at, a.len, a.a, a.z)})), lid};
  }
}
