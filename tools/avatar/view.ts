import {unpack, Figure3, studio, geometry, podium, Life} from "../../app/src/avatar/figure"; export const geo = geometry;
export {START} from "../../app/src/avatar/look";
import {START, type Look3} from "../../app/src/avatar/look";
import type {Layer, Move} from "../../app/src/avatar/figure";
import {BASES, GESTURES, mood, type Part} from "../../app/src/avatar/moves"; import {play, type Clip} from "../../app/src/avatar/moves/clip"; import {AWAY, CLIPS, PLAIN} from "../../app/src/avatar/moves/gestures";
/* a clip that is not in the app yet (motion.py --json), laid over standing, or as a base move if it goes round: {"clip": "x.json", "t": 1.2} */
const raw = (c: Clip): Move => { ((c.loop ? BASES : GESTURES) as Record<string, unknown>).raw = (r: Parameters<typeof play>[0], t: number) => play(r, c, t); (CLIPS as Record<string, Clip>).raw = c; return "raw" as Move; };
type Shot = {look?: Partial<Look3>; mv?: Move; t?: number; layers?: Layer[]; you?: number; y?: number; see?: number; yaw?: number; up?: number; shut?: number; cx?: number; at?: string; clip?: Clip; face?: Partial<Record<Part, number>>; live?: boolean; plain?: number; away?: boolean};
export async function sheet(bin: string, shots: Shot[], W: number, H: number, cols: number) {
  const d = await unpack(Uint8Array.from(atob(bin), c => c.charCodeAt(0)).buffer), st = studio(undefined, W, H), f = new Figure3(d); st.s.add(f.root); (window as any).F = f; (window as any).ST = st;
  const c = document.createElement("canvas"); cols = Math.min(cols, shots.length); c.width = W * cols; c.height = H * Math.ceil(shots.length / cols); const g = c.getContext("2d")!;
  shots.forEach((s, i) => {
    if (s.away) AWAY.add("raw"); else AWAY.delete("raw"); if (s.plain) PLAIN.add("raw"); else PLAIN.delete("raw");
    f.wear({...START, ...s.look}); if (s.live) { while (!f.readyFace()); f.pose("idle", -9); f.live(st.cam.position); } else f.blink(s.shut || 0); f.pose(s.clip ? raw(s.clip) : s.mv || "idle", s.t || 0, s.layers, s.you ?? -(s.yaw ?? 18) * Math.PI / 180); f.root.rotation.y = (s.yaw ?? 18) * Math.PI / 180;
    const see = s.see || 1.8, dist = see / 2 / Math.tan(10 * Math.PI / 180); f.root.updateMatrixWorld(true); const o = s.at ? f.bones[s.at].getWorldPosition(new (f.root.position.constructor as any)()) : {x: s.cx || 0, y: s.y ?? .84, z: 0}; st.cam.aspect = W / H; st.cam.updateProjectionMatrix(); st.cam.position.set(o.x, o.y + (s.up ?? .04) * dist, o.z + dist); st.cam.lookAt(o.x, o.y, o.z); st.cam.updateMatrixWorld(); if (s.face) f.face(mood(s.face), undefined, s.plain); else if (s.live) f.live(st.cam.position, s.shut || 0); const t0 = performance.now(); st.r.render(st.s, st.cam);
    const X = i % cols * W, Y = Math.floor(i / cols) * H, bg = g.createLinearGradient(0, Y, 0, Y + H); bg.addColorStop(0, "#9cc4f5"); bg.addColorStop(.6, "#d3e4fb"); bg.addColorStop(1, "#ffe6d8"); g.fillStyle = bg; g.fillRect(X, Y, W, H); g.drawImage(st.r.domElement, X, Y);
    console.log(i, Math.round(performance.now() - t0) + " ms", JSON.stringify(st.r.info.render));
  });
  return c.toDataURL("image/png");
}
/* several figures in one picture */
export async function group(bin: string, figs: (Shot & {x: number; z?: number; foot?: number})[], W: number, H: number, o: {y: number; see: number; up?: number; r?: number; bg?: string[] | null; cx?: number}) {
  const d = await unpack(Uint8Array.from(atob(bin), c => c.charCodeAt(0)).buffer), st = studio(undefined, W, H);
  for (const s of figs) { const f = new Figure3(d); f.wear({...START, ...s.look}); f.pose(s.mv || "idle", s.t || 0); f.root.rotation.y = (s.yaw ?? 0) * Math.PI / 180; f.root.position.set(s.x, s.foot || 0, s.z || 0); st.s.add(f.root); if (o.r) { const p = podium(o.r); p.position.set(s.x, 0, s.z || 0); st.s.add(p); } }
  const c = st.key.shadow.camera; c.left = -1.5; c.right = 1.5; c.top = 1.3; c.bottom = -1.2; c.updateProjectionMatrix(); st.key.shadow.mapSize.set(2048, 2048); st.key.shadow.radius = .4;
  const dist = o.see / 2 / Math.tan(10 * Math.PI / 180), cx = o.cx || 0; st.cam.aspect = W / H; st.cam.updateProjectionMatrix(); st.cam.position.set(cx, o.y + (o.up ?? .06) * dist, dist); st.cam.lookAt(cx, o.y, 0); st.r.render(st.s, st.cam);
  const k = document.createElement("canvas"); k.width = W; k.height = H; const g = k.getContext("2d")!, bg = g.createLinearGradient(0, 0, 0, H), q = o.bg === null ? [] : o.bg || ["#8fb4fb", "#c6d8ff", "#ffe4d8"]; q.forEach((x, i) => bg.addColorStop(i / (q.length - 1), x)); if (q.length) { g.fillStyle = bg; g.fillRect(0, 0, W, H); } g.drawImage(st.r.domElement, 0, 0); return k.toDataURL("image/png");
}
/* the design page's life (blinks and gestures, moves/life.ts) filmed with a stepped clock: one picture every `step` seconds; `react` = times when the pupil changes something */
export async function film(bin: string, o: {look?: Partial<Look3>; secs: number; step: number; react?: number[]; acts?: [number, string][]; yaw?: number; frames?: boolean; base?: Move; y?: number; see?: number}, W: number, H: number, cols: number) {
  const d = await unpack(Uint8Array.from(atob(bin), c => c.charCodeAt(0)).buffer), st = studio(undefined, W, H), f = new Figure3(d); st.s.add(f.root); f.wear({...START, ...o.look});
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, life = new Life(0, rnd), yaw = o.yaw ?? 14, you = -yaw * Math.PI / 180, n = Math.round(o.secs / o.step);
  while (!f.readyFace());
  const c = document.createElement("canvas"); c.width = W * cols; c.height = H * Math.ceil(n / cols); const g = c.getContext("2d")!; g.font = "12px sans-serif";
  const out: string[] = [];
  for (let i = 0, react = [...(o.react || [])], acts = [...(o.acts || [])]; i < n; i++) {
    const t = i * o.step; while (react.length && react[0] <= t) life.react(react.shift()!); while (acts.length && acts[0][0] <= t) { const [, mv] = acts.shift()!; life.start(mv as any, t); }
    const fr = life.frame(t, you); f.pose(o.base || "idle", t, fr.layers, you); f.root.rotation.y = yaw * Math.PI / 180;
    const see = o.see || 1.2, y = o.y ?? 1.15, dist = see / 2 / Math.tan(10 * Math.PI / 180); st.cam.aspect = W / H; st.cam.updateProjectionMatrix(); st.cam.position.set(0, y + .04 * dist, dist); st.cam.lookAt(0, y, 0); f.live(st.cam.position, fr.lid, ...fr.eye); st.r.render(st.s, st.cam);
    if (o.frames) { const k = document.createElement("canvas"); k.width = W; k.height = H; const q = k.getContext("2d")!, bg = q.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#9cc4f5"); bg.addColorStop(1, "#ffe6d8"); q.fillStyle = bg; q.fillRect(0, 0, W, H); q.drawImage(st.r.domElement, 0, 0); out.push(k.toDataURL("image/jpeg", .9)); continue; }
    const X = i % cols * W, Y = Math.floor(i / cols) * H; g.fillStyle = "#cfe0fa"; g.fillRect(X, Y, W, H); g.drawImage(st.r.domElement, X, Y); g.fillStyle = "#123"; g.fillText(t.toFixed(1) + " " + fr.layers.map(l => l.mv + ":" + l.w.toFixed(1)).join(" ") + (fr.lid ? " lid" + fr.lid.toFixed(1) : ""), X + 3, Y + 13);
  }
  return o.frames ? JSON.stringify(out) : c.toDataURL("image/jpeg", .8);
}
