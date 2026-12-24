/* How the pupil's own figure gets from one station to the next on the climbing islands (David 2026-12-24: the islands go from the bottom up, and the pupil walks through the stages).
   It is drawn live in 3D there (walker.ts). This file only says, for every moment, where on the road it is, what it does and which way it is turned: the head looks first and the body follows, the
   steps are as long as the road needs, it leans into a bend and slows down there, and turns to the one who looks while it comes to rest. Where its feet go is for footing.ts. No three.js in here. */
import {ease, soft} from "./moves/rig";
import type {Clip} from "./moves/clip";
import {arrive} from "./moves/clips/arrive";
import {run} from "./moves/clips/run";
import {start} from "./moves/clips/start";
import {stroll} from "./moves/clips/stroll";

/* a point of the road (px). up = how much of its place on the screen is height, on a slope (px, + = higher); the rest is the way into the picture */
export type Pt = {x: number; y: number; up?: number};
/* a station, a round button that is level on top: its middle (px) and how far it is from there to its edge (m) */
export type Stop = {x: number; y: number; wide: number};
export type Road = {
  /* it begins and ends in the middle of a station, or on level ground */
  road: Pt[];
  /* px for a metre of the figure; the stations on the road, also the one it begins on and the one it ends on; and how high they are (m) */
  metre: number; stops?: Stop[]; high?: number;
  /* how big the figure is (1 = the start figure), and how much shorter its steps are in a skirt (0 .. 1) */
  size?: number; stride?: number;
};
/* one moment: where on the road the figure is (px); on = the same place on the ground (m, to the right and towards the one who looks), d = how far along the road (m), to = the way the road goes there (degrees: 0 = to the one who looks, 90 = to the right);
   the movement, its time (s) and how much of it is on (the rest is standing); how far the figure is turned (degrees as `to`), how it leans (+ = to its left), where the head turns to, seen from the body (+ = to its left, nod + = down); how much longer the steps are than recorded and how high the feet are lifted */
export type Now = Pt & {on: [number, number]; d: number; to: number; mv: "hop" | "run" | "start" | "startTwin" | "arrive" | "arriveTwin" | "stroll" | "strollTwin"; t: number; w: number; yaw: number; lean: number; head: number; nod: number; k: number; high: number};
/* floor = how high the road lies at `d`; tops = from where to where it goes over a station, and top = how high those are (all in metres of the figure as it is seen here) */
export type Journey = {secs: number; at: (t: number) => Now; floor: (d: number) => number; tops: [number, number][]; top: number};

/* the islands are seen from 38 degrees above. The figure is drawn from lower down, so that its face is seen, and measures the way into the picture as it looks from there: then its feet push the ground away as fast as it goes */
export const ABOVE = 22;
const RAD = Math.PI / 180, FLAT = Math.sin(ABOVE * RAD), TALL = Math.cos(38 * RAD);
/* how it stands: turned a little, with the face up to the one who looks. The head turns three quarters of the way to what it looks at; the eyes do the rest */
const STAND = 16, UPWARD = -9, heads = (x: number) => held(x, 62) * .75;
/* a height looks larger from lower down, so in the figure's own picture it is made that much smaller: then both are as high on the screen */
const HEIGHT = TALL / Math.cos(ABOVE * RAD);
/* it looks where it goes, turns there, and only then goes (s): so it never moves with its side or its back first. It walks and runs a little faster than recorded */
const WAIT = .30, QUICK = {walk: 1.16, start: 1.1, arrive: 1.2};
/* up to so many metres it walks */
const WALKS = 4.8;
/* a long way, as up a ramp to the next subject, would take a child too long at that pace. Between FAR[0] and FAR[1] metres it runs faster and faster, up to so much quicker and so much longer steps. In a skirt that keeps the steps short they come quicker, but nobody takes more than about four and a half in a second (MOST). It gets up to that speed in GATHER seconds, and slows down again in as many before it brakes */
const FAR = [11, 22], SPRINT = {quick: 1.45, long: 1.25}, MOST = 1.6, GATHER = .6;

