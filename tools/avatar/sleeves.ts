import * as THREE from "three"; import {unpack, Figure3, studio} from "../../app/src/avatar/figure"; import * as L from "../../app/src/avatar/look"; import {BASES, GESTURES, shrug, type Rig} from "../../app/src/avatar/moves";
/* Holes in sleeves (sleeves.mjs). The skin that lies more than 22 mm inside a sleeve is drawn in one flat colour, the outside of the cloth in another, the inside of it in a third and the rest of the skin in a fourth.
   A patch of the first with mostly the second round it is a hole; with the third beside it, one only looks into the opening of a wide sleeve. The hem is turned in, so there the cloth lies double. The inner layer seen from outside has a fifth colour, and a patch
   of it means that it comes through the outer one */
export type Pose = {mv?: string; t?: number; arms?: number[]};
const HID = "vec4(1., 0., 1., 1.)", BARE = "vec4(1., 0., 0., 1.)", OUT = "vec4(0., 1., 0., 1.)", IN = "vec4(0., 0., 1., 1.)", BACK = "vec4(1., 1., 0., 1.)", AXIS = [.479, -.864, .157], SIZE = 300, SEE = .95, UP = 1.12;
/* which layer of a sleeve a point is on: the way its cloth faces at rest, away from the middle of the arm or towards it */
const LAYERS = `{ vec3 side_ = vec3(vRest.x > 0. ? 1. : -1., 1., 1.), q_ = vRest * side_ - vec3(.249, 1., -.036), N_ = cross(dFdx(vRest), dFdy(vRest)) * side_ * (gl_FrontFacing ? 1. : -1.); float a_ = dot(q_, ALONG); bool in_ = vFold.z > .7 && a_ > -.12 && dot(N_, q_ - a_ * ALONG) < 0.;
  gl_FragColor = gl_FrontFacing ? in_ ? ${IN} : ${OUT} : in_ ? ${BACK} : ${IN}; }`;
const along = (x: number, y: number, z: number) => (Math.abs(x) - .249) * AXIS[0] + (y - 1) * AXIS[1] + (z + .036) * AXIS[2];
export const names = () => ({tops: L.TOPS.map(o => o.id), dresses: L.DRESSES.map(o => o.id).filter(Boolean)});
/* both arms by hand, degrees: how far out to its own side the upper arm points (0 = straight in front) and how high (-90 = hanging), then the forearm in the same way */
function byHand(a: number[]) { const way = (k: number, out: number, up: number) => { const o = out * Math.PI / 180, h = up * Math.PI / 180; return new THREE.Vector3(k * Math.sin(o) * Math.cos(h), Math.sin(h), Math.cos(o) * Math.cos(h)); };
  (GESTURES as Record<string, unknown>).byHand = (r: Rig) => { BASES.idle(r, 0); for (const s of ["L", "R"] as const) { const k = s === "L" ? 1 : -1, U = way(k, a[0], a[1]), V = way(k, a[2], a[3]), arm = r.rest["fore" + s].clone().sub(r.rest["arm" + s]).normalize(), fore = r.rest["hand" + s].clone().sub(r.rest["fore" + s]).normalize();
    shrug(r, s, U.y); const A = new THREE.Quaternion().setFromUnitVectors(arm, U), B = new THREE.Quaternion().setFromUnitVectors(fore.applyQuaternion(A), V);
    r.b["arm" + s].quaternion.copy(r.b["shoulder" + s].quaternion).invert().multiply(A); r.b["fore" + s].quaternion.copy(A).invert().multiply(B).multiply(A); r.b["hand" + s].quaternion.identity(); } }; return "byHand"; }
