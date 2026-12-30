import {unpack, Figure3} from "../../app/src/avatar/figure"; import * as L from "../../app/src/avatar/look"; import {BASES, GESTURES} from "../../app/src/avatar/moves";
/* How far the upper edge of what is worn below reaches up under the hem of a top (waist.mjs). Both are measured on the moving figure, in the hips' own frame, in N parts round the body */
const N = 32, ARM = /^(arm|turn|bend|fore|roll|hand|index|grip|thumb|middle|little)/;
type Edge = number[][]; type Seen = Record<string, Record<string, (number | null)[][]> | null>;
/* the points that make the edge at rest: four in each part, the lowest or the highest */
function edge(f: any, m: any, low: boolean): Edge {
  const g = m.geometry, p = g.getAttribute("position"), ix = g.getAttribute("skinIndex"), wt = g.getAttribute("skinWeight"), at = f.rest.hips, arm = new Set(f.names.flatMap((n: string, i: number) => ARM.test(n) ? [i] : [])), out: Edge = Array.from({length: N}, () => []);
  for (const i of new Set<number>(g.index.array)) {
    let w = 0; for (let k = 0; k < 4; k++) if (arm.has(ix.array[i * 4 + k])) w += wt.getComponent(i, k);
    const x = p.getX(i) - at.x, y = p.getY(i), z = p.getZ(i) - at.z; if (w > .5 || y < .3 || y > 1.05 || Math.hypot(x, z) < .05) continue; out[Math.floor((Math.atan2(z, x) / 2 / Math.PI + 1) * N) % N].push(i);
  }
  return out.map(l => l.sort((a, b) => (low ? 1 : -1) * (p.getY(a) - p.getY(b))).slice(0, 4));
}
export const names = () => ({tops: L.TOPS.map(o => o.id), bottoms: L.BOTTOMS.map(o => o.id), moves: Object.keys({...BASES, ...GESTURES}).filter(m => m !== "idle")});
export async function measure(bin: string, tops: string[], bottoms: string[], poses: [string, number][], kinds: string[], builds: number[]) {
  const d = await unpack(Uint8Array.from(atob(bin), c => c.charCodeAt(0)).buffer), f: any = new Figure3(d), v = f.root.position.clone(), T: Seen = {}, B: Seen = {};
  const go = (low: boolean, id: string, kind: string, body: number, S: Seen) => {
    f.wear({...L.START, kind, body, top: "hoodie", bottom: "jeans", [low ? "top" : "bottom"]: id}); const n = Object.keys(f.mesh).find(q => q.startsWith(low ? "top-" : "bot-")); if (!n) { S[id] = null; return; }
    const m = f.mesh[n], e = edge(f, m, low), p = m.geometry.getAttribute("position");
    (S[id] ||= {})[kind + body] = poses.map(([mv, t]) => { f.pose(mv, t); f.root.updateMatrixWorld(true); const own = f.bones.hips.matrixWorld.clone().invert();
      return e.map(l => l.length ? l.reduce((a, i) => { v.fromBufferAttribute(p, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(own); return low ? Math.min(a, v.y) : Math.max(a, v.y); }, low ? 9 : -9) : null); });
  };
  for (const kind of kinds) for (const body of builds) { for (const t of tops) go(true, t, kind, body, T); for (const b of bottoms) go(false, b, kind, body, B); }
  return {T, B};
}