const secs = (c: Clip) => (c.loop ? c.n : c.n - 1) / c.fps, wrap = (d: number) => d - 360 * Math.round(d / 360), mix = (a: number, b: number, k: number) => a + (b - a) * k;
/* the number that belongs to a time in a recording, on the same soft curve through the keys as the joints (clip.ts), so that the feet and the road keep together */
const along = (v: number[], c: Clip, t: number) => {
  const n = c.n - 1, x = Math.max(0, Math.min(n, t * c.fps)), i = Math.min(Math.floor(x), n - 1), u = x - i, [p, q, r, s] = [-1, 0, 1, 2].map(k => i + k < 0 ? 2 * v[0] - v[1] : i + k > n ? 2 * v[n] - v[n - 1] : v[i + k]);
  return q + .5 * u * (r - p + u * (2 * p - 5 * q + 4 * r - s + u * (3 * (q - r) + s - p)));
};
/* a soft limit */
const held = (x: number, m: number) => m * Math.tanh(x / m), part = (x: number) => Math.max(0, Math.min(1, x));
/* how much of its highest speed it has after `x` of `all` seconds of running (0 .. 1), and the sum of that until then */
const quickly = (x: number, all: number) => Math.min(soft(0, GATHER, x), soft(0, GATHER, all - x)), sum = (x: number) => { const k = part(x / GATHER); return GATHER * k ** 3 * (1 - k / 2) + Math.max(0, x - GATHER); }, summed = (x: number, all: number) => sum(x) - sum(x - all + GATHER);

/* standing at a station: the moment before a journey begins and after it has ended */
export const still = (at: Pt = {x: 0, y: 0}): Now => ({x: at.x, y: at.y, on: [0, 0], d: 0, to: 0, mv: "stroll", t: 0, w: 0, yaw: STAND, lean: 0, head: heads(-STAND), nod: UPWARD, k: 1, high: 1});

/* the road as the figure measures it: a sample every STEP metres */
const STEP = .05;
type Line = {n: number; all: number; x: number[]; y: number[]; flat: number[]; way: number[]; high: number[]; tops: [number, number][]};
function measure({road, metre, stops = []}: Road): Line {
  /* the corners are rounded off, so that it swings round them */
  type P = Required<Pt>; let p: P[] = []; road.forEach(q => {
    /* where two rounded pieces of a road overlap it may run back a little: the figure doesn't turn round for that */
    const back = () => { const [a, b] = p.slice(-2), u = b.x - a.x, v = b.y - a.y, r = q.x - b.x, s = q.y - b.y, m = Math.hypot(u, v), n = Math.hypot(r, s); return !m || (u * r + v * s < -.5 * m * n && Math.min(m, n) < .5 * metre); };
    while (p.length > 1 && back()) p.pop(); p.push({x: q.x, y: q.y, up: q.up || 0});
  });
  const between = (a: P, b: P, k: number): P => ({x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), up: mix(a.up, b.up, k)});
  for (let r = 0; r < 2 && p.length > 2; r++) p = [p[0], ...p.slice(1).flatMap((b, i) => { const a = p[i]; return i === 0 ? [between(a, b, .75)] : i === p.length - 2 ? [between(a, b, .25)] : [between(a, b, .25), between(a, b, .75)]; }), p[p.length - 1]];
  const far = (a: P, b: P) => Math.hypot(b.x - a.x, (b.y - a.y + b.up - a.up) / FLAT) / metre;
  const even = (q: P[]) => { const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + far(q[i - 1], q[i])); const all = L[L.length - 1], n = Math.max(2, Math.round(all / STEP)), out: P[] = []; for (let i = 0, j = 1; i <= n; i++) { const d = all * i / n; while (j < q.length - 1 && L[j] < d) j++; out.push(between(q[j - 1], q[j], Math.min(1, (d - L[j - 1]) / (L[j] - L[j - 1] || 1)))); } return {out, all}; };
  /* evened out over a third of a metre to each side, less near the ends, which stay where they are */
  let s = even(p); const near = Math.round(.35 / STEP), last = s.out.length - 1, sm = s.out.map((_, i) => { const w = Math.min(near, i, last - i), c = s.out.slice(i - w, i + w + 1), a = {x: 0, y: 0, up: 0}; for (const q of c) { a.x += q.x / c.length; a.y += q.y / c.length; a.up += q.up / c.length; } return a; }); s = even(sm);
  const {out, all} = s, n = out.length - 1, step = all / n, x = out.map(q => q.x), y = out.map(q => q.y), flat = out.map(q => (q.y + q.up) / FLAT / metre), high = out.map(q => q.up / metre / TALL * HEIGHT);
  /* the way it points, in the plane of the ground: 0 = to the one who looks, 90 = to the right, 180 = away. It goes on from sample to sample without a jump */
  const way: number[] = [], w = Math.round(.2 / STEP); for (let i = 0; i <= n; i++) { const a = out[Math.max(0, i - w)], b = out[Math.min(n, i + w)], h = Math.atan2(b.x - a.x, (b.y - a.y + b.up - a.up) / FLAT) / RAD; way.push(i ? way[i - 1] + wrap(h - way[i - 1]) : h); }
  /* a round button is seen as an ellipse, so how long the road is over it depends on the way the road goes there */
  const tops = stops.map((b): [number, number] => {
    const gap = out.map(q => Math.hypot(q.x - b.x, q.y - b.y)), i = gap.indexOf(Math.min(...gap)), h = way[i] * RAD, half = b.wide / Math.hypot(Math.sin(h), Math.cos(h) * FLAT / Math.sin(38 * RAD)); return [i * step - half, i * step + half];
  });
  return {n, all, x, y, flat, way, high, tops};
}