export async function holes(bin: string, wears: Partial<L.Look3>[], poses: Pose[], turns: number[]) {
  const d = await unpack(Uint8Array.from(atob(bin), c => c.charCodeAt(0)).buffer), st = studio(undefined, SIZE, SIZE), f: any = new Figure3(d), W = SIZE, found: (string | number)[][] = [], hem = {value: 0}, done = new WeakSet<THREE.Material>(), c = document.createElement("canvas"), g = (c.width = c.height = W, c.getContext("2d", {willReadFrequently: true})!);
  st.s.add(f.root); st.r.shadowMap.enabled = false; const own = d.h.bones.map((b: [string, ...unknown[]]) => b[0]), dist = SEE / 2 / Math.tan(10 * Math.PI / 180), mm = (SEE / W * 1000) ** 2;
  st.cam.aspect = 1; st.cam.updateProjectionMatrix(); st.cam.position.set(0, UP, dist); st.cam.lookAt(0, UP, 0); st.cam.updateMatrixWorld();
  const flat = (m: THREE.Material, code: string) => { if (done.has(m)) return; done.add(m); const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + code; m.needsUpdate = true;
    m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.hem = hem; s.fragmentShader = "uniform float hem;\n" + s.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\n" + code); }; };
  for (const [i, wear] of wears.entries()) {
    f.wear({...L.START, ...wear}); let end = -1;
    for (const [n, m] of Object.entries<any>(f.mesh)) {
      const cloth = /^(top|dress|suit)-/.test(n); for (const x of [m.material].flat()) flat(x, /^skin/.test(n) ? `{ vec3 e_ = elbow(vRest); gl_FragColor = e_.x < hem && e_.x > -.30 && e_.z < .09 && abs(vRest.x) > .10 && vRest.y < 1.26 ? ${HID} : ${BARE}; }` : cloth ? LAYERS : n.startsWith("bot-") ? `gl_FragColor = gl_FrontFacing ? ${OUT} : ${IN};` : "gl_FragColor = vec4(0., 0., 0., 1.);");
      if (!cloth) continue; const p = m.geometry.getAttribute("rest"), ix = m.geometry.getAttribute("skinIndex"), wt = m.geometry.getAttribute("skinWeight");
      for (let v = 0; v < p.count; v++) { let w = 0; for (let k = 0; k < 4; k++) { const j = ix.getComponent(v, k); if (j >= own.length || /^(arm|fore)/.test(own[j])) w += wt.getComponent(v, k); } if (w > .6 && Math.hypot(Math.abs(p.getX(v)) - .249, p.getY(v) - 1, p.getZ(v) + .036) < .3) end = Math.max(end, along(p.getX(v), p.getY(v), p.getZ(v))); }
    }
    hem.value = Math.min(end, .19) - .022;
    for (const q of poses) for (const turn of turns) {
      f.pose(q.arms ? byHand(q.arms) : q.mv || "idle", q.t || 0, undefined, -turn * Math.PI / 180); f.root.rotation.y = turn * Math.PI / 180; f.root.updateMatrixWorld(true); st.r.render(st.s, st.cam);
      g.clearRect(0, 0, W, W); g.drawImage(st.r.domElement, 0, 0); const a = g.getImageData(0, 0, W, W).data, seen = new Uint8Array(W * W);
      /* 0 nothing, 1 skin inside the sleeve, 2 the cloth, 3 its inside, 4 other skin, 5 the mixed colour of an edge, 6 the turned-in hem from outside */
      const at = (j: number) => { const r = a[j * 4] > 200, u = a[j * 4 + 1] > 200, b = a[j * 4 + 2] > 200; return a[j * 4 + 3] < 200 ? 0 : r && b && !u ? 1 : u && !r && !b ? 2 : b && !r && !u ? 3 : r && !u && !b ? 4 : r && u && !b ? 6 : 5; };
      for (let j = 0; j < W * W; j++) { const mine = at(j); if (seen[j] || (mine !== 1 && mine !== 6)) continue;
        const todo = [j], round = [0, 0, 0, 0, 0, 0, 0]; seen[j] = 1; let n = 0;
        while (todo.length) { const o = todo.pop()!, x = o % W, y = (o - x) / W; n++; for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (X < 0 || Y < 0 || X >= W || Y >= W) continue; const e = Y * W + X, k = at(e); if (k !== mine) round[k]++; else if (!seen[e]) { seen[e] = 1; todo.push(e); } } }
        const sure = round.reduce((x, y) => x + y) - round[5]; if (n > 2 && sure && (mine === 1 ? round[2] / sure >= .5 && round[3] / sure < .15 : round[2] / sure >= .8)) found.push([i, q.arms ? "arms " + q.arms.join(" ") : `${q.mv} ${q.t}`, turn, Math.round(n * mm), mine === 1 ? "skin" : "hem"]);
      }
    }
  }
  return found;
}
