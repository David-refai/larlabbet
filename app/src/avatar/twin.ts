import * as THREE from "three";
/* A pair of shoes is stored as one shoe, the left (`twin` in the piece's row, tools/avatar/pack.py). The right one is made here, once for all figures: the same points on the other side of the figure, moved by the bones of the other leg, with their triangles turned round so that they still face outwards.
   In every part of the piece the left shoe's triangles come first and then the right one's, as `parts` counts them. Without parts all the left one's come first. */
export function twin(g: THREE.BufferGeometry, parts: [string, number, number][] | undefined, bones: [string, string | null, number[]][]) {
  const names = bones.map(b => b[0]), other = names.map((n, i) => { const k = names.indexOf(n.slice(0, -1) + (n.endsWith("L") ? "R" : "L")); return /[LR]$/.test(n) && k >= 0 ? k : i; });
  const own = g.index!.array as Uint16Array, n = g.getAttribute("position").count, idx = new (n * 2 > 65535 ? Uint32Array : Uint16Array)(own.length * 2), done = new Map<THREE.TypedArray, THREE.TypedArray>();
  for (const [name, q] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) {
    const a = q.array as THREE.TypedArray, k = q.itemSize; let b = done.get(a);      // where a point lies and where it was before anything moved it are one and the same list
    if (!b) {
      b = new (a.constructor as Float32ArrayConstructor)(a.length * 2) as THREE.TypedArray; b.set(a); b.set(a, a.length); done.set(a, b);
      if (name === "skinIndex") for (let i = a.length; i < b.length; i++) b[i] = other[b[i]];
      else if (["position", "rest", "cut", "normal", "along"].includes(name)) for (let i = a.length; i < b.length; i += k) b[i] = -b[i];
    }
    g.setAttribute(name, new THREE.BufferAttribute(b, k, q.normalized));
  }
  for (const [, from, count] of parts || [["", 0, idx.length] as [string, number, number]]) for (let i = 0; i < count / 2; i += 3) {
    const [a, b, c] = [0, 1, 2].map(j => own[from / 2 + i + j]); idx.set([a, b, c], from + i); idx.set([c + n, b + n, a + n], from + count / 2 + i);
  }
  g.setIndex(new THREE.BufferAttribute(idx, 1));
}
