import {unpack, Figure3, studio} from "../../app/src/avatar/figure";
import {START, type Look3} from "../../app/src/avatar/look";
type Shot = {look?: Partial<Look3>; mv?: "idle" | "walk" | "cheer" | "wave"; t?: number; view?: "full" | "face" | "top" | "feet"; yaw?: number};
export async function sheet(bin: string, shots: Shot[], W: number, H: number) {
  const d = await unpack(Uint8Array.from(atob(bin), c => c.charCodeAt(0)).buffer), st = studio(undefined, W, H), f = new Figure3(d); st.s.add(f.root);
  const cols = Math.min(shots.length, 5), c = document.createElement("canvas"); c.width = W * cols; c.height = H * Math.ceil(shots.length / cols); const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 0, c.height); bg.addColorStop(0, "#cfe2f7"); bg.addColorStop(1, "#f4e6e2"); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  shots.forEach((s, i) => {
    f.wear({...START, ...s.look}); f.pose(s.mv || "idle", s.t || 0); f.root.rotation.y = (s.yaw ?? 18) * Math.PI / 180;
    const face = s.view === "face", y = s.view === "feet" ? .12 : face ? 1.3 : s.view === "top" ? 1.05 : .77, dist = s.view === "feet" ? 1.5 : face ? 1.75 : s.view === "top" ? 2.9 : 4.9;
    st.cam.position.set(0, y + (face ? .03 : .25), dist); st.cam.lookAt(0, y, 0); st.r.render(st.s, st.cam);
    g.drawImage(st.r.domElement, i % cols * W, Math.floor(i / cols) * H);
  });
  return c.toDataURL("image/png");
}
