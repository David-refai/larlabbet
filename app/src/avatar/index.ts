/* The pupil's own figure, for the rest of the app: their saved look, and ready pictures of it.
   The 3D code (three.js) and the meshes are only loaded when a picture or the design page needs them. The pictures are
   kept on the device per look, so the islands can show the figure at once and without 3D.
   In the claude.ai artifact build (VITE_WITH3D=0) and where WebGL is missing the design page is hidden. */
import {S, save} from "../legacy/core.js";
import {want3D} from "../explorer/webgl";
import {READY, clean, type Look3} from "./look";
import type {Data} from "./figure";

export const MINE = "fig3d"; // the value of S.hz.avatar when the pupil uses their own figure
const WITH3D = import.meta.env.VITE_WITH3D !== "0";
export const can3D = () => WITH3D && /^http/.test(location.protocol) && typeof DecompressionStream !== "undefined" && want3D();
export const engine = () => WITH3D ? import("./figure") : Promise.reject(new Error("no 3D"));

/* girl or boy counts in grades 7-9 only, and is saved only there: a pupil who comes up to grade 7 with a figure is asked once */
export const myLook = (): Look3 | null => { if (!S.hz || !S.hz.fig) return null; const l = clean(S.hz.fig); return S.grade < 7 ? {...l, kind: ""} : l; };
export const asked = () => !!(S.hz && S.hz.fig) && S.hz.fig.kind !== undefined;
export const usesMine = () => !!(S.hz && S.hz.avatar === MINE && S.hz.fig);
export function saveLook(l: Partial<Look3>) { S.hz = Object.assign({}, S.hz, {fig: l, avatar: MINE}); save(); }
export const firstLook = (): Look3 => ({...READY[0]});

/* every piece of the figure is a file of its own in body/avatar/ (tools/avatar/pack.py), and only what is worn or shown is fetched. The mark changes with what is in the file, so that a device never mixes two versions */
const file = async (name: string, mark: string | number) => { const r = await fetch(`body/avatar/${name}.bin?${mark}`); if (!r.ok) throw new Error(`${name}.bin ${r.status}`); return r.arrayBuffer(); };
let data: Promise<Data> | null = null;
export function meshes(): Promise<Data> {
  if (!data) { data = (async () => { const [e, b] = await Promise.all([engine(), file("index", VER)]); return e.unpack(b, file); })(); data.catch(() => { data = null; }); }
  return data;
}

/* ---------- pictures of a look ---------- */
/* face: a square portrait; body: standing, feet on the lower edge; walk: a strip of WALK frames, running to the right */
export type Pics = {face: string; body: string; walk: string; hop?: string};
/* the strip of one hop (moves/clips/hop.ts) for the figure that stands on an island: when each picture is taken (s). More of them while it flies. `kjump` in kids.css shows them with the same times */
export const HOP_AT = Array.from({length: 22}, (_, i) => i < 7 ? .12 * i : i < 17 ? .84 + .075 * (i - 7) : 1.59 + .15 * (i - 17)), HOP = HOP_AT.length;
/* pictures of one round of running (two steps), and how long it lasts (ms; moves/clips/run.ts) */
export const WALK = 16, STRIDE = 733;
const KEY = "horisont-figpics", VER = 30, KEEP = 4;
type Saved = {k: string; p: Pics}[];
const keyOf = (l: Look3) => VER + "." + WALK + "." + HOP + JSON.stringify(clean(l));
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
      const [e, d] = await Promise.all([engine(), meshes()]), p = await e.shoot(d, l, WALK);
      mem.set(k, p);
      try { localStorage.setItem(KEY, JSON.stringify([{k, p}, ...stored().filter(x => x.k !== k).map(x => ({k: x.k, p: {...x.p, hop: undefined}}))].slice(0, KEEP))); } catch { /* full: the pictures are made again next time */ }
      return p;
    })();
    busy.set(k, b); b.catch(() => {}).finally(() => busy.delete(k));
  }
  return b;
}
/* the hop is drawn after the other pictures and on its own, so the islands and "Klar" never wait for it. Only the newest look keeps it
   on the device (it is the biggest picture, and the storage is small on some phones) */
const hopping = new Map<string, Promise<string>>();
export function hop(l: Look3): Promise<string> {
  const k = keyOf(l), have = picsNow(l)?.hop; if (have) return Promise.resolve(have);
  let b = hopping.get(k);
  if (!b) {
    b = (async () => {
      const p = await pics(l), [e, d] = await Promise.all([engine(), meshes()]), strip = await e.shootHop(d, l, HOP_AT); p.hop = strip;
      try { const all = stored(); localStorage.setItem(KEY, JSON.stringify(all.map(x => x.k === k ? {k, p} : {k: x.k, p: {...x.p, hop: undefined}}))); } catch { /* full: drawn again next time */ }
      return strip;
    })();
    hopping.set(k, b); b.catch(() => {}).finally(() => hopping.delete(k));
  }
  return b;
}
