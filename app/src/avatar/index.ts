/* The pupil's own figure, for the rest of the app: their saved look, and ready pictures of it.
   The 3D code (three.js) and the meshes are only loaded when a picture or the design page needs them. The pictures are
   kept on the device per look, so the islands can show the figure at once and without 3D.
   In the claude.ai artifact build (VITE_WITH3D=0) and where WebGL is missing the design page is hidden. */
import {S, save} from "../legacy/core.js";
import {want3D} from "../explorer/webgl";
import {READY, clean, type Look3, type Turn} from "./look";
import type {Data} from "./figure";
import {ACROSS, CELLS, COLS, DOWN, shots} from "./trip";
import type {Pt} from "./journey";

export const MINE = "fig3d"; // the value of S.hz.avatar when the pupil uses their own figure
const WITH3D = import.meta.env.VITE_WITH3D !== "0";
export const can3D = () => WITH3D && /^http/.test(location.protocol) && typeof DecompressionStream !== "undefined" && want3D();
export const engine = () => WITH3D ? import("./figure") : Promise.reject(new Error("no 3D"));

/* girl or boy counts in grades 7-9 only, and is saved only there: a pupil who comes up to grade 7 with a figure is asked once */
export const myLook = (): Look3 | null => { if (!S.hz || !S.hz.fig) return null; const l = clean(S.hz.fig); return S.grade < 7 ? {...l, kind: ""} : l; };
export const asked = () => !!(S.hz && S.hz.fig) && S.hz.fig.kind !== undefined;
export const usesMine = () => !!(S.hz && S.hz.avatar === MINE && S.hz.fig);
/* the last change between girl and boy is saved beside the figure, so that the pupil's own choices come back when it is changed back, also on another day (turn() in look.ts) */
export const myTurn = (): Turn | null => { const t = S.hz && S.hz.turn; return t && t.was && t.got ? {was: clean(t.was), got: clean(t.got)} : null; };
export function saveLook(l: Partial<Look3>, turn: Turn | null = null) { S.hz = Object.assign({}, S.hz, {fig: l, avatar: MINE, turn: turn || undefined}); save(); }
export const firstLook = (): Look3 => ({...READY[0]});

/* every piece of the figure is a file of its own in body/avatar/ (tools/avatar/pack.py), and only what is worn or shown is fetched. The mark changes with what is in the file, so that a device never mixes two versions */
const file = async (name: string, mark: string | number) => { const r = await fetch(`body/avatar/${name}.bin?${mark}`); if (!r.ok) throw new Error(`${name}.bin ${r.status}`); return r.arrayBuffer(); };
let data: Promise<Data> | null = null;
export function meshes(): Promise<Data> {
  if (!data) { data = (async () => { const [e, b] = await Promise.all([engine(), file("index", VER)]); return e.unpack(b, file); })(); data.catch(() => { data = null; }); }
  return data;
}

/* ---------- pictures of a look ---------- */
/* face: a square portrait; body: standing, feet on the lower edge; moves: the sheet with every picture of it that moves (trip.ts), drawn for running across the screen or down a phone (`to`); high: standing on a climbing island, seen a little from above */
export type Pics = {face: string; body: string; moves?: {to: number; src: string}; high?: string};
const facing = () => document.documentElement.clientWidth < 632 ? DOWN : ACROSS; /* the islands lie in a zigzag down the page on a narrow screen (path.tsx) */
const KEY = "horisont-figpics", VER = 32, KEEP = 4;
type Saved = {k: string; p: Pics}[];
const keyOf = (l: Look3) => VER + "." + CELLS + JSON.stringify(clean(l));
const mem = new Map<string, Pics>(), busy = new Map<string, Promise<Pics>>();
function stored(): Saved { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } }
export function picsNow(l: Look3 | null): Pics | null {
  if (!l) return null;
  const k = keyOf(l), m = mem.get(k); if (m) return m;
  const s = stored().find(x => x.k === k); if (s) { mem.set(k, s.p); return s.p; }
  return null;
}
export function pics(l: Look3): Promise<Pics> {
  const have = picsNow(l), k = keyOf(l); if (have) return Promise.resolve(have);
  let b = busy.get(k);
  if (!b) {
    b = (async () => {
      if (!can3D()) throw new Error("no 3D");
      const [e, d] = await Promise.all([engine(), meshes()]), p = await e.shoot(d, l);
      mem.set(k, p);
      try { localStorage.setItem(KEY, JSON.stringify([{k, p}, ...stored().filter(x => x.k !== k).map(x => ({k: x.k, p: {...x.p, moves: undefined}}))].slice(0, KEEP))); } catch { /* full: the pictures are made again next time */ }
      return p;
    })();
    busy.set(k, b); b.catch(() => {}).finally(() => busy.delete(k));
  }
  return b;
}
/* the moving pictures are drawn after the others and on their own, so the islands and "Klar" never wait for them. Only the newest look keeps them
   on the device (they are the biggest picture, and the storage is small on some phones) */
