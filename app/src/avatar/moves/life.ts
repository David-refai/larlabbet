/* What makes the figure on the design page feel alive: it stands as people do who wait (idle.ts), looks at the pupil, blinks every few seconds (now and then twice), looks around, thinks,
   laughs a little, and reacts when the pupil changes something: it points at them, gives a thumb up, nods, is surprised or shows what is new.
   It only chooses what happens and when; the moves themselves are the files beside it. */
import {LAST, winks, type Gesture, type Layer} from "./index";
import {swell} from "./rig";

type Act = {mv: Gesture; at: number; len: number; a: number; z: number};
/* a blink: shut over .08 s, closed .04 s, open again over .13 s */
const SHUT = .08, HOLD = .04, OPEN = .13, BLINK = SHUT + HOLD + OPEN;
const lidAt = (u: number) => u < 0 || u > BLINK ? 0 : u < SHUT ? u / SHUT : u < SHUT + HOLD ? 1 : 1 - (u - SHUT - HOLD) / OPEN;
/* a recorded gesture begins and ends with standing, so it is only laid on and taken off softly (s in, s out). `glance` has no end of its own */
const FADE: Partial<Record<Gesture, [number, number]>> = {glance: [.45, .6], cheer: [.2, .45], hop: [.2, .45], sad: [.5, .8], wow: [.35, .7], laugh: [.3, .7]}, SOFT: [number, number] = [.3, .5];
const lasting = (mv: Gesture, r: number) => mv === "glance" ? 1.8 + r : LAST[mv as keyof typeof LAST];
/* what the figure does by itself while nobody asks for anything; anything else is meant for the pupil and is played to its end */
const IDLE: [Gesture, number][] = [["look", 3], ["look2", 3], ["ponder", 2], ["idea", 2], ["giggle", 2]], OWN = new Set<Gesture>(["look", "look2", "ponder", "idea", "giggle", "glance"]);

export class Life {
  private acts: Act[] = []; private blinks: number[] = []; private nextBlink: number; private nextIdle: number; private lastReact = -99; private lately: Gesture[] = [];
  constructor(t: number, private rnd: () => number = Math.random) { this.nextBlink = t + 1.5 + rnd() * 1.5; this.nextIdle = t + 5 + rnd() * 3; }
  /* one of these, by weight, but not what it did the last two times */
  private pick(all: [Gesture, number][]): Gesture { const new_ = all.filter(x => !this.lately.includes(x[0])), xs = new_.length ? new_ : all; let r = this.rnd() * xs.reduce((a, x) => a + x[1], 0); for (const [x, w] of xs) if ((r -= w) <= 0) return x; return xs[0][0]; }
  /* starts a gesture now; one that is still on fades out while it comes */
  start(mv: Gesture, t: number) {
    /* it goes straight over from the one that is on, which stays underneath until this one is all there; from the middle of a movement that takes longer */
    let [a, z] = FADE[mv] || SOFT; if (this.acts.some(o => t < o.at + o.len - o.z)) a = .7;
    for (const o of this.acts) if (t < o.at + o.len - o.z && o.at + o.len > t + a) { o.len = t - o.at + a + .02; o.z = .02; } /* one that is already on its way out goes on fading */
    const len = lasting(mv, this.rnd()); this.acts.push({mv, at: t, len, a, z}); this.lately = [...this.lately.slice(-1), mv]; this.wanted = -1;
    /* it blinks when that person did (people often do when they turn their head), and no other blink comes close to those */
    const own = winks(mv); if (own.length) { this.blinks = this.blinks.filter(b => b < t + .1); this.blinks.push(...own.map(w => t + w)); this.nextBlink = Math.max(this.nextBlink, t + own[own.length - 1] + 1.5 + this.rnd() * 2); } else if (this.rnd() < .5) this.blinks.push(t + .1);
    this.nextIdle = t + len + 2.5 + this.rnd() * 4;
  }
  /* hello, one way or the other */
  hello(t: number) { this.start(this.rnd() < .5 ? "wave" : "wave2", t); }
  /* the pupil changed something on the figure */
  react(t: number) { if (t - this.lastReact >= 3) this.wanted = t; }
  private wanted = -1;
  /* the reaction waits until the small pictures are drawn (they hold up the page), at most 1.5 s, so that it is not played in jerks */
  private answer(t: number, you: number) {
    this.lastReact = t; this.start(this.pick(Math.abs(you) < .7 ? [["point", 3], ["thumb", 3], ["nod", 3], ["offer", 2], ["wow", 2]] : [["glance", 5], ["nod", 3], ["thumb", 2]]), t);
  }
  /* true while something moves more than breathing, so the page draws every picture */
  busy(t: number) { return this.acts.length > 0 || this.wanted >= 0 || this.blinks.some(b => t >= b - .02); }
  /* eyes are never quite still: every second or so they jump to another point of the face they look at, and now and then beside it for a moment. The jump takes four hundredths of a second */
  private eye = {at: -9, from: [0, 0], to: [0, 0], next: 1};
  private look(t: number): [number, number] {
    const e = this.eye, k = Math.min(1, (t - e.at) / .045), now: [number, number] = [e.from[0] + (e.to[0] - e.from[0]) * k, e.from[1] + (e.to[1] - e.from[1]) * k];
    if (t >= e.next) { const far = this.rnd() < .16, r = () => this.rnd() * 2 - 1; e.from = now; e.to = far ? [r() * .16, -.05 + r() * .06] : [r() * .030, r() * .022]; e.at = t; e.next = t + (far ? .5 + this.rnd() * .5 : .8 + this.rnd() * 1.8); } return now;
  }
  /* the gestures to lay over standing, how far the eyes are shut (0 .. 1), and how far beside the pupil they look just now (radians: to the figure's left, up) */
  frame(t: number, you: number, calm = true): {layers: Layer[]; lid: number; eye: [number, number]} {
    if (t >= this.nextBlink) { this.blinks.push(t); if (this.rnd() < .18) this.blinks.push(t + BLINK + .08); this.nextBlink = t + 2.2 + this.rnd() * 3.6; }
    this.blinks = this.blinks.filter(b => t < b + BLINK); const lid = this.blinks.reduce((k, b) => Math.max(k, lidAt(t - b)), 0);
    this.acts = this.acts.filter(a => t < a.at + a.len);
    /* a gesture for the pupil is not cut off by the next one: that one waits a moment, or is left out */
    if (this.acts.some(a => !OWN.has(a.mv) && t < a.at + a.len - a.z)) { if (t - this.wanted > 1.5) this.wanted = -1; }
    else if (this.wanted >= 0) { if (calm || t - this.wanted > 1.5) this.answer(t, you); }
    else if (t >= this.nextIdle) this.start(this.pick(Math.abs(you) < .7 ? IDLE : [["glance", 7], ["ponder", 3]]), t);
    return {layers: this.acts.map(a => ({mv: a.mv, t: t - a.at, w: swell(t - a.at, a.len, a.a, a.z)})), lid, eye: this.look(t)};
  }
}
