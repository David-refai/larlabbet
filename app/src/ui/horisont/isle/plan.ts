/* How the inside of an island is put together from ready-made pieces of ground (pieces.json, drawn by tools/blender/isle).
   The road climbs from the gate at the bottom, back and forth in rows, up a ramp to the next terrace, to the grade's own building on top.
   How many rows a subject gets depends only on its lessons, so a new lesson never needs a new picture.
   Everything here is in units: a unit is one metre of ground across the screen; `u` is metres up the screen (the ground is seen from 38 degrees above, without perspective). No React in here. */
import data from "./pieces.json";

export type Pt = {x: number; u: number};
/* a point of the road. up = how much of its `u` is height: that grows on the ramps, the rest of the road is level */
export type Way = Pt & {up: number};
type Piece = {lo: number; hi: number; own?: number; row?: number; out?: number; up?: number; fall?: number[]; pond?: number[]; pool?: number[]; ramp?: number[][]; road?: number[][]; english?: number[]; gate?: number[]};
type Kit = {X: number[]; TX: number; HW: number; CW: number; DY: number};
type Isle = {w: Record<string, Piece>; n: Record<string, Piece>; sprites: Record<string, number[]>; solid?: Record<string, number[]>};
const ISLE = data.isles as unknown as Record<string, Isle>;
/* are the pictures of a grade's island made? */
export const drawn = (grade: number) => !!ISLE[grade];
export const kit = (phone: boolean) => (data.kits as unknown as Record<string, Kit>)[phone ? "n" : "w"];
/* a picture that stands on the ground: [foot x, foot y, width, height] in units, and where it lies. What an island does not have of its own is shared by all (body/isle, listed under 7: the stations, the cup, the telephone box) */
export const sprite = (grade: number, n: string) => { const own = ISLE[grade]?.sprites[n], s = own || ISLE[7].sprites[n]; return s && {at: s, src: `body/isle${own && (grade !== 7 || own[4]) ? grade : ""}/${n}.webp`}; };

/* the thing itself in its picture, without the shadow, from its foot: [left, up, right, down] in units */
export const solid = (grade: number, n: string) => ISLE[grade]?.solid?.[n] || (ISLE[grade]?.sprites[n] ? undefined : ISLE[7].solid?.[n]);

/* a part of a subject: its stops lie together and start on a row of their own. `marks` are the big things that stand beside its rows, `small` the ones in the grass below a row: one for each row from the first, or by the number of the lesson they belong to */
export type Marks = string[] | Record<number, string>;
export type Chap = {id: string; title: string; marks: Marks; small: string[]; stops: string[]; long?: string[]}; // long: the stops whose names need three lines under a station on a phone
export type Terrace = {id: string; ground: string; chaps: Chap[]};
export type Spot = Pt & {key: string; way: number; out: number}; // way: how far along the road it lies (m). out: on a phone, two in a row: the side where its name has room
export type Thing = Pt & {name: string; size: number; key: string; mark?: "big" | "small"}; // mark: a landmark, which nothing may cover (settle.ts)
export type Ground = {src: string; x: number; u: number; w: number; h: number; z: number};
export type Fall = {x: number; w: number; top: number; low: number};
export type Plan = {top: number; low: number; half: number; edge: number; ground: Ground[]; spots: Spot[]; things: Thing[]; falls: Fall[]; road: Way[]; far: number[];
  signs: (Pt & {chap: string; side: number})[]; plates: (Pt & {terrace: string})[]; from: Record<string, number>};

/* the road's surface lies .18 m over the level a piece is measured from, the grass .10 m: what stands on them is moved up the screen as much */
const ROAD = .142, GRASS = .079;
const wave = (k: Kit, x: number) => { const P = k.X[1] - k.X[0], w = Math.max(0, Math.min(1, (Math.abs(k.X[0]) + .62 - Math.abs(x)) / .55)); return .17 * .6157 * Math.cos(Math.PI * (x - k.X[1]) / P) * w * w * (3 - 2 * w); };
/* n stops in as few rows as possible, the rows as even as possible. The longer ones come first, but not beside the pond of a terrace's first row */
const rowsOf = (n: number, per: number, pond: boolean): number[] => { if (pond && per === 3 && n > 2) return [2, ...rowsOf(n - 2, per, false)]; /* a phone has room for two beside the pond */ const r = Math.ceil(n / per), skip = pond && r > 1 ? 1 : 0; return Array.from({length: r}, (_, i) => Math.floor(n / r) + ((i - skip + r) % r < n % r ? 1 : 0)); };
/* always the same "random" numbers, so that a flower never moves */
const dice = (seed: number) => () => { seed = (seed * 16807 + 11) % 2147483647; return (seed & 0xffff) / 0xffff; };
/* the road with round corners (1.5 m on the ground, so flatter on the screen). Two corners that are close share the way between them, so that the road never runs back on itself */
function round(P: Way[], r = 1.5) {
  const len = (p: Pt, q: Pt) => Math.hypot(p.x - q.x, (p.u - q.u) / .6157) || 1, L = P.slice(1).map((q, i) => len(P[i], q));
  const D = P.map((b, i) => { const a = P[i - 1], c = P[i + 1]; if (!a || !c) return 0; const bend = ((b.x - a.x) * (c.x - b.x) + (b.u - a.u) * (c.u - b.u) / .379) / L[i - 1] / L[i]; return bend > .85 ? .35 : r; }); // .85: only a slight bend, as where a ramp begins
  const d = D.map((v, i) => i && i < P.length - 1 ? v * Math.min(1, L[i - 1] * .98 / (D[i - 1] + v), L[i] * .98 / (v + D[i + 1])) : 0), out: Way[] = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const b = P[i], part = (q: Way, k: number): Way => ({x: b.x + (q.x - b.x) * k, u: b.u + (q.u - b.u) * k, up: b.up + (q.up - b.up) * k}), s = part(P[i - 1], d[i] / L[i - 1]), e = part(P[i + 1], d[i] / L[i]);
    for (let j = 0; j < 7; j++) { const t = j / 6, on = (n: keyof Way) => (1 - t) ** 2 * s[n] + 2 * t * (1 - t) * b[n] + t * t * e[n]; out.push({x: on("x"), u: on("u"), up: on("up")}); }
  }
  out.push(P[P.length - 1]); return out;
}

