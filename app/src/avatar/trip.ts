/* The moving pictures of the pupil's own figure on the islands, and how it gets from one island to the next.
   All the pictures are drawn beforehand on the device (shootMoves in figure.ts) and lie in one sheet, so the islands need no 3D. This file says which pictures there are, and for a
   road which of them is shown when and where, so that the figure goes over the ground as fast as its feet push it away: it stands, pushes off, runs, turns with the road, brakes and
   stands again, without a jump from one picture to another. No three.js in here. */
import {ease, swell} from "./moves/rig";
import type {Clip} from "./moves/clip";
import {run} from "./moves/clips/run";
import {start} from "./moves/clips/start";
import {stop} from "./moves/clips/stop";

/* one picture: a movement at t seconds, how much of it is on (the rest is standing), how far the figure is turned (degrees, + = to the right) */
export type Shot = {mv: "hop" | "run" | "start" | "stop"; t: number; w: number; yaw: number};
/* how far it is turned while it stands, and while it runs along the rows of islands or down the zigzag of a phone */
const FRONT = 16;
export const ACROSS = 52, DOWN = 34;

/* the jump on the spot: more pictures while it flies. `kjump` in kids.css shows them with the same times */
const HOP = Array.from({length: 22}, (_, i) => i < 7 ? .12 * i : i < 17 ? .84 + .075 * (i - 7) : 1.59 + .15 * (i - 17));
/* the times in the recordings (s) at which the start and the stop are drawn, closer together where the legs are quick, and how much faster than recorded they are shown (at the end where they join the run: as recorded, so that the speed does not change with a jerk) */
const START = [.07, .14, .20, .26, .32, .38, .43, .48, .53, .58, .62], STOP = [.05, .10, .15, .20, .26, .32, .39, .46, .54, .62, .71, .81, .92, 1.05], FAST = {start: 1.1, stop: 1.25};
/* pictures of one round of running, and of the turn from one side to the other, which goes on running meanwhile */
const ROUND = 16, TURN = 12;
const secs = (c: Clip) => (c.loop ? c.n : c.n - 1) / c.fps, IN = Math.round(start.on! * ROUND), OUT = Math.round(stop.on! * ROUND);

/* the sheet: COLS pictures in a row, the jump first, then for each side (0 = to the right, 1 = to the left) the round, the turn to the other side, the start and the stop */
const EACH = ROUND + TURN + START.length + STOP.length;
export const COLS = HOP.length, CELLS = HOP.length + 2 * EACH, ROWS = Math.ceil(CELLS / COLS);
const at = (side: number, part: "run" | "turn" | "start" | "stop", i: number) => HOP.length + side * EACH + {run: 0, turn: ROUND, start: ROUND + TURN, stop: ROUND + TURN + START.length}[part] + i;
export function shots(turned: number): Shot[] {
  const end = HOP[HOP.length - 1], out: Shot[] = HOP.map(t => ({mv: "hop", t, w: swell(t, end, .2, .5), yaw: FRONT}));
  for (const s of [turned, -turned]) {
    for (let i = 0; i < ROUND; i++) out.push({mv: "run", t: i / ROUND * secs(run), w: 1, yaw: s});
    for (let i = 0; i < TURN; i++) out.push({mv: "run", t: (IN + i) % ROUND / ROUND * secs(run), w: 1, yaw: s * Math.cos(Math.PI * (i + .5) / TURN)});
    for (const t of START) out.push({mv: "start", t, w: ease(t / .3), yaw: FRONT + (s - FRONT) * ease((t - .02) / .42)});
    for (const t of STOP) out.push({mv: "stop", t, w: ease((secs(stop) - t) / .45), yaw: s + (FRONT - s) * ease((t - .35) / .65)});
  }
  return out;
}
/* where a picture lies in the sheet, for background-position */
export const place = (cell: number) => `${cell % COLS / (COLS - 1) * 100}% ${Math.floor(cell / COLS) / (ROWS - 1) * 100}%`;

type Pt = {x: number; y: number};
/* a picture that is on its way: how long it is shown (s) and how far the figure gets meanwhile (m) */
type Pic = {cell: number; s: number; way: number};
export type Step = Pt & {at: number; cell: number};
const far = (c: Clip, t: number) => { const x = Math.min(c.n - 1, t * c.fps), i = Math.min(Math.floor(x), c.n - 2); return c.way![i] + (c.way![i + 1] - c.way![i]) * (x - i); };
/* the pictures of a recording from time to time; the first one stands for its beginning */
const part = (c: Clip, fast: number, first: number, times: number[], cell: (i: number) => number): Pic[] => {
  const pace = (t: number) => 1 + (fast - 1) * ease((c === stop ? t : secs(c) - t) / .4);
  return [0, ...times].map((t, i, all) => { const to = all[i + 1] ?? secs(c); return {cell: i ? cell(i - 1) : first, s: (to - t) / pace((t + to) / 2), way: far(c, to) - far(c, t)}; });
};
const stride = (cell: number): Pic => ({cell, s: secs(run) / ROUND, way: run.way![0] / ROUND});
const length = (p: Pic[]) => p.reduce((a, x) => a + x.way, 0);

