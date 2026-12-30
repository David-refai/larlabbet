/* The pupil's own figure alive on the climbing islands: a small 3D picture of it goes along the road (journey.ts says where it is and what it does), and ready pictures of it stand at a station, and
   jump there now and then, before and after. Both are drawn here with the same camera, light, stance and shadow, so that nobody sees one take over from the other. */
import * as THREE from "three";
import {Figure3, need, packed, pause, stage, studio, warm, type Data} from "./figure";
import {footing, put, type Footing} from "./footing";
import {CLIMB, ground} from "./ground";
import {ABOVE, journey, still, type Now, type Road} from "./journey";
import type {Look3} from "./look";
import type {Shot} from "./trip";

/* what is seen (metres of the figure): how wide and how high, and how far above the lower edge the middle of the feet is. HIGH = the ready pictures, as large as the ones for the other islands; ROOM = the moving one, with space for swinging arms, a leap and a hat */
type Frame = {wide: number; tall: number; foot: number};
const CELL = {w: 162, h: 259}, HIGH: Frame = {wide: 2.22 * CELL.w / CELL.h, tall: 2.22, foot: .20}, ROOM: Frame = {wide: 2.3, tall: 2.7, foot: .55};
/* seen from very far away, so that the figure is as large in front as at the back of the road and its steps are as long as they look */
const RAD = Math.PI / 180, SIN = Math.sin(ABOVE * RAD), COS = Math.cos(ABOVE * RAD), FAR = 40;
function camera({wide, tall, foot}: Frame) {
  const c = new THREE.PerspectiveCamera(2 * Math.atan(tall / 2 / FAR) / RAD, wide / tall, FAR - 4, FAR + 4), up = tall / 2 - foot, mid = new THREE.Vector3(0, up * COS, -up * SIN); c.position.set(0, FAR * SIN, FAR * COS).add(mid); c.lookAt(mid); return c;
}
/* the ready pictures, in one row: the jump on the spot that trip.ts has for the other islands too. The first one is the figure as it stands when a walk begins and when it has ended */
export async function shootHigh(d: Data, l: Look3, hop: Pick<Shot, "t" | "w">[]): Promise<string> {
  const s = ground(CLIMB, true), cam = camera(HIGH), {w, h} = CELL, c = document.createElement("canvas"); c.width = w * hop.length; c.height = h; const g = c.getContext("2d")!; g.imageSmoothingQuality = "high";
  for (const [i, shot] of hop.entries()) {
    /* other pictures may be taken in the same booth meanwhile, so it is set up anew for each one */
    await pause(); const {st, f} = await stage(d, l), now: Now = {...still(), mv: "hop", t: shot.t, w: shot.w}; st.r.setSize(w * 2, h * 2, false); st.s.add(s.all); put(f, now); s.lay(st, f, f.gait.size); st.r.render(st.s, cam); s.all.removeFromParent(); f.root.rotation.set(0, 0, 0);
    g.drawImage(st.r.domElement, i * w, 0, w, h);
  }
  s.dispose(); return packed(c);
}

/* ---------- the moving one ---------- */
/* it is kept for a while after a walk, because the next lesson may be a short one. Drawn at twice the size where the screen is coarse, so that thin hair stays smooth */
type Stage = {st: ReturnType<typeof studio>; f: Figure3; s: ReturnType<typeof ground>; cam: THREE.PerspectiveCamera; el: HTMLCanvasElement; look: string; walk: number};
let mine: Stage | null = null, rest = 0;
const away = () => { if (!mine) return; mine.el.remove(); mine.f.dispose(); mine.s.dispose(); mine.st.dispose(); mine.st.r.forceContextLoss(); mine = null; };
/* everything that takes time: the pieces, the figure, the programs of the graphics card */
export async function ready(d: Data, l: Look3): Promise<Stage> {
  const look = JSON.stringify(l); clearTimeout(rest); await need(d, l);
  if (!mine) { const el = document.createElement("canvas"), st = studio(el, 8, 8), f = new Figure3(d), s = ground(CLIMB, true); el.className = "figwalk"; st.s.add(f.root, s.all); mine = {st, f, s, cam: camera(ROOM), el, look: "", walk: 0}; }
  const m = mine; if (m.look !== look) { m.f.wear(l); m.look = look; await warm(m.st); } rested(90); return m;
}
const rested = (secs: number) => { clearTimeout(rest); rest = window.setTimeout(away, secs * 1000); };
/* one picture of the way: the figure as it is at that moment, and the canvas where it is on the road */
export function paint(m: Stage, now: Now, metre: number, on?: Footing) {
  put(m.f, now, on); m.s.lay(m.st, m.f, m.f.gait.size, on?.below); m.st.r.render(m.st.s, m.cam); const k = m.st.r.getPixelRatio(), w = m.el.width / k, h = m.el.height / k;
  m.el.style.transform = `translate3d(${(now.x - w / 2).toFixed(2)}px, ${(now.y - h * (1 - ROOM.foot / ROOM.tall) - (on?.base || 0) * COS * metre).toFixed(2)}px, 0)`;
}
/* The walk. `begun` is called when the canvas shows the figure standing where the road begins, so that the still picture can go away; `moved` for every picture, with how much of the time has gone (0 .. 1), so that the page can go along.
   It settles when the figure stands at the end, and the canvas stays two more pictures, until the still one is there. A new walk takes the figure from one that isn't done */
export type Along = {begun?: () => void; moved?: (part: number) => void};
export async function walkOn(d: Data, l: Look3, into: HTMLElement, road: Omit<Road, "size" | "stride">, {begun, moved}: Along = {}): Promise<void> {
  const m = await ready(d, l), {metre} = road, w = Math.round(ROOM.wide * metre), h = Math.round(ROOM.tall * metre), mine = ++m.walk; clearTimeout(rest);
  const way = journey({...road, ...m.f.gait}), feet = footing(m.f, way), show = (t: number) => { const now = way.at(t); paint(m, now, metre, feet(t, now.yaw)); moved?.(t / way.secs); }, next = () => new Promise<number>(r => requestAnimationFrame(r)), on = () => m.walk === mine && m.el.isConnected;
  m.st.r.setPixelRatio(Math.min(3, Math.max(2, devicePixelRatio))); m.st.r.setSize(w, h, false); Object.assign(m.el.style, {position: "absolute", left: "0", top: "0", width: w + "px", height: h + "px", pointerEvents: "none"});
  show(0); into.append(m.el); begun?.();
  /* a picture that comes late does not make the figure jump: then its time goes slower */
  let t = 0, last = await next(); while (t < way.secs && on()) { const now = await next(); if (!on()) break; t = Math.min(way.secs, t + Math.min(.05, (now - last) / 1000)); last = now; show(t); }
  if (m.walk === mine) next().then(next).then(() => { if (m.walk === mine) { m.el.remove(); rested(30); } });
}