export function plan(terraces: Terrace[], goals: string[], phone: boolean, grade = 7): Plan {
  const k = kit(phone), pieces = ISLE[grade][phone ? "n" : "w"], per = k.X.length, P = k.X[1] - k.X[0], name = phone ? "n-" : "w-";
  const ground: Ground[] = [], things: Thing[] = [], falls: Fall[] = [], signs: Plan["signs"] = [], plates: Plan["plates"] = [], from: Record<string, number> = {};
  const line: Way[] = [], at: {key: string; i: number; out: number}[] = [];
  let z = 0, u = 0, up = 0, exit = -1; // the seam we stand at, how much of its `u` is height, and the side where the road crosses it. A lower piece lies over a higher one, so z goes down
  const put = (n: string, u0: number) => { const p = pieces[n]; ground.push({src: `body/isle${p.own ? grade : ""}/${name}${n}.webp`, x: -k.CW, u: u0 + p.hi, w: 2 * k.CW, h: p.hi - p.lo, z: z--}); return p; };
  const thing = (n: string, x: number, u0: number, size = 1, mark?: Thing["mark"]) => things.push({name: n, x, u: u0 + GRASS, size, key: `${n}@${things.length}`, mark});
  const g = put("gate", 0); g.road!.forEach(([x, v]) => line.push({x, u: v, up})); thing("gate", 0, g.gate![1], phone ? .92 : 1); thing("booth", g.english![0] - .3, .95, phone ? .85 : 1);
  thing("tree-1", -k.HW + 1.75, .95, phone ? .7 : .85); u = g.out!;
  /* one row: its stations in the direction of the road, and the points of the road */
  const row = (c: number, dir: number, keys: string[], aside = 0) => {
    line.push({x: -dir * k.TX, u: c, up});
    keys.forEach((key, i) => { const x = dir * (i - (keys.length - 1) / 2) * P + aside; at.push({key, i: line.length, out: phone && keys.length === 2 ? Math.sign(x - aside) : 0}); line.push({x, u: c + wave(k, x), up}); });
    line.push({x: dir * k.TX, u: c, up});
  };
  const seam = (n: string, u0: number) => { const s = put(n, u0), [, on, foot, head, off] = s.ramp!, rise = head[1] - foot[1]; [on, foot, head, off].forEach(([x, v], i) => line.push({x, u: u0 + v, up: up + (i > 1 ? rise : 0)})); up += rise; falls.push({x: s.fall![0], w: s.fall![1], top: u0 + s.fall![2], low: u0 + s.fall![3]}); thing("ducks", s.pond![0] + .1, u0 + s.pond![1] - .1, .8); return s; };

  let before = "grass"; // the ground of the terrace below
  terraces.forEach((t, ti) => {
    const s = -exit, side = (d: number) => d > 0 ? "r" : "l", rnd = dice(ti * 97 + 13); from[t.id] = line.length;
    const u0 = u, st = seam(`step-${t.ground}-${side(s)}`, u0); put("back-" + before, u0); before = t.ground;
    plates.push({terrace: t.id, x: s * (k.TX - (phone ? .85 : 1.05)), u: u0 + .62});
    let c = u0 + st.row!, dir = -s, first = true, left: string[] = []; // left: what found no place beside the first row, where the ramp comes up, waits for a free one
    t.chaps.forEach(ch => { const wait: string[] = []; (phone && !first && ch.stops.length > 2 && ch.stops.slice(0, 3).some(x => ch.long?.includes(x)) ? [2, ...rowsOf(ch.stops.length - 2, per, false)] : rowsOf(ch.stops.length, per, first)).forEach((n, ri, all) => {
      const at0 = all.slice(0, ri).reduce((a, b) => a + b, 0), keys = ch.stops.slice(at0, at0 + n), marks = ch.marks;
      if (!Array.isArray(marks)) keys.forEach((_, i) => { const m = marks[at0 + i + 1]; if (m) wait.push(m); }); // the first of them stands big beside the row, the next one small in the grass
      if (!first) { c += k.DY; dir = -dir; put(`row-${t.ground}-${side(dir)}`, c); }
      row(c, dir, keys, first && phone ? s * .5 : 0);
      const enter = -dir, sign = ri === 0 && !!ch.title;
      /* the sign of a chapter hangs under its first row: on the first terrace row where the road comes in, else on the other side, because the test of the chapter before stands there */
      const hang = first ? enter : -enter; if (sign) signs.push({chap: ch.id, x: hang * (k.TX - (first ? 1 : 1.35)), u: c - (!phone ? 1.72 : first ? 2.2 : keys.length < per ? 2 : 2.1), side: hang});
      if (!first) {
        /* the gap below this row: the road turns on the side it comes in from, the other side is free for something big */
        const free = -enter, low = c - k.DY, mk = Array.isArray(marks) ? marks[ri] : wait.shift() || left.shift(), little = Array.isArray(marks) ? ch.small[ri] : wait.shift() || left.shift();
        if (mk) thing(mk, free * (k.TX + (phone ? keys.length < per ? -.1 : .3 : keys.length < per ? -.55 : .12)) + (free < 0 ? .3 : 0), low + (phone ? 1.05 : 1.15), phone ? keys.length < per ? .74 : .58 : keys.length < per ? .92 : .82, "big");
        else { thing(`tree-${Math.floor(rnd() * 4)}`, phone ? free * (k.TX + .25) : free < 0 ? .7 - k.TX : k.TX + .35, low + (phone ? 1.1 : 1.35), phone ? .66 : .82); thing(`bush-${Math.floor(rnd() * 6)}`, free < 0 ? 2 - k.TX : k.TX - .6, low + .95, .8); }
        const spots = (phone ? [-1.45, 1.45] : [-2.7, 0, 2.7]).filter(x => !sign || x * enter > (phone ? 1 : 2));
        spots.forEach((x, i) => { const sm = i ? "" : little, q = rnd();
          if (sm) thing(sm, x, low + .62, .46, "small"); else thing(q < .45 ? `bush-${Math.floor(rnd() * 6)}` : q < .8 ? `fl-${Math.floor(rnd() * 3)}` : `rock-${Math.floor(rnd() * 2)}`, x + (rnd() - .5) * .5, low + .85 + rnd() * .3, .75 + rnd() * .25); });
        thing(`fl-${Math.floor(rnd() * 3)}`, enter * (k.TX - 1.35), low + 1.2, .7);
      }
      first = false;
    }); left.push(...wait); });
    u = c + k.DY / 2; exit = dir;
  });

  const s = -exit, T = seam(`top-${s > 0 ? "r" : "l"}`, u); put("back-" + before, u); from.top = line.length; row(u + T.row!, -s, goals, phone ? s * .5 : 0); line.pop();
  line.forEach(q => { q.u += ROAD; }); const road = round(line), far = [0]; for (let i = 1; i < road.length; i++) far.push(far[i - 1] + Math.hypot(road[i].x - road[i - 1].x, (road[i].u - road[i - 1].u) / .6157));
  const spots = at.map(a => { const p = line[a.i]; let b = 0, d = 1e9; road.forEach((q, i) => { const e = Math.hypot(q.x - p.x, q.u - p.u); if (e < d) { d = e; b = i; } }); return {key: a.key, ...p, way: far[b], out: a.out}; });
  return {top: u + T.hi, low: g.lo, half: k.CW, edge: k.HW, ground, spots, things, falls, road, far, signs, plates, from};
}
/* where the figure begins its walk to a station: on the one where it stood last, or, if that is far off, on the farthest one that is at most `most` metres from the goal. With nowhere to come from it is the goal itself */
export function begins(p: Plan, from: string | undefined, to: string, most = 18): string {
  const a = p.spots.find(s => s.key === from), e = p.spots.find(s => s.key === to); if (!a || !e || a === e) return to;
  const side = Math.sign(a.way - e.way), on = p.spots.filter(s => (s.way - e.way) * side > 0 && (a.way - s.way) * side >= 0).sort((s, t) => (t.way - s.way) * side);
  return (on.find(s => Math.abs(s.way - e.way) <= most) || on[on.length - 1]).key;
}
/* the way from one station to another: the road, from the middle of the one to the middle of the other, and the stations that lie on it, the first and the last one too */
export function between(p: Plan, from: string, to: string): {road: Way[]; spots: Spot[]} {
  const a = p.spots.find(s => s.key === from), e = p.spots.find(s => s.key === to); if (!a || !e || a === e) return {road: [], spots: []};
  const lo = Math.min(a.way, e.way), hi = Math.max(a.way, e.way), road = p.road.filter((_, i) => p.far[i] >= lo && p.far[i] <= hi), spots = p.spots.filter(s => s.way >= lo && s.way <= hi);
  if (e.way < a.way) { road.reverse(); spots.reverse(); }
  const n = road.length - 1; road[0] = {...road[0], x: a.x, u: a.u}; road[n] = {...road[n], x: e.x, u: e.u}; return {road, spots};
}
