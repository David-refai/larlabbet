/* One fixed movement that takes every joint of the figure to its end, one joint at a time and back to standing in between, and what it does to the clothes (joints.mjs). So the same places are looked at in every piece, and a fault shows
   beside the joint that makes it. It is not one of the app's movements: those are recorded from people, and no recording goes to the end of a joint. The ends are those of a real body, the same as LIMITS where an arm is posed by hand */
import * as THREE from "three"; import {unpack, Figure3, studio} from "../../app/src/avatar/figure"; import * as L from "../../app/src/avatar/look"; import {BASES, GESTURES, shrug, type Rig} from "../../app/src/avatar/moves"; import {fingers} from "../../app/src/avatar/moves/hands";
const RAD = Math.PI / 180, SIDES = ["L", "R"] as const, V = THREE.Vector3, Q = THREE.Quaternion, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
type Side = "L" | "R";
/* an arm in degrees: lift 0 hangs, 90 level; side 0 to the front, 90 out to its own side, 180 to the back; roll + turns the hollow of the elbow outwards; elbow 0 straight; turn + the palm to the front; bend + the hand towards the palm */
type Arm = {lift?: number; side?: number; roll?: number; elbow?: number; turn?: number; bend?: number; tilt?: number; up?: number};
const basis = (x: THREE.Vector3, y: THREE.Vector3) => new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
function arm(r: Rig, s: Side, a: Arm, k: number) {
  const o = {lift: 0, side: 90, roll: 0, elbow: 0, turn: 0, bend: 0, tilt: 0, up: 0, ...a}, n = s === "L" ? 1 : -1, at = (b: string) => r.rest[b + s], u = at("fore").clone().sub(at("arm")).normalize(), v = at("hand").clone().sub(at("fore")).normalize(), front = v.clone().addScaledVector(u, -v.dot(u)).normalize();
  const swing = new Q().setFromAxisAngle(new V(-Math.cos(o.side * RAD), 0, n * Math.sin(o.side * RAD)).normalize(), o.lift * k * RAD), names = ["shoulder", "arm", "fore", "hand"].map(b => b + s), was = names.map(b => r.b[b].quaternion.clone()), down = new V(0, -1, 0), palm = new V(-n, 0, 0).addScaledVector(v, n * v.x).normalize();
  shrug(r, s, down.clone().applyQuaternion(swing).y); r.b["shoulder" + s].quaternion.premultiply(new Q().setFromAxisAngle(Z, n * o.up * k * RAD));
  r.b["arm" + s].quaternion.copy(r.b["shoulder" + s].quaternion).invert().multiply(swing).multiply(new Q().setFromAxisAngle(Y, n * o.roll * k * RAD)).multiply(basis(down, Z).multiply(basis(u, front).invert()));
  r.b["fore" + s].quaternion.setFromAxisAngle(u.clone().cross(front).normalize(), o.elbow * k * RAD - u.angleTo(v) * Math.min(1, k * 3));
  r.b["hand" + s].quaternion.setFromAxisAngle(v, -n * o.turn * k * RAD).multiply(new Q().setFromAxisAngle(v.clone().cross(palm).normalize(), o.bend * k * RAD)).multiply(new Q().setFromAxisAngle(palm, n * o.tilt * k * RAD));
  /* out of standing and back into it without a jump */
  const w = Math.min(1, k * 3); names.forEach((b, i) => r.b[b].quaternion.slerpQuaternions(was[i], r.b[b].quaternion.clone(), w * w * (3 - 2 * w)));
}
const turned = (r: Rig, b: string, x: number, y = 0, z = 0) => { r.b[b].quaternion.premultiply(new Q().setFromEuler(new THREE.Euler(x * RAD, y * RAD, z * RAD))); };
const both = (r: Rig, a: Arm, k: number) => SIDES.forEach(s => arm(r, s, a, k));
/* the hips sink and the feet stay where they stand: the legs find their own way (moves/legs.ts) */
const sink = (r: Rig, down: number, back: number) => { r.b.hips.position.y -= down; r.b.hips.position.z -= back; };
/* a row: what it is called, which clothes it says something about, and the joint at `k` of the way to its end. `free` = the feet leave the ground. A skirt leaves the legs only a part of the way (`stride`), as in every step of the app */
type Row = {id: string; on: "up" | "low"; free?: true; seat?: true; at(r: Rig, k: number, leg: number): void};
const row = (id: string, on: "up" | "low", at: Row["at"], free?: true, seat?: true): Row => ({id, on, at, free, seat});
const legs = (id: string, at: (r: Rig, s: Side, n: number, k: number, leg: number) => void) => SIDES.map((s, i) => row(`${id} ${s}`, "low", (r, k, leg) => at(r, s, i ? -1 : 1, k, leg), true));
export const ROWS: Row[] = [
  row("head turned L", "up", (r, k) => { turned(r, "neck", 0, 25 * k); turned(r, "head", 0, 40 * k); }), row("head turned R", "up", (r, k) => { turned(r, "neck", 0, -25 * k); turned(r, "head", 0, -40 * k); }),
  row("head down", "up", (r, k) => { turned(r, "neck", 18 * k); turned(r, "head", 22 * k); }), row("head back", "up", (r, k) => { turned(r, "neck", -14 * k); turned(r, "head", -20 * k); }),
  row("head to the side L", "up", (r, k) => { turned(r, "neck", 0, 0, -12 * k); turned(r, "head", 0, 0, -18 * k); }), row("head to the side R", "up", (r, k) => { turned(r, "neck", 0, 0, 12 * k); turned(r, "head", 0, 0, 18 * k); }),
  row("back bent forward", "up", (r, k) => { turned(r, "hips", 14 * k); turned(r, "spine", 22 * k); turned(r, "chest", 18 * k); }), row("back bent back", "up", (r, k) => { turned(r, "spine", -10 * k); turned(r, "chest", -12 * k); }),
  row("back to the side L", "up", (r, k) => { turned(r, "spine", 0, 0, -13 * k); turned(r, "chest", 0, 0, -12 * k); }), row("back to the side R", "up", (r, k) => { turned(r, "spine", 0, 0, 13 * k); turned(r, "chest", 0, 0, 12 * k); }),
  row("back turned L", "up", (r, k) => { turned(r, "spine", 0, 18 * k); turned(r, "chest", 0, 20 * k); }), row("back turned R", "up", (r, k) => { turned(r, "spine", 0, -18 * k); turned(r, "chest", 0, -20 * k); }),
  row("shoulders up", "up", (r, k) => both(r, {up: 22}, k)),
  row("arms level in front", "up", (r, k) => both(r, {lift: 90, side: 0}, k)), row("arms up in front", "up", (r, k) => both(r, {lift: 165, side: 10}, k)),
  row("arms level at the sides", "up", (r, k) => both(r, {lift: 90, side: 90}, k)), row("arms up at the sides", "up", (r, k) => both(r, {lift: 165, side: 90}, k)), row("arms back", "up", (r, k) => both(r, {lift: 50, side: 180}, k)),
  row("arm across L", "up", (r, k) => arm(r, "L", {lift: 80, side: -45, elbow: 20}, k)), row("arm across R", "up", (r, k) => arm(r, "R", {lift: 80, side: -45, elbow: 20}, k)),
  row("arms rolled in", "up", (r, k) => both(r, {lift: 80, side: 85, elbow: 90, roll: -70}, k)), row("arms rolled out", "up", (r, k) => both(r, {lift: 80, side: 85, elbow: 90, roll: 80}, k)),
  row("elbows, arms hanging", "up", (r, k) => both(r, {elbow: 140, lift: 8, side: 60}, k)), row("elbows, arms in front", "up", (r, k) => both(r, {lift: 85, side: 25, elbow: 140}, k)), row("elbows, arms at the sides", "up", (r, k) => both(r, {lift: 85, side: 90, elbow: 140, roll: 80}, k)), row("elbows, arms up", "up", (r, k) => both(r, {lift: 155, side: 70, elbow: 125}, k)),
  row("forearms turned in", "up", (r, k) => both(r, {elbow: 90, side: 60, lift: 10, turn: -80}, k)), row("forearms turned out", "up", (r, k) => both(r, {elbow: 90, side: 60, lift: 10, turn: 85}, k)),
  row("wrists bent in", "up", (r, k) => both(r, {elbow: 90, side: 60, lift: 10, bend: 75}, k)), row("wrists bent back", "up", (r, k) => both(r, {elbow: 90, side: 60, lift: 10, bend: -65}, k)),
  row("fingers closed", "up", (r, k) => { both(r, {elbow: 90, side: 60, lift: 10}, k); SIDES.forEach(s => fingers(r, s, {index: 1.3 * k, grip: 1.3 * k, thumb: 2 * k})); }),
  ...legs("leg to the front", (r, s, _, k, leg) => { turned(r, "leg" + s, -65 * k * leg); }),
  ...legs("knee up", (r, s, _, k, leg) => { turned(r, "leg" + s, -100 * k * leg); turned(r, "shin" + s, 100 * k * leg); }),
  ...legs("leg to the back", (r, s, _, k, leg) => { turned(r, "leg" + s, 25 * k * leg); }),
  ...legs("heel to the seat", (r, s, _, k, leg) => { turned(r, "leg" + s, -5 * k); turned(r, "shin" + s, 125 * k * leg); turned(r, "foot" + s, 30 * k); }),
  ...legs("leg to the side", (r, s, n, k, leg) => { turned(r, "leg" + s, 0, 0, 38 * n * k * leg); }),
  ...legs("leg turned out", (r, s, n, k) => { turned(r, "leg" + s, 0, 35 * n * k); }), ...legs("leg turned in", (r, s, n, k) => { turned(r, "leg" + s, 0, -25 * n * k); }),
  ...legs("toes up", (r, s, _, k) => { turned(r, "leg" + s, -20 * k); turned(r, "foot" + s, -20 * k); }), ...legs("toes down", (r, s, _, k) => { turned(r, "leg" + s, -20 * k); turned(r, "foot" + s, 40 * k); }),
  row("sitting", "low", (r, k, leg) => { sink(r, .30 * k * leg, .28 * k * leg); turned(r, "spine", 6 * k); }, undefined, true), row("squat", "low", (r, k, leg) => { sink(r, .42 * k * leg, .20 * k * leg); turned(r, "hips", 20 * k); turned(r, "spine", 12 * k); }, undefined, true),
];
/* the movement: each row goes to its end, stays there a moment and goes back. SECS for one row */
export const SECS = 1.5, HOLD = .25, long = ROWS.length * SECS, when = (i: number, k = 1) => i * SECS + (k >= 1 ? SECS / 2 : (SECS - HOLD) / 2 * inverse(k));
const smooth = (x: number) => x * x * x * (x * (6 * x - 15) + 10), inverse = (k: number) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (smooth(m) < k) a = m; else b = m; } return a; };
/* it is laid in the place of two moves of the app, whose feet may leave the ground (stroll) or whose hips may sink (hop) while a skirt is led round the legs, so that the figure does for it all that it does for them */
const slot = GESTURES as Record<string, unknown>; let leg = 1, only: number | null = null;
const move = (r: Rig, t: number) => { BASES.idle(r); const i = only ?? Math.max(0, Math.min(ROWS.length - 1, Math.floor(t / SECS))), at = t - i * SECS, way = (SECS - HOLD) / 2, k = Math.max(0, Math.min(1, at < SECS / 2 ? at / way : (SECS - at) / way)); ROWS[i].at(r, smooth(k), leg); };
export function show(f: any, t: number, you = 0) { slot.stroll = slot.hop = move; f.trunk = null; leg = f.gait.stride; const i = Math.max(0, Math.min(ROWS.length - 1, Math.floor(t / SECS))); f.pose(ROWS[i].free ? "stroll" : ROWS[i].on === "low" ? "hop" : "cheer_", t, undefined, you); }
slot.cheer_ = move;

