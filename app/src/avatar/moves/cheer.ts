/* jumping for joy with both arms up (when the figure is saved) */
import type {Rig} from "./rig";

export function cheer(r: Rig, t: number) {
  const {b, rx, arm} = r, S = Math.sin, j = Math.abs(S(t * 5)); b.hips.position.y += j * .11;
  for (const q of ["L", "R"] as const) { const s = q === "L" ? 1 : -1; arm(q, -.10, 1.02 + S(t * 10) * .10); rx("shoulder" + q, 0, 0, s * .16); b["fore" + q].rotation.set(-.10, 0, s * (1.30 + S(t * 10) * .14)); rx("hand" + q, 0, s * -.5, s * .38); rx("shin" + q, .1 + j * .5); rx("leg" + q, -j * .28); rx("foot" + q, j * .4); }
  rx("head", -.10);
}