/* a piece of a recording: from .. to (s), as recorded or as its mirror image. long = how much longer its steps become than recorded */
type Part = {mv: "stroll" | "start" | "run" | "arrive"; from: number; to: number; twin: boolean; long?: number};
const clips = {stroll, start, run, arrive}, more = (p: Part) => (p.long || 1) - 1, gone = (p: Part, t: number) => p.mv === "run" ? run.way![0] * (t + more(p) * summed(t - p.from, p.to - p.from)) / secs(run) : along(clips[p.mv].way!, clips[p.mv], t), length = (p: Part) => gone(p, p.to) - gone(p, p.from);
/* which pieces fit a way of `m` metres best: children rather take one step more than a long one (`like` = how long the steps are best). twin = whether the turn at the end goes to the figure's left. Both the walk and the run may be half a round longer: then the other foot goes first */
function pieces(m: number, walks: boolean, twin: boolean, long: number): Part[] {
  const tries: Part[][] = [], like = walks ? .9 : 1;
  if (walks) {
    const [a, b] = stroll.round!.map(k => k / stroll.fps), mid = (a + b) / 2, last = secs(stroll);
    for (let h = 0; h < 12; h++) { const first = h % 2 ? !twin : twin; tries.push([{mv: "stroll", from: 0, to: a, twin: first}, ...Array.from({length: h >> 1}, (): Part => ({mv: "stroll", from: a, to: b, twin: first})), ...(h % 2 ? [{mv: "stroll", from: a, to: mid, twin: first} as Part] : []), {mv: "stroll", from: b, to: last, twin}]); }
  } else {
    const round = secs(run), off = (((arrive.on! - start.on!) % 1) + 1) % 1;
    for (let h = 0; h < 60; h++) { const rounds = off % .5 + h / 2, first = Math.abs(rounds % 1 - off) < .01 ? twin : !twin, from = (start.on! + (first ? .5 : 0)) * round; tries.push([{mv: "start", from: 0, to: secs(start), twin: first}, {mv: "run", from, to: from + rounds * round, twin: false, long: rounds * round < 2 * GATHER ? 1 : long}, {mv: "arrive", from: 0, to: secs(arrive), twin}]); }
  }
  const off = (p: Part[]) => Math.abs(Math.log(m / like / p.reduce((a, q) => a + length(q), 0))); return tries.reduce((a, b) => off(b) < off(a) ? b : a);
}