/* ---- what the movement does to the clothes ----
   The figure is drawn as it is on the page, with everything the shader does to the cloth, but each point in a colour that says which piece it is, whether its front or its back is turned to us, whether it lies hidden under something else when the figure
   stands, and how far the cloth is drawn out. Three things are faults:
     through   what lies under a piece at rest is seen with the outside of that piece round it: skin through a sleeve, trousers through the hem of a top, a shoe through a trouser leg
     inside    the back of the cloth is seen in the middle of its own outside: a fold that has gone through, a turned-in hem that comes out, a tear
     drawn     the cloth is drawn out to more than TORN times the length it has when the figure stands: a point that is caught on something. Not in the armpit, where it lies folded then
   A look into an opening is no fault, nor is a sleeve or a hem that slides: there the hidden part goes on into what is seen anyway. Round an opening lies the edge of the cloth (`rim`), round a fault it seldom does */
const W = 400, SEE = 1.24, DEEP = .024, TORN = 4, BOX = [.72, 1.92], CELL = .008, NEAR = 3, EDGE = .004, CLOTH = /^(top|bot|dress|suit)-/, OVER = /^(top|bot|dress|suit|cover|bag)-/;
/* every piece by the name its file has, and what it is worn with here */
const KIND = {top: L.TOPS, dress: L.DRESSES, bot: L.BOTTOMS, shoe: L.SHOES, bag: L.BAGS, cover: L.COVERS}, WITH: Record<string, Partial<L.Look3>> = {top: {bottom: "jeans"}, bot: {top: "tee"}, dress: {kind: "girl"}, shoe: {bottom: "straight"}, bag: {top: "hoodie", bottom: "jeans"}, cover: {top: "hoodie", bottom: "jeans"}}, FIELD: Record<string, string> = {bot: "bottom", shoe: "shoes"};
export const names = () => Object.entries(KIND).flatMap(([k, l]) => l.filter(o => o.id).map(o => k + "-" + o.id));
export function lookOf(piece: string, body: string): Partial<L.Look3> { const [kind] = piece.split("-", 1), id = piece.slice(kind.length + 1), q = body.replace(/\d/g, ""), field = (FIELD[kind] || kind) as keyof L.Look3; return {...WITH[kind], body: parseInt(body) || 0, ...(q ? {kind: q} : !L.suits(field, id, "boy") ? {kind: "girl"} : !L.suits(field, id, "girl") ? {kind: "boy"} : {}), [field]: id} as Partial<L.Look3>; }
/* what a piece is tried in: trousers and shoes only in what moves the legs. No skirt is made for sitting or squatting yet */
export const tried = (piece: string): ("up" | "low")[] => /^(bot|shoe)-/.test(piece) ? ["low"] : /^(bag|cover)-/.test(piece) ? ["up"] : ["up", "low"];
export type Fault = {row: string; k: number; turn: number; what: "through" | "inside" | "drawn"; piece: string; by: string; mm: number; much: number; x: number; y: number; w: number; low: number; t: number};
const head = "uniform float probe, whoAmI; varying vec4 vHid; varying float vBak; varying vec3 vAt, vWay;\n", tail = `
if (probe > 2.5) gl_FragColor = vec4(vec3(vWay.x > 0. ? 1. : 0., vWay.y > 0. ? 1. : 0., vWay.z > 0. ? 1. : 0.), gl_FrontFacing ? 1. : 0.);
else if (probe > 1.5) gl_FragColor = vec4(vAt.x / ${BOX[0] * 2} + .5, vAt.y / ${BOX[1]}, vAt.z / ${BOX[0] * 2} + .5, (whoAmI + (vHid.z > .5 ? 100. : 0.)) / 255.);
else if (probe > .5) {
  vec3 rx_ = dFdx(vAt), ry_ = dFdy(vAt), px_ = dFdx(vViewPosition), py_ = dFdy(vViewPosition); float a_ = dot(rx_, rx_), b_ = dot(rx_, ry_), c_ = dot(ry_, ry_), n_ = max(a_ * c_ - b_ * b_, 1e-16), A_ = dot(px_, px_), B_ = dot(px_, py_), C_ = dot(py_, py_),
    tr_ = (c_ * A_ - 2. * b_ * B_ + a_ * C_) / n_, dt_ = max(A_ * C_ - B_ * B_, 0.) / n_, long_ = sqrt(max(0., tr_ / 2. + sqrt(max(0., tr_ * tr_ / 4. - dt_))));
  gl_FragColor = vec4((whoAmI + (vHid.z > .5 ? 100. : 0.)) / 255., (gl_FrontFacing ? 128. : 0.) / 255. + clamp(vHid.x / ${DEEP}, 0., 1.) * 100. / 255., clamp(long_ / max(1., vHid.y) / (1. + 9. * smoothstep(.17, .13, length(vec3(abs(vAt.x), vAt.yz) - vec3(.165, 1.10, -.04)))) / 8., 0., 1.), (100. + (vHid.w > .5 ? 100. : 0.) + (vBak > .3 ? 50. : 0.)) / 255.); }`;
