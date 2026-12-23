/* What makes the figure on the design page feel alive: it blinks every few seconds (now and then twice), looks at the pupil or to the side
   for a moment, and reacts when the pupil changes something: it points at them, gives a thumb up, nods, holds out its hand or looks at them.
   It only chooses what happens and when; the moves themselves are the files beside it. */
import type {Gesture, Layer} from "./index";
import {swell} from "./rig";

type Act = {mv: Gesture; at: number; len: number};
/* a blink: shut over .08 s, closed .04 s, open again over .13 s */
const SHUT = .08, HOLD = .04, OPEN = .13, BLINK = SHUT + HOLD + OPEN;
const lidAt = (u: number) => u < 0 || u > BLINK ? 0 : u < SHUT ? u / SHUT : u < SHUT + HOLD ? 1 : 1 - (u - SHUT - HOLD) / OPEN;
const LEN: Record<string, [number, number]> = {glance: [1.6, 2.6], ponder: [1.4, 2.2], point: [1.7, 2.1], offer: [1.7, 2.1], thumb: [1.6, 2.0], nod: [1.3, 1.5]};

export class Life {
  private acts: Act[] = []; private blinks: number[] = []; private nextBlink: number; private nextIdle: number; private lastReact = -99;
  constructor(t: number, private rnd: () => number = Math.random) { this.nextBlink = t + 1.5 + rnd() * 1.5; this.nextIdle = t + 5 + rnd() * 3; }
  private pick<T>(xs: [T, number][]): T { let r = this.rnd() * xs.reduce((a, x) => a + x[1], 0); for (const [x, w] of xs) if ((r -= w) <= 0) return x; return xs[0][0]; }
  /* starts a gesture now; one that is still on fades out */
  start(mv: Gesture, t: number) {
    for (const a of this.acts) if (a.at + a.len > t + .4) a.len = t - a.at + .4;
    const [lo, hi] = LEN[mv] || [1.5, 2]; this.acts.push({mv, at: t, len: lo + this.rnd() * (hi - lo)});
    if (this.rnd() < .5) this.blinks.push(t + .05); /* people often blink when they turn their head */
    this.nextIdle = t + 6 + this.rnd() * 5;
  }
  /* the pupil changed something on the figure */
  react(t: number, you: number) {
    if (t - this.lastReact < 2.2) return; this.lastReact = t;
    this.start(this.pick<Gesture>(Math.abs(you) < .7 ? [["point", 3], ["thumb", 3], ["nod", 3], ["offer", 1], ["glance", 1]] : [["glance", 5], ["nod", 3], ["thumb", 2]]), t);
  }
  /* true while something moves, so the page keeps drawing */
  busy(t: number) { return this.acts.length > 0 || this.blinks.some(b => t >= b - .02); }
  /* the gestures to lay over standing, and how far the eyes are shut (0 .. 1). `still` = another move is on (wave, cheer): only blink */
  frame(t: number, you: number, still = false): {layers: Layer[]; lid: number} {
    if (t >= this.nextBlink) { this.blinks.push(t); if (this.rnd() < .18) this.blinks.push(t + BLINK + .08); this.nextBlink = t + 2.2 + this.rnd() * 3.6; }
    this.blinks = this.blinks.filter(b => t < b + BLINK); const lid = this.blinks.reduce((k, b) => Math.max(k, lidAt(t - b)), 0);
    if (still) { this.nextIdle = Math.max(this.nextIdle, t + 3); return {layers: [], lid}; }
    if (t >= this.nextIdle) this.start(this.pick<Gesture>(Math.abs(you) < .7 ? [["glance", 6], ["ponder", 3], ["point", 1], ["offer", 1]] : [["glance", 7], ["ponder", 3]]), t);
    this.acts = this.acts.filter(a => t < a.at + a.len);
    return {layers: this.acts.map(a => ({mv: a.mv, t: t - a.at, w: swell(t - a.at, a.len)})), lid};
  }
}