export function journey(o: Road): Journey {
  const line = measure(o), {n, all, x, y, flat, way, high, tops} = line, size = o.size || 1, stride = .3 + .7 * (o.stride ?? 1), step = size * stride, px = (v: number[], d: number) => { const i = Math.max(0, Math.min(n, d / all * n)), j = Math.min(Math.floor(i), n - 1); return mix(v[j], v[j + 1], i - j); };
  /* a road that begins straight into the picture is turned to over the side that it goes on to. On the screen the figure is turned a little less than the road, so that its face is seen */
  const over = Math.abs(way[0]) > 150 ? (px(x, 1.5) < x[0] ? -1 : 1) : 0, whole = over && Math.sign(way[0]) !== over ? 360 * over : 0, road = (d: number) => { const h = px(way, d) + whole; return h - 16 * Math.sin(h * RAD); };
  /* it stands at the end as at the beginning, and gets there the shortest way round */
  const far = part((all / step - FAR[0]) / (FAR[1] - FAR[0])), fast = {quick: Math.min(MOST, mix(1, SPRINT.quick, far) * (o.stride ?? 1) ** -.35), long: mix(1, SPRINT.long, far)}, turns = Math.abs(road(0) - STAND), wait = WAIT + .12 * part((turns - 90) / 90), last = road(all), end = STAND + 360 * Math.round((last - STAND) / 360), walks = all / step < WALKS, parts = pieces(all / step, walks, end > last, fast.long), k = all / step / parts.reduce((a, p) => a + length(p), 0);
  const from = [0], gone0 = [0]; for (const p of parts) { from.push(from[from.length - 1] + p.to - p.from); gone0.push(gone0[gone0.length - 1] + length(p)); }
  /* the piece that is on after `u` seconds of recordings, its own time, and how far the figure has come (m) */
  const U = from[parts.length], find = (u: number) => { let i = 0; while (i < parts.length - 1 && u >= from[i + 1]) i++; const p = parts[i], t = Math.min(p.to, p.from + u - from[i]); return {i, p, t, d: Math.min(all, (gone0[i] + gone(p, t) - gone(p, p.from)) * k * step)}; };
  /* how fast the recordings go by depends on where the figure is, so that is counted out in small steps */
  const DT = 1 / 120, u = [0]; while (u[u.length - 1] < U) {
    const {p, t, d} = find(u[u.length - 1]), bend = Math.abs(px(way, d + .5) - px(way, d - .5)) * RAD, slow = 1 - .16 * Math.min(1, bend / .9);
    const quick = p.mv === "stroll" ? QUICK.walk : p.mv === "start" ? mix(QUICK.start, 1, ease(1 - (p.to - t) / .4)) : p.mv === "arrive" ? mix(1, QUICK.arrive, ease(t / .4)) : mix(1, fast.quick, quickly(t - p.from, p.to - p.from)); u.push(u[u.length - 1] + DT * quick * slow * Math.sqrt(Math.max(1, k)));
  }
  const N = u.length - 1, D = u.map(v => find(v).d), at = (v: number[], i: number) => v[Math.max(0, Math.min(N, i))];
  /* how it leans: as much as the bend and its speed ask for, but never so much that it looks as if it falls */
  const evened = (v: number[], w: number) => { const s = [0]; for (const q of v) s.push(s[s.length - 1] + q); return v.map((_, i) => { const a = Math.max(0, i - w), b = Math.min(v.length, i + w + 1); return (s[b] - s[a]) / (b - a); }); };
  const lean = evened(evened(D.map((_, i) => { const a = at(D, i - 9), b = at(D, i + 9), v = (b - a) / (18 * DT), turn = (px(way, b) - px(way, a)) * RAD / (18 * DT); return held(Math.atan(v * turn / 9.8) / RAD * .6, 12); }), 12), 12);
  return {secs: wait + N * DT, tops, top: (o.high || 0) * HEIGHT, floor: d => px(high, d), at(time) {
    const f = Math.max(0, Math.min(N, (time - wait) / DT)), j = Math.min(Math.floor(f), N - 1), {i, p, t, d} = find(mix(u[j], u[j + 1], f - j)), begins = !i, ends = i === parts.length - 1, left = p.to - t;
    /* the body turns on the balls of the feet before the first step, and back to the one who looks with the last one, as that person did it. The head is there before it: first it looks to the road, then to where the road goes on, and then to the one who looks */
    const go = ease((time - .08) / ((walks ? .5 : .4) + .2 * part((turns - 60) / 120))), rec = walks ? stroll : arrive, back = ends ? along(rec.yaw!, rec, t) / rec.yaw![rec.n - 1] : 0, yaw = mix(STAND, road(d), go) + (end - last) * back;
    const off = ease(time / .36), home = ends ? ease((1.35 - left) / .7) : 0, to = mix(mix(0, road(Math.min(all, d + 1.2)), off), end - STAND, home);
    const w = Math.min(begins ? ease(t / .3) : 1, ends ? ease(left / .45) : 1);
    return {x: px(x, d), y: px(y, d), on: [px(x, d) / o.metre, px(flat, d)], d, to: px(way, d) + whole, mv: (p.mv + (p.twin ? "Twin" : "")) as Now["mv"], t, w, yaw, lean: mix(at(lean, j), at(lean, j + 1), f - j), head: heads(to - yaw), nod: mix(-2, UPWARD, Math.max(1 - off, home)), k: 1 + (k * stride * (p.mv === "run" ? 1 + more(p) * quickly(t - p.from, p.to - p.from) : 1) - 1) * w, high: 1 + (stride - 1) * w};
  }};
}
