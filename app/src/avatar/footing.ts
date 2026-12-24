/* Where the feet go on a climbing island. journey.ts says where the figure is, and which recorded movement it is in; here the whole way is gone through before the first picture is drawn, so that
   - a foot that is down stays where it is, also while the body turns over it, and in the air goes softly over to the next place;
   - a foot stands on a station or beside it, never on its edge, and is lifted over the edge in time;
   - the body rises over the foot that has stepped up, and comes down with the one that steps down. */
import {Vector3} from "three";
import type {Figure3} from "./figure";
import type {Journey, Now} from "./journey";
import type {Foot} from "./moves";
import {ease, soft} from "./moves/rig";

const RAD = Math.PI / 180, FPS = 60, SIDES = ["L", "R"] as const;
type Side = typeof SIDES[number];
/* the ball of a foot, seen from its ankle, and how far the shoe goes on in front of it (m) */
const BALL = new Vector3(0, -.10, .10), TOE = .085;
/* how far the ball of a foot at least is from the edge of a station (m): on the road before it and on it, and on it and on the road after it. The heel may hang out behind when it steps up, as on a stair */
const BEFORE = .10, UPON = .05, STILL = .02, AFTER = .17;
/* a foot stands when its ball is lower than LOW (m), and goes slower than SLOW (m/s). Under way it rolls off over the toes, so there the ball may be as high as TOES. And on the screen the figure is turned a little less than the road, so its feet go a little to the side as well, the more the faster it runs: that may be as much as LAG of its speed */
const LOW = .022, TOES = .04, SLOW = 1, LAG = .4;
/* on its way over an edge a foot is lifted so much more than it needs to be (m), and only so much is left there of the recorded lift; when it is over the edge, as a part of the whole step up, or down when counted from its end */
const CLEAR = .03, LESS = .3, PASS = .42;
/* a foot that changes its place is lifted at least so much (m), also where the recording has it on the ground, because the body turns there */
const STEP = .03;
/* how much lower the hips are when a foot has stepped down, so that it lands with a bent knee (m) */
const SOFT = .018;

/* what a picture needs to know. feet, lift = as in Under; base = how high over the road the figure is carried; below = how high the ground lies under each foot and under the body, seen from there, for the shadows (m of the room) */
export type Footing = {feet: Record<Side, Foot>; lift: number; base: number; below: Record<Side | "body", number>};
/* a place of the ball of a foot: on the ground, and how far along the road (m) */
type Spot = {x: number; z: number; d: number};
/* there it is in one picture, as recorded: y = how high; or it stands there from one picture to another one; or it is on its way: h = how high the ground is that it goes over */
type Seen = Spot & {y: number; down: boolean};
type Stand = Spot & {from: number; to: number};
type Step = Spot & {h: number} & Pick<Foot, "less" | "free">;

const mix = (a: number, b: number, k: number) => a + (b - a) * k, held = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/* every number of a row together with its neighbours, `w` to each side */
const near = (v: number[], w: number, get: (c: number[]) => number) => v.map((_, i) => get(v.slice(Math.max(0, i - w), i + w + 1)));
const mean = (c: number[]) => c.reduce((a, b) => a + b, 0) / c.length, least = (c: number[]) => Math.min(...c);

/* the figure as it is at that moment */
export function put(f: Figure3, now: Now, on?: Pick<Footing, "feet" | "lift">) {
  const {mv, t, w} = now; f.road = {k: now.k, high: now.high, head: now.head * RAD, nod: now.nod * RAD, feet: on?.feet, lift: on?.lift};
  if (mv === "run") f.pose("run", t); else f.pose("idle", 0, w > 0 ? [{mv, t, w}] : []);
  f.road = null; f.root.rotation.set(0, now.yaw * RAD, -now.lean * RAD, "YXZ");
}

