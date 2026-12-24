import * as THREE from "three";

/* The hand goes on into the sleeve. Under long sleeves the skin of the forearm isn't drawn, so where a cuff is wide, or ends a little above the hand, the hand looked cut off and loose.
   The last 7 cm of the forearm are drawn there after all: drawn in towards the middle of the arm, so that they never come out through a narrow cuff, and darker the deeper in they lie */
const DEEP = .07, IN = .008;
type Part = [string, number, number];
export type Wrist = {/* how many of the forearm's indices, the last ones, are the wrist */ n: number; /* the points that move, and how far */ at: number[]; way: number[]; /* the stored light with the shade of the sleeve on it */ tint: THREE.BufferAttribute};
const soft = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* puts the triangles next to the hand last among those of the forearm, once for all figures */
export function wrist(g: THREE.BufferGeometry, parts: Part[], bones: [string, string | null, number[]][]): Wrist {
  const joint = (n: string) => new THREE.Vector3(...bones.find(b => b[0] === n)![2] as [number, number, number]), elbow = joint("foreL"), along = joint("handL").sub(elbow).normalize(), u = new THREE.Vector3(0, 1, 0).cross(along).normalize(), w = along.clone().cross(u);
  const p = g.getAttribute("rest"), index = g.index!.array, v = new THREE.Vector3(), [, from, count] = parts.find(q => q[0] === "fore")!, [, a, k] = parts.find(q => q[0] === "hands")!, hand = new Set(index.subarray(a, a + k)), points = [...new Set(index.subarray(from, from + count))];
  /* where a point lies on the arm: how far down, and which way round; both arms are alike */
  const place = (i: number) => { v.set(Math.abs(p.getX(i)), p.getY(i), p.getZ(i)).sub(elbow); return [v.dot(along), Math.atan2(v.dot(w), v.dot(u))]; };
  const edge = points.filter(i => hand.has(i) && p.getX(i) > 0).map(place).sort((q, r) => q[1] - r[1]), last = edge.length - 1;
  const cut = (t: number) => { let i = edge.findIndex(q => q[1] >= t); const q = edge[i <= 0 ? last : i - 1], r = edge[i <= 0 ? 0 : i], turn = 2 * Math.PI, gap = (r[1] - q[1] + turn) % turn || 1; return q[0] + (r[0] - q[0]) * Math.min(1, ((t - q[1] + turn) % turn) / gap); };
  const up = new Map(points.map(i => { const [d, t] = place(i); return [i, hand.has(i) ? 0 : cut(t) - d]; })), old = Array.from(index.subarray(from, from + count)), rest: number[] = [], near: number[] = [];
  for (let i = 0; i < old.length; i += 3) { const f = old.slice(i, i + 3); (f.every(q => up.get(q)! < DEEP) ? near : rest).push(...f); }
  index.set([...rest, ...near], from);
  const at = [...new Set(near)].filter(i => up.get(i)! > 0), way: number[] = [], tint = g.getAttribute("tint").clone() as THREE.BufferAttribute;
  for (const i of at) {
    const s = p.getX(i) < 0 ? -1 : 1, h = up.get(i)!; v.set(Math.abs(p.getX(i)), p.getY(i), p.getZ(i)).sub(elbow); v.addScaledVector(along, -v.dot(along)); v.multiplyScalar(-Math.min(.6, (IN * soft(0, .022, h) + .1 * h) / v.length()));
    way.push(v.x * s, v.y, v.z); tint.setX(i, tint.getX(i) * (1 - .5 * soft(.01, .06, h)));
  }
  return {n: near.length, at, way, tint};
}
