import * as THREE from "three";

/* How much further out each arm has to hang so that the hand goes clear of what is worn beside it: a wide coat, a full skirt, loose jeans, on every build.
   Seen from above, the clothes are written into a map: for each centimetre of height and each four degrees round the body, how far out the cloth lies. The points of the hand are held against that map. The answer is in radians, for the left and the right arm; 0 when the hand is clear already. The figure must stand in the pose it is to be measured in */
const LOW = .5, ROWS = 30, STEP = Math.PI / 45, ACROSS = 48, BACK = .026, GAP = .003, SHOULDER = 1.185, MOST = .16;
const HAND = /^(hand|index|middle|grip|little|thumb)/, ARM = /^(arm|turn|bend|fore|roll|hand)/;
const palms = new WeakMap<string[], number[][]>();

/* how much of a point follows the joints that `on` picks */
function share(si: THREE.BufferAttribute, sw: THREE.BufferAttribute, i: number, on: boolean[]) { let w = 0; for (let k = 0; k < 4; k++) if (on[si.getComponent(i, k)]) w += sw.getComponent(i, k); return w; }
/* how much of each point of a piece goes with the arms: 1 in a sleeve, 0 on the body */
export function armed(g: THREE.BufferGeometry, names: string[]) {
  const si = g.getAttribute("skinIndex") as THREE.BufferAttribute | undefined, sw = g.getAttribute("skinWeight") as THREE.BufferAttribute, on = names.map(n => ARM.test(n));
  return Float32Array.from({length: g.getAttribute("position").count}, (_, i) => si ? share(si, sw, i, on) : 0);
}

export function beside(skin: THREE.SkinnedMesh, worn: THREE.SkinnedMesh[], names: string[]) {
  const v = new THREE.Vector3(), out = new Float32Array(2 * ACROSS * ROWS), at = (m: THREE.Mesh, k: string) => m.geometry.getAttribute(k) as THREE.BufferAttribute;
  const cell = () => { const a = Math.floor(Math.atan2(Math.abs(v.x), v.z + BACK) / STEP) + 1, h = Math.floor((v.y - LOW) * 100); return h < 0 || h >= ROWS ? -1 : (v.x > 0 ? 0 : ACROSS * ROWS) + h * ACROSS + a; };
  if (!palms.has(names)) { const si = at(skin, "skinIndex"), sw = at(skin, "skinWeight"); palms.set(names, ["L", "R"].map(s => { const on = names.map(n => HAND.test(n) && n.endsWith(s)), all: number[] = []; for (let i = 0; i < si.count; i++) if (share(si, sw, i, on) > .6) all.push(i); return all.filter((_, i) => i % 5 === 0); })); }
  skin.parent!.updateMatrixWorld(true); const sleeve = names.map(n => ARM.test(n));
  for (const m of worn) { const p = at(m, "position"), si = at(m, "skinIndex"), sw = at(m, "skinWeight"); if (!si) continue;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < LOW - .03 || y > LOW + ROWS / 100 + .03 || Math.abs(p.getX(i)) < .06 || share(si, sw, i, sleeve) > .3) continue; m.applyBoneTransform(i, v.fromBufferAttribute(p, i)); const c = cell(); if (c >= 0) out[c] = Math.max(out[c], Math.hypot(v.x, v.z + BACK)); } }
  const p = at(skin, "position");
  return palms.get(names)!.map((hand, side) => { let most = 0;
    for (const i of hand) { skin.applyBoneTransform(i, v.fromBufferAttribute(p, i)); const c = cell(); if (c < 0 || v.x > 0 !== (side === 0)) continue; let r = 0; for (const d of [0, 1, -1, ACROSS, -ACROSS]) r = Math.max(r, out[c + d] || 0); if (r) most = Math.max(most, (r + GAP - Math.hypot(v.x, v.z + BACK)) / Math.max(.3, SHOULDER - v.y)); }
    return Math.min(most, MOST); });
}
