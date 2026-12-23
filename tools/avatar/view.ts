import {unpack, Figure3, studio, geometry, podium} from "../../app/src/avatar/figure"; export const geo = geometry;
import {START, type Look3} from "../../app/src/avatar/look";
import type {Layer, Move} from "../../app/src/avatar/figure";
type Shot = {look?: Partial<Look3>; mv?: Move; t?: number; layers?: Layer[]; you?: number; y?: number; see?: number; yaw?: number; up?: number; shut?: number; cx?: number};
export async function sheet(bin: string, shots: Shot[], W: number, H: number, cols: number) {
  const d = await unpack(Uint8Array.from(atob(bin), c => c.charCodeAt(0)).buffer), st = studio(undefined, W, H), f = new Figure3(d); st.s.add(f.root); (window as any).F = f; (window as any).ST = st;
  const c = document.createElement("canvas"); cols = Math.min(cols, shots.length); c.width = W * cols; c.height = H * Math.ceil(shots.length / cols); const g = c.getContext("2d")!;
  shots.forEach((s, i) => {
    f.wear({...START, ...s.look}); f.blink(s.shut || 0); f.pose(s.mv || "idle", s.t || 0, s.layers, s.you ?? -(s.yaw ?? 18) * Math.PI / 180); f.root.rotation.y = (s.yaw ?? 18) * Math.PI / 180;
    const see = s.see || 1.8, y = s.y ?? .84, dist = see / 2 / Math.tan(10 * Math.PI / 180); st.cam.aspect = W / H; st.cam.updateProjectionMatrix(); st.cam.position.set(s.cx || 0, y + (s.up ?? .04) * dist, dist); st.cam.lookAt(s.cx || 0, y, 0); const t0 = performance.now(); st.r.render(st.s, st.cam);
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
