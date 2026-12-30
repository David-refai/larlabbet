/* What tests/t56.js measures: how the arms go round the body and what is worn (app/src/avatar/moves/clear.ts), over every movement, on several figures. The body is measured here in another way than there: from the clothes as they lie in that
   very moment, so that a fault in the map does not hide itself */
import {unpack, Figure3} from "../../app/src/avatar/figure"; import {START, clean, type Look3} from "../../app/src/avatar/look"; import {GESTURES, LAST, ROUND} from "../../app/src/avatar/moves"; import {armOf} from "../../app/src/avatar/moves/yoke"; import * as THREE from "three";
const LOW = .55, ROWS = 60, COLS = 72, FPS = 30, v = new THREE.Vector3(), SIDES = ["L", "R"] as const;
export type Row = {look: number; mv: string; deep: number; was: number; jerk: number; jerkWas: number; moved: number; ms: number};
export async function run(bin: string, looks: Partial<Look3>[], steps: number): Promise<{rows: Row[]; idle: number}> {
  const f = new Figure3(await unpack(Uint8Array.from(atob(bin), c => c.charCodeAt(0)).buffer)), F = f as unknown as {trunk: unknown; mesh: Record<string, THREE.SkinnedMesh>}, rows: Row[] = []; let idle = 0;
  const show = (mv: string, t: number, T: number) => { const w = Math.max(0, Math.min(1, t / .35, (T - t) / .45)); mv in ROUND ? f.pose(mv as "run", t) : f.pose("idle", 5, [{mv: mv as "wave", t, w: w * w * (3 - 2 * w)}]); f.root.rotation.y = 0; f.root.updateMatrixWorld(true); };
  const at = (n: string) => f.bones[n].getWorldPosition(new THREE.Vector3());
  /* how far the palm lies inside the clothes round the trunk (m), at the height where it is */
  const inside = () => {
    const r = new Float32Array(ROWS * COLS), x = new Float64Array(ROWS), z = new Float64Array(ROWS), n = new Float64Array(ROWS), all: number[][] = [];
    for (const [name, m] of Object.entries(F.mesh)) if (m.visible && /^(top|bot|dress|suit)-/.test(name)) {
      const p = m.geometry.getAttribute("position"), arm = armOf.get(m.geometry.getAttribute("skinWeight").array as Uint8Array);
      for (let i = 0; i < p.count; i += 2) { if (arm && arm[i] > .15) continue; v.fromBufferAttribute(p as THREE.BufferAttribute, i); m.applyBoneTransform(i, v); const y = Math.floor((v.y - LOW) * 100); if (y < 0 || y >= ROWS) continue; all.push([v.x, y, v.z]); x[y] += v.x; z[y] += v.z; n[y]++; }
    }
    for (let y = 0; y < ROWS; y++) if (n[y]) { x[y] /= n[y]; z[y] /= n[y]; }
    const cell = (a: number, y: number, b: number) => y * COLS + (Math.floor(Math.atan2(a - x[y], b - z[y]) / Math.PI / 2 * COLS) + COLS) % COLS;
    for (const [a, y, b] of all) { const c = cell(a, y, b); r[c] = Math.max(r[c], Math.hypot(a - x[y], b - z[y])); }
    let worst = 0; for (const s of SIDES) { v.copy(at("hand" + s)).lerp(at("middle" + s), .7); const y = Math.floor((v.y - LOW) * 100); if (y >= 0 && y < ROWS && n[y]) worst = Math.max(worst, r[cell(v.x, y, v.z)] - Math.hypot(v.x - x[y], v.z - z[y])); }
    return worst;
  };
  for (const [i, l] of looks.entries()) {
    f.wear(clean({...START, ...l})); const trunk = F.trunk, still = () => { f.pose("idle", 0); f.root.updateMatrixWorld(true); return SIDES.flatMap(s => [at("fore" + s), at("hand" + s)]); };
    const a = still(); F.trunk = null; still().forEach((p, k) => idle = Math.max(idle, p.distanceTo(a[k])));
    for (const mv of [...Object.keys(ROUND), ...Object.keys(GESTURES).filter(m => (LAST as Record<string, number>)[m])]) {
      const T = (ROUND as Record<string, number>)[mv] || (LAST as Record<string, number>)[mv], N = Math.round(T * FPS), row: Row = {look: i, mv, deep: 0, was: 0, jerk: 0, jerkWas: 0, moved: 0, ms: 0}, paths: THREE.Vector3[][] = [];
      for (const on of [false, true]) {
        F.trunk = on ? trunk : null; const t0 = performance.now(); show(mv, 0, T); if (on) row.ms = performance.now() - t0;
        const path: THREE.Vector3[] = []; for (let k = 0; k <= N; k++) { show(mv, k / FPS, T); for (const s of SIDES) path.push(at("hand" + s)); }
        let j = 0; for (let k = 2; k < path.length - 2; k++) j = Math.max(j, path[k + 2].clone().add(path[k - 2]).addScaledVector(path[k], -2).length() * FPS * FPS);
        let d = 0; for (let k = 0; k < steps; k++) { show(mv, T * (k + .5) / steps, T); d = Math.max(d, inside()); }
        if (on) { row.deep = d; row.jerk = j; } else { row.was = d; row.jerkWas = j; } paths.push(path);
      }
      paths[0].forEach((p, k) => row.moved = Math.max(row.moved, p.distanceTo(paths[1][k]))); rows.push(row);
    }
  }
  return {rows, idle};
}
/* a head cloth on the shoulders (moves/shoulders.ts): how many of its points that lie on the jumper when the figure stands have gone into it when an arm is lifted and the head leans */
export async function covered(bin: string, looks: Partial<Look3>[], shots: [string, number][]) {
  const f = new Figure3(await unpack(Uint8Array.from(atob(bin), c => c.charCodeAt(0)).buffer)), mesh = (f as unknown as {mesh: Record<string, THREE.SkinnedMesh>}).mesh, out: {cover: string; mv: string; on: number; through: number}[] = [], NEAR = .02, w = new THREE.Vector3(), n = new THREE.Vector3(), u = new THREE.Vector3();
  const get = (m: THREE.SkinnedMesh, what: string, i: number, to: THREE.Vector3) => to.fromBufferAttribute(m.geometry.getAttribute(what) as THREE.BufferAttribute, i), key = (x: number, y: number, z: number) => [x, y, z].map(q => Math.floor(q / NEAR)).join();
  for (const l of looks) {
    f.wear(clean({...START, ...l})); f.pose("idle", 0); const worn = Object.entries(mesh).filter(([, m]) => m.visible), cloth = worn.find(([a]) => a.startsWith("cover-"))![1], cells = new Map<string, [THREE.SkinnedMesh, number][]>(), pairs: [number, THREE.SkinnedMesh, number][] = [];
    for (const [a, m] of worn) if (/^top-/.test(a)) for (let i = 0; i < m.geometry.getAttribute("position").count; i++) { get(m, "position", i, v); if (v.y > 1) { const k = key(v.x, v.y, v.z), c = cells.get(k); if (c) c.push([m, i]); else cells.set(k, [[m, i]]); } }
    for (let i = 0; i < cloth.geometry.getAttribute("position").count; i++) {
      get(cloth, "position", i, v); if (v.y < 1 || v.y > 1.34) continue; let best = 1, hit: [THREE.SkinnedMesh, number] | null = null;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const q of cells.get(key(v.x + a * NEAR, v.y + b * NEAR, v.z + c * NEAR)) || []) { const d = get(q[0], "position", q[1], w).distanceToSquared(v); if (d < best) { best = d; hit = q; } }
      if (hit && v.sub(get(hit[0], "position", hit[1], w)).dot(get(hit[0], "normal", hit[1], n)) > 0) pairs.push([i, ...hit]);
    }
    for (const [mv, t] of shots) {
      f.pose("idle", 1, [{mv: mv as "wave", t, w: 1}]); f.root.updateMatrixWorld(true); let through = 0;
      for (const [i, m, q] of pairs) { cloth.applyBoneTransform(i, get(cloth, "position", i, v)); get(m, "position", q, w); u.copy(w).addScaledVector(get(m, "normal", q, n), .01); m.applyBoneTransform(q, w); m.applyBoneTransform(q, u); if (v.sub(w).dot(u.sub(w)) < 0) through++; }
      out.push({cover: l.cover!, mv, on: pairs.length, through});
    }
  }
  return out;
}
