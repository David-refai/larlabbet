/* The pupil's own figure, for the rest of the app: their saved look, and ready pictures of it.
   The 3D code (three.js) and the meshes are only loaded when a picture or the design page needs them. The pictures are
   kept on the device per look, so the islands can show the figure at once and without 3D.
   In the claude.ai artifact build (VITE_WITH3D=0) and where WebGL is missing the design page is hidden. */
import {S, save} from "../legacy/core.js";
import {want3D} from "../explorer/webgl";
import {bytes} from "../packs";
import {READY, clean, type Look3, type Turn} from "./look";
import type {Data} from "./figure";
import {ACROSS, CELLS, COLS, DOWN, shots} from "./trip";
import type {Road} from "./journey";
import type {Along} from "./walker";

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
const file = (name: string, mark: string | number) => bytes(`body/avatar/${name}.bin?${mark}`);
let data: Promise<Data> | null = null;
export function meshes(): Promise<Data> {
  if (!data) { data = (async () => { const [e, b] = await Promise.all([engine(), file("index", VER)]); return e.unpack(b, file); })(); data.catch(() => { data = null; }); }
  return data;
}

/* ---------- pictures of a look ---------- */
/* face: a square portrait; body: standing, feet on the lower edge; moves: the sheet with every picture of it that moves (trip.ts), drawn for running across the screen or down a phone (`to`); high: the ones for a climbing island */
export type Pics = {face: string; body: string; moves?: {to: number; src: string}; high?: string};
const bare = ({face, body}: Pics): Pics => ({face, body});
const facing = () => document.documentElement.clientWidth < 632 ? DOWN : ACROSS; /* the islands lie in a zigzag down the page on a narrow screen (path.tsx) */
const KEY = "horisont-figpics", VER = 43, KEEP = 4;
type Saved = {k: string; p: Pics}[];
/* DRAWN goes up when the same figure is drawn in another way, so that pictures kept on a device are drawn again (1: with its shadow on the ground) */
const DRAWN = 1, keyOf = (l: Look3) => VER + "." + CELLS + "." + DRAWN + JSON.stringify(clean(l));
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
      /* the pupil's picked selfie is the portrait (selfie.ts) */
      if (l.selfie) { const s = await (await import("./selfie")).selfieFace(d, l); if (s) p.face = s; }
      mem.set(k, p);
      try { localStorage.setItem(KEY, JSON.stringify([{k, p}, ...stored().filter(x => x.k !== k).map(x => ({k: x.k, p: bare(x.p)}))].slice(0, KEEP))); } catch { /* full: the pictures are made again next time */ }
      return p;
    })();
    busy.set(k, b); b.catch(() => {}).finally(() => busy.delete(k));
  }
  return b;
}
/* Pictures of the figure that moves, for the islands: `moves` for the path of islands, `high` for a climbing island. They are drawn after the others and on their own, so the islands and "Klar" never wait for them.
   Only the newest look keeps them on the device (they are the biggest pictures, and the storage is small on some phones) */
const later = new Map<string, Promise<string>>();
function after(l: Look3, what: string, have: string | undefined, draw: (d: Data, p: Pics) => Promise<string>): Promise<string> {
  const k = keyOf(l), id = what + k; if (have) return Promise.resolve(have);
  let b = later.get(id);
  if (!b) {
    b = (async () => {
      const p = await pics(l), src = await draw(await meshes(), p);
      try { localStorage.setItem(KEY, JSON.stringify(stored().map(x => x.k === k ? {k, p} : {k: x.k, p: bare(x.p)}))); } catch { /* full: drawn again next time */ }
      return src;
    })();
    later.set(id, b); b.catch(() => {}).finally(() => later.delete(id));
  }
  return b;
}
export const movesNow = (l: Look3 | null) => { const m = picsNow(l)?.moves; return m && m.to === facing() ? m.src : undefined; };
export function moves(l: Look3) { const to = facing(); return after(l, "moves" + to, movesNow(l), async (d, p) => { const src = await (await engine()).shootMoves(d, l, shots(to), COLS); p.moves = {to, src}; return src; }); }

/* ---------- on the climbing islands ---------- */
const walker = () => WITH3D ? import("./walker") : Promise.reject(new Error("no 3D"));
/* the figure at a station: the first row of `moves`, where it stands and jumps, but seen a little from above and with its shadow. Each picture is 2.22 m from top to bottom, and the middle of the feet lies .20 m above the lower edge. A walk begins and ends with the first one */
export const highNow = (l: Look3 | null) => picsNow(l)?.high;
export const high = (l: Look3) => after(l, "high", highNow(l), async (d, p) => p.high = await (await walker()).shootHigh(d, l, shots(ACROSS).slice(0, COLS)));
/* gets the 3D figure ready for a walk, so that it can begin at once: when the pupil opens an island, or while a lesson ends */
export async function readyToWalk(l = myLook()) { if (!l || !can3D()) throw new Error("no 3D"); const [w, d] = await Promise.all([walker(), meshes()]); await w.ready(d, l); return w; }
/* The pupil's own figure walks or runs along a road, live in 3D. into = the layer of the scene that it goes in (positioned); the road is in px in that layer (journey.ts).
   `begun` is called when it is there, standing where the still picture stood, so that that one can be hidden, and `moved` for every picture, with how much of the time has gone (0 .. 1), so that the page can go along.
   Settles when it stands at the end: show the still picture there then. Fails when there is no 3D here, or when it isn't ready in time: then the still picture goes to the end by itself */
const LATE = 8;
export async function walk(into: HTMLElement, road: Omit<Road, "size" | "stride">, along?: Along): Promise<void> {
  const l = myLook(), w = await Promise.race([readyToWalk(l), new Promise<never>((_, no) => setTimeout(() => no(new Error("too late")), LATE * 1000))]);
  return w.walkOn(await meshes(), l!, into, road, along);
}