/* the ball of each foot as recorded, on level ground, and how much higher the hips would be carried with these steps */
function watch(f: Figure3, nows: Now[], size: number) {
  const at: Record<Side, Seen[]> = {L: [], R: []}, rise: number[] = [], v = new Vector3(), n = nows.length - 1;
  for (const now of nows) {
    put(f, now); f.root.rotation.z = 0; f.root.updateMatrixWorld(true); rise.push(Math.max(0, f.asks.up)); const s = Math.sin(now.to * RAD), c = Math.cos(now.to * RAD);
    for (const q of SIDES) { v.copy(BALL).applyMatrix4(f.bones["foot" + q].matrixWorld); at[q].push({x: now.on[0] + v.x, z: now.on[1] + v.z, d: now.d + v.x * s + v.z * c, y: v.y, down: false}); }
  }
  for (const q of SIDES) at[q].forEach((p, i) => {
    const h = Math.max(0, i - 1), j = Math.min(n, i + 1), a = at[q][h], b = at[q][j], speed = (nows[j].d - nows[h].d) * FPS / 2;
    p.down = p.y < mix(LOW, TOES, held(2 * speed - 1)) * size * nows[i].high && Math.hypot(b.x - a.x, b.z - a.z) * FPS / 2 < Math.max(SLOW, LAG * speed);
  });
  return {at, rise};
}

/* the stations on the way: how high they are at `d`, and the nearest place beside an edge where a foot can stand */
type Ground = {top: (d: number) => number; beside: (d: number) => number; tops: Journey["tops"]};
function ground({tops, top}: Journey, size: number): Ground {
  return {tops, top: d => tops.some(([a, b]) => d > a && d < b) ? top : 0, beside(d) {
    for (const [a, b] of tops) for (const [edge, x, y] of [[a, BEFORE, UPON], [b, STILL, AFTER]]) if (d > edge - x * size && d < edge + y * size) return d - edge < (y - x) / 2 * size ? edge - x * size : edge + y * size;
    return d;
  }};
}
/* where a foot stands: there where it is halfway through the time that it is down, but not on an edge. It begins and ends where the figure stands */
function standing(at: Seen[], nows: Now[], {beside}: Ground) {
  const out: Stand[] = [], n = nows.length - 1;
  for (let i = 0, a = 0; i <= n + 1; i++) {
    if (i <= n && at[i].down) continue;
    if (i - a > 2) { const ends = !a || i > n, m = !a ? 0 : i > n ? n : (a + i - 1) >> 1, p = at[m], h = nows[m].to * RAD, d = ends ? p.d : beside(p.d), k = d - p.d; out.push({from: a, to: i - 1, d, x: p.x + k * Math.sin(h), z: p.z + k * Math.cos(h)}); }
    a = i + 1;
  }
  return out;
}
/* from one stand to the next: the recorded way, led to the new places */
function swing(at: Seen[], A: Stand, B: Stand, {top, tops}: Ground, size: number): Step[] {
  const a = A.to, N = B.from - a, ups = tops.find(([e]) => A.d < e && B.d > e), downs = tops.find(([, e]) => A.d < e && B.d > e), edge = !!(ups || downs);
  const there = (u: number): Spot => {
    const j = a + u * N, i = Math.min(Math.floor(j), B.from - 1), k = soft(0, 1, u), g = (n: keyof Spot) => mix(at[i][n], at[i + 1][n], j - i) + mix(A[n] - at[a][n], B[n] - at[B.from][n], k);
    return {x: g("x"), z: g("z"), d: g("d")};
  };
  /* it takes its time before an edge that it goes up on, and is soon past one that it goes down from */
  const past = (d: number) => { let i = 1; while (i < N && there(i / N).d <= d) i++; return held(i / N, .04, .96); }, pace = (u: number) => Math.max(1, Math.log(u) / Math.log(PASS));
  const slow = ups && !downs ? pace(past(ups[0] - TOE * size)) : 1, soon = downs && !ups ? pace(1 - past(downs[1])) : 1, spots = Array.from({length: N + 1}, (_, i) => there(1 - (1 - (i / N) ** slow) ** soon));
  /* it rises from where it stood until it is over the edge, and from there comes down to where it will stand */
  const from = top(A.d), to = top(B.d), need = spots.map(s => Math.max(top(s.d), top(s.d + TOE * size))), most = Math.max(...need), first = need.findIndex(h => h > from), last = need.map(h => h > to).lastIndexOf(true);
  const high = (i: number) => Math.min(most > from ? mix(from, most, soft(0, Math.max(1, first - 1), i)) : from, most > to ? mix(most, to, soft(Math.min(N - 1, last + 1), N, i)) : to);
  const lift = Math.max(edge ? CLEAR : 0, STEP * Math.min(1, Math.hypot(B.x - A.x, B.z - A.z) / (.1 * size))) * size;
  return spots.map((s, i) => { const u = i / N, less = edge ? mix(1, LESS, soft(0, .3, u) * soft(1, .8, u)) : 1; return {...s, h: high(i) + Math.max(0, lift * Math.sin(Math.PI * u) - (edge ? 0 : at[a + i].y)), less, free: soft(0, .2, u) * soft(1, .7, u)}; });
}
/* The body follows the feet: it rises over one that has come down higher up, and falls with one that comes down lower. In a walk that takes longer than in a run */
function carried(all: Stand[], nows: Now[], {top}: Ground) {
  const n = nows.length - 1, base = nows.map(() => top(all[0].d));
  all.forEach((s, j) => {
    const by = j ? top(s.d) - top(all[j - 1].d) : 0; if (!by) return; const a = nows[Math.max(0, s.from - 6)], b = nows[Math.min(n, s.from + 6)], fast = held(((b.d - a.d) * FPS / 12 - 1.3) / 1.5);
    const long = mix(.50, .34, fast), late = by > 0 ? mix(.05, 0, fast) : 0; for (let i = 0; i <= n; i++) base[i] += by * ease(((i - s.from) / FPS - late) / long + .5);
  });
  return base;
}

