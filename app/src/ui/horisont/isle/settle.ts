/* No name and no sign may lie over a station or a landmark, and no landmark behind a station (David's island, 2026-12-24).
   How much room a name takes is known only when it stands on the page, so the plan is laid out first and settled here: the landmarks beside the road,
   then the small things in the grass, then the signs of the chapters move to the nearest place where nothing is in the way. All in the units of plan.ts. No React in here. */
import {solid, type Plan, type Thing} from "./plan";

/* what a station is on the screen, from its point: left, up, right, down; with its cup it is higher */
export type Box = {l: number; r: number; b: number; t: number};
/* names: the boxes of the names under the stations. sizes: width and height of each chapter's sign. next: the stations with a ring, which are wider. me: the station of the figure and how high and wide the figure is */
export type Seen = {names: Record<string, Box[]>; signs: Record<string, {w: number; h: number}>; cups: string[]; next: string[]; me?: {key: string; h: number; w: number}};
export type Settled = {things: Thing[]; signs: Record<string, {x: number; u: number}>};

const over = (a: Box, b: Box) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.t, b.t) - Math.max(a.b, b.b));
const boxOf = (grade: number, t: Thing): Box => { const s = solid(grade, t.name) || [-.8, 1.4, .8, 0]; return {l: t.x + s[0] * t.size, t: t.u + s[1] * t.size, r: t.x + s[2] * t.size, b: t.u + s[3] * t.size}; };
const near = (a: Box, list: Box[]) => list.filter(b => b.b < a.t + 1 && b.t > a.b - 1 && b.l < a.r + 1 && b.r > a.l - 1);
/* the place with least in the way; among equals the one nearest to where it was meant to be */
function best<T>(all: T[], box: (c: T) => Box, far: (c: T) => number, stop: Box[], pad = .02) {
  let won = all[0], least = 1e9, hit = 0;
  all.forEach(c => { const b = box(c), wide = {l: b.l - pad, r: b.r + pad, b: b.b - pad, t: b.t + pad}, h = near(wide, stop).reduce((n, s) => n + over(wide, s), 0), v = h * 60 + far(c); if (v < least) { least = v; won = c; hit = h; } });
  return {won, hit};
}
const steps = (from: number, to: number, by: number) => Array.from({length: Math.floor((to - from) / by + 1.001)}, (_, i) => from + i * by);

export function settle(p: Plan, grade: number, seen: Seen): Settled {
  const stations: Box[] = [], names = Object.values(seen.names).flat();
  p.spots.forEach(s => { const o = solid(grade, seen.cups.includes(s.key) ? "goldst" : seen.next.includes(s.key) ? "ring" : "st-blue") || [-.85, .5, .85, -.6]; stations.push({l: s.x + o[0], r: s.x + o[2], t: s.u + o[1], b: s.u + o[3]});
    if (seen.cups.includes(s.key)) { const c = solid(grade, "cup") || [-.7, 1.5, .7, 0]; stations.push({l: s.x + c[0] * .8, r: s.x + c[2] * .8, t: s.u + c[1] * .8, b: s.u + c[3] * .8}); } });
  const fixed = [...names, ...stations], things: Thing[] = [], marks: Box[] = [];
  const sign = (id: string, x: number, u: number): Box => { const z = seen.signs[id] || {w: 3, h: .5}; return {l: x - z.w / 2, r: x + z.w / 2, b: u - z.h / 2, t: u + z.h / 2}; };
  const home = (t: Plan["signs"][number]) => t.x - t.side * (seen.signs[t.chap]?.w || 3) / 2;
  /* where a chapter's sign can hang: between its first row and the row below */
  const place = (t: Plan["signs"][number], stop: Box[]) => { const w = (seen.signs[t.chap]?.w || 3) / 2, x0 = home(t), m = p.edge + .07 - w, all: {x: number; u: number}[] = [{x: x0, u: t.u}];
    steps(-m, m, .15).forEach(x => steps(-.6, .6, .05).forEach(d => all.push({x, u: t.u + d}))); return best(all, c => sign(t.chap, c.x, c.u), c => Math.abs(c.x - x0) * .12 + Math.abs(c.u - t.u) * .3, stop); };
  const first = p.signs.map(t => { const c = place(t, fixed).won; return sign(t.chap, c.x, c.u); });
  /* the figure can stand on any lesson, so nothing small lies where it would hide it */
  const figures: Box[] = p.spots.filter(s => !seen.cups.includes(s.key)).map(s => ({l: s.x - .5, r: s.x + .5, b: s.u, t: s.u + 2.1}));
  /* the big ones first: they may move a little and shrink a little; then the small ones, which are left out where there is no room */
  p.things.filter(t => t.mark === "big").forEach(t => {
    const s = Math.sign(t.x), all = [1, .92, .84, .76, .68, .6, .54].flatMap(k => steps(-.6, .75, .15).flatMap(dx => steps(-.3, .6, .1).map(du => ({...t, x: t.x + s * dx, u: t.u + du, size: t.size * k})))).filter(c => { const b = boxOf(grade, c); return b.r < p.edge + .35 && b.l > -p.edge - .35; });
    const {won} = best(all.length ? all : [t], c => boxOf(grade, c), c => Math.abs(c.x - t.x) * .3 + Math.abs(c.u - t.u) * .4 + (1 - c.size / t.size) * 3, [...fixed, ...first, ...marks]); things.push(won); marks.push(boxOf(grade, won)); });
  p.things.filter(t => t.mark === "small").forEach(t => {
    const all = [1, .88, .76].flatMap(k => steps(-p.edge + 1.6, p.edge - 1.6, .15).flatMap(x => steps(-.1, .7, .1).map(du => ({...t, x, u: t.u + du, size: t.size * k})))).filter(c => { const b = boxOf(grade, c); return b.b > t.u - .14 && b.l > -p.edge + 2.35 && b.r < p.edge - 2.35; }); // on the grass, not on the road
    if (!all.length) return; const {won, hit} = best(all, c => boxOf(grade, c), c => Math.abs(c.x - t.x) * .08 + (1 - c.size / t.size) * 1.2, [...fixed, ...figures, ...first, ...marks]); if (hit < .02) { things.push(won); marks.push(boxOf(grade, won)); } });
  /* what grows there gives way to a landmark */
  p.things.filter(t => !t.mark).forEach(t => { if (/^(bush|fl-|rock)/.test(t.name) && marks.some(m => over(m, boxOf(grade, t)) > .12)) return; things.push(t); });
  /* last the signs, which also keep off the figure where it stands now */
  const me = seen.me && p.spots.find(s => s.key === seen.me!.key), body: Box[] = me ? [{l: me.x - seen.me!.w / 2, r: me.x + seen.me!.w / 2, b: me.u, t: me.u + seen.me!.h}] : [];
  const signs: Settled["signs"] = {}, hung: Box[] = []; p.signs.forEach(t => { const c = place(t, [...fixed, ...marks, ...body, ...hung]).won; signs[t.chap] = c; hung.push(sign(t.chap, c.x, c.u)); });
  return {things, signs};
}