export const movesNow = (l: Look3 | null) => { const m = picsNow(l)?.moves; return m && m.to === facing() ? m.src : undefined; };
const moving = new Map<string, Promise<string>>();
export function moves(l: Look3): Promise<string> {
  const to = facing(), k = keyOf(l), id = to + k, have = movesNow(l); if (have) return Promise.resolve(have);
  let b = moving.get(id);
  if (!b) {
    b = (async () => {
      const p = await pics(l), [e, d] = await Promise.all([engine(), meshes()]), src = await e.shootMoves(d, l, shots(to), COLS); p.moves = {to, src};
      try { const all = stored(); localStorage.setItem(KEY, JSON.stringify(all.map(x => x.k === k ? {k, p} : {k: x.k, p: {...x.p, moves: undefined}}))); } catch { /* full: drawn again next time */ }
      return src;
    })();
    moving.set(id, b); b.catch(() => {}).finally(() => moving.delete(id));
  }
  return b;
}

/* ---------- on the climbing islands ---------- */
/* the figure as it stands at a station, seen a little from above, with its shadow: 2.06 m from top to bottom like `body`, and the middle of its feet lies FOOT of that above the lower edge. A walk begins and ends with exactly this picture */
export const FOOT = .20 / 2.06, highNow = (l: Look3 | null) => picsNow(l)?.high;
const highs = new Map<string, Promise<string>>(), walker = () => WITH3D ? import("./walker") : Promise.reject(new Error("no 3D"));
export function high(l: Look3): Promise<string> {
  const k = keyOf(l), have = highNow(l); if (have) return Promise.resolve(have);
  let b = highs.get(k);
  if (!b) {
    b = (async () => {
      const p = await pics(l), [w, d] = await Promise.all([walker(), meshes()]), src = await w.shootHigh(d, l); p.high = src;
      try { localStorage.setItem(KEY, JSON.stringify(stored().map(x => x.k === k ? {k, p} : x))); } catch { /* full: drawn again next time */ }
      return src;
    })();
    highs.set(k, b); b.catch(() => {}).finally(() => highs.delete(k));
  }
  return b;
}
/* gets the 3D figure ready for a walk, so that it can begin at once: when the pupil opens an island, or while a lesson ends */
export async function readyToWalk(l = myLook()) { if (!l || !can3D()) throw new Error("no 3D"); const [w, d] = await Promise.all([walker(), meshes()]); await w.ready(d, l); return () => w; }
/* The pupil's own figure walks or runs along a road, live in 3D. into = the layer of the scene that it goes in (positioned); road = points in px in that layer, from the middle of one station to the middle of another (`up` = how much of y is height, on a slope); metre = px for a metre of the figure;
   stops = how far along the road (px) other stations lie that it passes. `begun` is called when it is there, standing where the still picture stood, so that that one can be hidden, and `moved` for every picture with the place on the road where it is (px in the layer), so that the page can go along.
   Settles when it stands at the end: show the still picture there then. Fails when there is no 3D here, or when it isn't ready in time: then the still picture goes to the end by itself */
const LATE = 8;
export async function walk(into: HTMLElement, road: Pt[], metre: number, stops: number[] = [], begun?: () => void, moved?: (x: number, y: number) => void): Promise<void> {
  const l = myLook(), w = await Promise.race([readyToWalk(l), new Promise<never>((_, no) => setTimeout(() => no(new Error("too late")), LATE * 1000))]);
  return w().walkOn(await meshes(), l!, into, {road, metre, stops}, {begun, moved});
}