/* the corners of the road are rounded off, so that the figure swings round them */
function rounded(road: Pt[]) {
  for (let k = 0; k < 2; k++) road = road.flatMap((p, i) => { const q = road[i + 1]; return !q ? [p] : i === 0 ? [p, {x: (p.x + q.x) / 2, y: (p.y + q.y) / 2}] : [{x: p.x * .75 + q.x * .25, y: p.y * .75 + q.y * .25}, ...(i < road.length - 2 ? [{x: p.x * .25 + q.x * .75, y: p.y * .25 + q.y * .75}] : [])]; });
  return road;
}
/* the trip along a road (px): what is shown from when on (ms) and where the figure is then. metre = how many px a metre is. It stands `wait` seconds first. The last step is the standing figure at the end */
export function trip(road: Pt[], metre: number, wait = .35): Step[] {
  road = rounded(road); const L = [0]; for (let i = 1; i < road.length; i++) L.push(L[i - 1] + Math.hypot(road[i].x - road[i - 1].x, road[i].y - road[i - 1].y));
  const total = L[L.length - 1], on = (d: number): Pt => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const k = Math.max(0, Math.min(1, (d - L[i - 1]) / (L[i] - L[i - 1] || 1))), a = road[i - 1], b = road[i]; return {x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k}; };
  /* where it turns back: the stretches to the right and to the left, without the ones that are too short to turn for */
  const ways: {side: number; from: number; to: number}[] = [];
  for (let i = 1, from = 0; i < road.length; i++) { const d = road[i].x - road[i - 1].x, next = road[i + 1] ? road[i + 1].x - road[i].x : 0; if (d && d * next < 0 || i === road.length - 1) { ways.push({side: d < 0 ? 1 : 0, from, to: i}); from = i; } }
  const wide = (w: {from: number; to: number}) => Math.abs(road[w.to].x - road[w.from].x), kept = ways.filter(w => wide(w) > .6 * metre), legs = (kept.length ? kept : ways.slice(0, 1)).filter((w, i, all) => !i || w.side !== all[i - 1].side), marks = [...legs.slice(1).map(w => L[w.from]), total];
  /* each stretch begins with the start or the second half of a turn and ends with the first half of the next turn or the stop; between them as many whole rounds as fit. What is left over
     makes the steps longer or shorter (`k`), evened out over the pictures, so that the speed never changes with a jerk */
  const all: Pic[] = []; let k: number[] = [], begun = 0, side = legs[0]?.side ?? 0, head = part(start, FAST.start, 0, START, i => at(side, "start", i)), next = IN;
  marks.forEach((mark, n) => {
    const last = n === marks.length - 1, turn = Array.from({length: TURN}, (_, i) => stride(at(side, "turn", i))), tail = last ? part(stop, FAST.stop, at(side, "run", OUT), STOP, i => at(side, "stop", i)) : turn.slice(0, TURN / 2);
    const gap = ((last ? OUT : IN) - next + ROUND) % ROUND, m = (mark - begun) / metre, rounds = Math.max(0, Math.round((m - length(head) - length(tail) - gap * stride(0).way) / run.way![0]));
    const pics = [...head, ...Array.from({length: gap + rounds * ROUND}, (_, i) => stride(at(side, "run", (next + i) % ROUND))), ...tail];
    all.push(...pics); k.push(...pics.map(() => m / length(pics))); begun = mark; head = turn.slice(TURN / 2); next = (IN + TURN) % ROUND; side = 1 - side;
  });
  for (let n = 0; n < 2; n++) k = k.map((_, i) => { const near = k.slice(Math.max(0, i - 6), i + 7); return near.reduce((a, x) => a + x, 0) / near.length; });
  const px = total / all.reduce((a, p, i) => a + p.way * k[i], 0), out: Step[] = [{at: 0, cell: 0, ...on(0)}]; let t = wait, d = 0;
  all.forEach((p, i) => { out.push({at: t * 1000, cell: p.cell, ...on(d)}); t += p.s * Math.sqrt(Math.max(.6, Math.min(1.6, k[i]))); d += p.way * k[i] * px; });
  out.push({at: t * 1000, cell: 0, ...road[road.length - 1]}); return out;
}