export class Check {
  f: any; st: ReturnType<typeof studio>; private rt = new THREE.WebGLRenderTarget(W, W, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false}); private probe = {value: 0}; private done = new WeakMap<THREE.Material, {value: number}>(); private px = new Uint8Array(W * W * 4); private ids: string[] = []; private look: Partial<L.Look3> = {};
  static async of(bin: string) { return new Check(await unpack(Uint8Array.from(atob(bin), c => c.charCodeAt(0)).buffer)); }
  constructor(private d: Awaited<ReturnType<typeof unpack>>) { this.f = new Figure3(d); this.st = studio(undefined, W, W); this.st.s.add(this.f.root); }
  private aim(y: number, up = 0, see = SEE) { const c = this.st.cam, dist = see / 2 / Math.tan(10 * RAD); c.aspect = 1; c.updateProjectionMatrix(); c.position.set(0, y + Math.sin(up) * dist, Math.cos(up) * dist); c.lookAt(0, y, 0); c.updateMatrixWorld(); }
  private turn(deg: number) { this.f.root.rotation.y = deg * RAD; this.f.root.updateMatrixWorld(true); }
  private mark() {
    this.ids = Object.keys(this.f.mesh); for (const [i, n] of this.ids.entries()) for (const m of [this.f.mesh[n].material].flat() as THREE.Material[]) {
      const own = this.done.get(m); if (own) { own.value = i + 1; continue; } const id = {value: i + 1}; this.done.set(m, id); const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + " joints"; m.needsUpdate = true;
      m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.probe = this.probe; s.uniforms.whoAmI = id; s.vertexShader = "attribute vec4 hid; attribute float bak; varying vec4 vHid; varying float vBak; varying vec3 vAt, vWay;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvHid = hid; vBak = bak; vAt = rest; vWay = normal;"); s.fragmentShader = head + s.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>" + tail); };
    }
  }
  private draw(probe: number) { const {r, s, cam} = this.st, was = r.shadowMap.enabled; this.probe.value = probe; r.shadowMap.enabled = false; r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); r.render(s, cam); r.readRenderTargetPixels(this.rt, 0, 0, W, W, this.px); r.setRenderTarget(null); r.shadowMap.enabled = was; this.probe.value = 0; return this.px; }
  /* which points of each piece are seen while the figure stands, from all sides, with the arms down and held out (for the clothes only: then one looks up into a short sleeve); every other point gets how far it is to the nearest of them, up to DEEP. And how far the cloth is drawn out there already (folds and gathers are made that way), and whether its back is seen there already (a collar that is turned out) */
  private hide() {
    const {f} = this, seen: Map<number, number>[] = Array.from({length: 200}, () => new Map()), ways: Map<number, number>[] = Array.from({length: 200}, () => new Map()), backs: Set<number>[] = Array.from({length: 200}, () => new Set()), key = (x: number, y: number, z: number) => (Math.round(x / CELL) + 128) * 65536 + (Math.round(y / CELL) + 8) * 256 + Math.round(z / CELL) + 128;
    for (const n of this.ids) {
      /* the same attribute every time a piece is worn, or its buffers pile up */
      const g: THREE.BufferGeometry = f.mesh[n].geometry, own = (n: string, k: number) => { const was = g.getAttribute(n) as THREE.BufferAttribute; if (was) { (was.array as Float32Array).fill(0); was.needsUpdate = true; return was.array; } const a = new Float32Array(g.getAttribute("position").count * k); g.setAttribute(n, new THREE.BufferAttribute(a, k)); return a; }, a = own("hid", 4), rim = this.rim(g); for (let i = 0; i < rim.length; i++) a[i * 4 + 3] = rim[i]; for (const [from, m] of f.tights(n) as number[][]) for (let i = from; i < from + m; i++) a[g.index!.getX(i) * 4 + 2] = 1; own("bak", 1); }
    for (const out of [false, true]) { slot.cheer_ = (r: Rig) => { BASES.idle(r); if (out) both(r, {lift: 38}, 1); }; f.trunk = null; f.pose("cheer_", 0);
      for (const y of [1.02, .47]) for (const up of [0, .6]) for (let a = 0; a < 360; a += up ? 90 : 30) { this.aim(y, up, 1); this.turn(a); const how = this.draw(1).slice(), way = this.draw(3).slice(), p = this.draw(2);
        for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const l = seen[p[i + 3] - 1], q = key((p[i] / 255 - .5) * BOX[0] * 2, p[i + 1] / 255 * BOX[1], (p[i + 2] / 255 - .5) * BOX[0] * 2); if (out && this.ids[p[i + 3] - 1] === "skin") continue; if (l && !way[i + 3]) { if (p[i + 1] / 255 * BOX[1] > .72 === y > .72) backs[p[i + 3] - 1].add(q); /* not from below, in under a hem */ } else if (l) { l.set(q, Math.max(l.get(q) || 0, how[i + 2] / 255 * 8)); const w = ways[p[i + 3] - 1]; w.set(q, (w.get(q) || 0) | 1 << (+!!way[i] + 2 * +!!way[i + 1] + 4 * +!!way[i + 2])); } } } }
    slot.cheer_ = move; const near: number[][] = []; for (let a = -NEAR; a <= NEAR; a++) for (let b = -NEAR; b <= NEAR; b++) for (let c = -NEAR; c <= NEAR; c++) { const l = Math.hypot(a, b, c); if (l <= NEAR) near.push([a, b, c, l]); } near.sort((a, b) => a[3] - b[3]);
    for (const [j, id] of this.ids.entries()) { const g = f.mesh[id].geometry, p = g.getAttribute("rest") || g.getAttribute("position"), h = g.getAttribute("hid"), n = g.getAttribute("normal"); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const J = j + 100 * h.getZ(i); let far = DEEP, long = 1; for (const [a, b, c, l] of near) { const at = key(x + a * CELL, y + b * CELL, z + c * CELL), q = seen[J].get(at); if (q == null || !this.faces(ways[J].get(at)!, n.getX(i), n.getY(i), n.getZ(i))) continue; far = Math.min(far, Math.max(0, l - 1) * CELL); if (l < 2) long = Math.max(long, q); else break; } h.setXY(i, far, long);
      if (near.some(([a, b, c, l]) => l <= 2 && backs[J].has(key(x + a * CELL, y + b * CELL, z + c * CELL)))) g.getAttribute("bak").setX(i, 1); } h.needsUpdate = true; (g.getAttribute("bak") as THREE.BufferAttribute).needsUpdate = true; }
  }
  /* 1 for the points within EDGE of an edge of the cloth: where it ends, and where it is turned in for a hem */
  private rims = new WeakMap<THREE.BufferAttribute, Uint8Array>();
  private rim(g: THREE.BufferGeometry) {
    const p = g.getAttribute("rest") as THREE.BufferAttribute, t = g.index!, was = this.rims.get(p); if (was) return was; const ids = new Map<string, number>(), one = Int32Array.from({length: p.count}, (_, i) => { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v / 2e-5)).join(), o = ids.get(k); if (o != null) return o; ids.set(k, i); return i; });
    const edges = new Map<number, number[]>(), way = [0, 1, 2].map(() => new V()), N: THREE.Vector3[] = []; for (let i = 0; i < t.count; i += 3) { way.forEach((v, k) => v.fromBufferAttribute(p, t.getX(i + k))); N.push(way[1].clone().sub(way[0]).cross(way[2].clone().sub(way[0])).normalize()); for (let k = 0; k < 3; k++) { const a = one[t.getX(i + k)], b = one[t.getX(i + (k + 1) % 3)], e = Math.min(a, b) * p.count + Math.max(a, b), l = edges.get(e); if (l) l.push(i / 3); else edges.set(e, [i / 3]); } }
    const on = new Uint8Array(p.count); for (const [e, l] of edges) if (l.length === 1 || l.length === 2 && N[l[0]].dot(N[l[1]]) < -.2) { on[Math.floor(e / p.count)] = 1; on[e % p.count] = 1; } 
    const cell = (i: number, a = 0, b = 0, c = 0) => (Math.floor(p.getX(i) / EDGE) + a + 512) * 1048576 + (Math.floor(p.getY(i) / EDGE) + b) * 1024 + Math.floor(p.getZ(i) / EDGE) + c + 512, lie = new Map<number, number[]>(); for (let i = 0; i < on.length; i++) if (on[i]) { const l = lie.get(cell(i)); if (l) l.push(i); else lie.set(cell(i), [i]); }
    const out = on.map((_, i) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const j of lie.get(cell(i, a, b, c)) || []) if (Math.hypot(p.getX(i) - p.getX(j), p.getY(i) - p.getY(j), p.getZ(i) - p.getZ(j)) < EDGE) return 1; return 0; }); this.rims.set(p, out); return out;
  }
  /* does something that faces the same way as (x, y, z) lie there? `mask` has one bit for each of the eight ways between the axes. The inside of a hem lies a few millimetres from its outside, but faces the other way */
  private faces(mask: number, x: number, y: number, z: number) { for (let k = 0; k < 8; k++) if (mask >> k & 1 && (k & 1 ? x : -x) + (k & 2 ? y : -y) + (k & 4 ? z : -z) > .2) return true; return false; }
  private dress(look: Partial<L.Look3>) { if (this.look === look) return this; this.look = look; this.f.wear(L.clean({...L.START, ...look})); this.f.bare(false); for (const e of this.f.eyes) e.visible = false; if (this.f.hairs) this.f.hairs.visible = false; return this; }
  wear(look: Partial<L.Look3>) { this.dress({...look}); this.mark(); this.hide(); return this.ids; }
  /* the pictures are drawn by a figure of their own: when one renderer did both, the body was measured wrongly after a picture and a change from boy to girl */
  private eye?: Check;
  picture(q: Pick<Fault, "t" | "turn" | "low"> & Partial<Fault>, size = 300, see = .5) { return (this.eye ||= new Check(this.d)).dress(this.look).shot(q, size, see); }
  /* the faults of one moment from one side */
  at(t: number, turn: number, low: boolean, least: number, pose = () => show(this.f, t, -turn * RAD)): Omit<Fault, "row" | "k" | "t">[] {
    pose(); this.aim(low ? .56 : 1.16); this.turn(turn); const p = this.draw(1), N = W * W, id = (i: number) => p[i * 4], front = (i: number) => p[i * 4 + 1] >= 128, hid = (i: number) => p[i * 4 + 1] % 128 > 95, mm = (SEE / W * 1000) ** 2, out: Omit<Fault, "row" | "k" | "t">[] = [], done = new Uint8Array(N), all_ = Array.from({length: 200}, (_, i) => (this.ids[i % 100] || "") + (i < 100 ? "" : " tights")), cloth = all_.map((n, i) => i < 100 && CLOTH.test(n)), over = all_.map((n, i) => i < 100 && OVER.test(n));
    /* 0 = nothing of the kind, else what kind of fault this point may belong to */
    const kind = (i: number) => { const n = id(i) - 1; if (n < 0) return 0; if (!front(i)) return cloth[n] && p[i * 4 + 3] % 100 < 25 ? 2 : 0; if (cloth[n] && !hid(i) && p[i * 4 + 2] / 255 * 8 > TORN) return 3; return hid(i) ? 1 : 0; };
    for (let i = 0; i < N; i++) {
      const k = kind(i); if (!k || done[i]) continue; const me = id(i), todo = [i]; done[i] = 1; let n = 0, X = 0, Y_ = 0, much = 0, all = 0, own = 0, back = 0, none = 0, edge = 0; const by: Record<number, number> = {};
      while (todo.length) { const o = todo.pop()!, x = o % W, y = (o - x) / W; n++; X += x; Y_ += y; much = Math.max(much, p[o * 4 + 2] / 255 * 8);
        for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (a < 0 || b < 0 || a >= W || b >= W) continue; const e = b * W + a, m = id(e); if (m === me && kind(e) === k) { if (!done[e]) { done[e] = 1; todo.push(e); } continue; } all++; if (!m) none++; else if (m === me && (k !== 2 || front(e) && !hid(e))) { own++; if (p[e * 4 + 3] > 180) edge++; } else if (!front(e) || m === me) back++; else by[m] = (by[m] || 0) + 1; } }
      if (n * mm < least) continue; const [who, share] = Object.entries(by).filter(([q]) => over[+q - 1]).sort((a, b) => b[1] - a[1])[0] || ["0", 0], solid = Math.max(1, all - none);
      const bad = k === 1 ? share / solid > .6 && share / all > .35 && own / all < .12 && back / all < .15 : k === 2 ? own / all > .85 && edge / all < .3 : n * mm > least * 2;
      if (bad) out.push({turn, what: (["", "through", "inside", "drawn"] as const)[k] as Fault["what"], piece: all_[me - 1], by: k === 1 ? all_[+who - 1] : "", mm: Math.round(n * mm), much: +much.toFixed(1), x: X / n / W, y: 1 - Y_ / n / W, w: Math.sqrt(n) / W, low: +low});
    }
    return out;
  }
  private skirt() { return this.ids.some(n => (this.f.d.h.items[n]?.stride ?? 1) < 1); }
  run(which: ("up" | "low")[], turns: number[], least: number, ways = [1]): Fault[] {
    const out: Fault[] = []; for (const [i, r] of ROWS.entries()) if (which.includes(r.on) && !(r.seat && this.skirt())) for (const k of ways) for (const turn of turns) for (const q of this.at(when(i, k), turn, r.on === "low", least)) out.push({...q, row: r.id, k, t: when(i, k)});
    return out;
  }
  /* the same moment as the page shows it, with a ring round the place, `size` pixels wide */
  private shot(q: Pick<Fault, "t" | "turn" | "low"> & Partial<Fault>, size: number, see: number) {
    const {r, s, cam} = this.st, c = document.createElement("canvas"), g = (c.width = c.height = size, c.getContext("2d")!); show(this.f, q.t, -q.turn * RAD); r.setSize(size * 2, size * 2, false); const y0 = q.low ? .56 : 1.16;
    this.aim(y0); if (q.x != null) { const k = SEE / see, cut = (v: number) => Math.max(0, Math.min(1 - 1 / k, v - .5 / k)); cam.setViewOffset(size * 2 * k, size * 2 * k, cut(q.x) * size * 2 * k, cut(q.y!) * size * 2 * k, size * 2, size * 2); const ax = (q.x - cut(q.x)) * k * size, ay = (q.y! - cut(q.y!)) * k * size; this.turn(q.turn); r.render(s, cam); cam.clearViewOffset();
      g.fillStyle = "#cfe0f6"; g.fillRect(0, 0, size, size); g.drawImage(r.domElement, 0, 0, size, size); g.strokeStyle = "#e0002a"; g.lineWidth = 2.5; g.beginPath(); g.arc(ax, ay, Math.max(12, q.w! * k * size * .9 + 8), 0, 7); g.stroke(); }
    else { this.turn(q.turn); r.render(s, cam); g.fillStyle = "#cfe0f6"; g.fillRect(0, 0, size, size); g.drawImage(r.domElement, 0, 0, size, size); }
    return c;
  }
  /* every row at its end, from one side, as one sheet: to look at the movement itself */
  sheet(which: ("up" | "low")[], turn: number, size: number, cols: number) {
    const rows = ROWS.map((r, i) => [r, i] as const).filter(([r]) => which.includes(r.on)), c = document.createElement("canvas"), g = (c.width = size * cols, c.height = (size + 16) * Math.ceil(rows.length / cols), c.getContext("2d")!); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    rows.forEach(([r, i], j) => { const x = j % cols * size, y = Math.floor(j / cols) * (size + 16); g.drawImage(this.picture({t: when(i), turn, low: +(r.on === "low")}, size), x, y); g.fillStyle = "#222"; g.font = "11px sans-serif"; g.fillText(r.id, x + 4, y + size + 12); }); return c.toDataURL("image/png");
  }
}