export function footing(f: Figure3, way: Journey): (t: number, yaw: number) => Footing {
  const n = Math.ceil(way.secs * FPS), {size} = f.gait, nows = Array.from({length: n + 1}, (_, i) => way.at(Math.min(way.secs, i / FPS))), G = ground(way, size), {top} = G;
  f.unseen = true; const {at, rise} = watch(f, nows, size), all: Stand[] = [], go: Record<Side, Step[]> = {L: [], R: []};
  for (const q of SIDES) {
    const stands = standing(at[q], nows, G); all.push(...stands);
    stands.forEach((A, j) => { const B = stands[j + 1]; for (let i = A.from; i <= A.to; i++) go[q][i] = {x: A.x, z: A.z, d: A.d, h: top(A.d), less: 1, free: 0}; if (B) swing(at[q], A, B, G, size).slice(1, -1).forEach((s, i) => { go[q][A.to + 1 + i] = s; }); });
  }
  all.sort((a, b) => a.from - b.from); const base = carried(all, nows, G), under = nows.map((_, i) => top((all.filter(s => s.from <= i).pop() || all[0]).d));
  /* the road itself, seen from the figure, there where a foot is */
  const low = (q: Side, i: number) => way.floor(go[q][i].d) - way.floor(nows[i].d) - base[i];
  const foot = (q: Side, i: number, yaw: number): Foot => { const s = Math.sin(yaw * RAD), c = Math.cos(yaw * RAD), g = go[q][i], p = at[q][i], x = (g.x - p.x) / size, z = (g.z - p.z) / size; return {x: x * c - z * s, z: x * s + z * c, ground: (g.h + low(q, i)) / size, less: g.less, free: g.free}; };
  /* Short steps carry the hips higher. Where a foot has far to the ground they come down, softly and in good time, and a little more under a foot that steps down */
  const w = nows.some(now => now.mv === "run") ? 5 : 7, higher = near(near(rise, 9, mean), 9, mean), land = nows.map((_, i) => all.some((s, j) => j && top(s.d) < top(all[j - 1].d) && i >= s.from - 2 && i < s.from + 5) ? SOFT : 0);
  const most = nows.map((now, i) => { put(f, now, {feet: {L: foot("L", i, now.yaw), R: foot("R", i, now.yaw)}, lift: 0}); return base[i] - Math.max(-higher[i], f.asks.down + land[i]) * size; }), lift = near(near(most, w, least), w, mean).map((x, i) => (x - base[i]) / size); f.unseen = false;
  return (t, yaw) => {
    const x = held(t * FPS, 0, n), i = Math.min(Math.floor(x), n - 1), u = x - i, near = u < .5 ? i : i + 1, up = mix(base[i], base[i + 1], u), both = (q: Side) => { const a = foot(q, i, yaw), b = foot(q, i + 1, yaw); for (const k in a) a[k as keyof Foot] = mix(a[k as keyof Foot], b[k as keyof Foot], u); return a; };
    const below = (q: Side) => top(go[q][near].d) + mix(low(q, i), low(q, i + 1), u);
    return {feet: {L: both("L"), R: both("R")}, lift: mix(lift[i], lift[i + 1], u), base: up, below: {L: below("L"), R: below("R"), body: under[near] - up}};
  };
}
