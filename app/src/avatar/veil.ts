/* A leg never comes out through a skirt. In a long step a foot is put across, in front of the other knee, and there the shin goes through the cloth that hangs on the other leg. The cloth can't be pushed out of
   its way: drawn that wide it folds over itself. So what comes out is left away. Just before the legs are drawn, the cloth alone is drawn into a picture that nobody sees: how far away it is at every point, and
   which side of it is turned to us. Where the outside of the cloth lies close behind a leg, the leg has come through it, and is not drawn there. Before the inside of the cloth, under a hem that has risen and in
   a slit, the leg is seen as before. Only while the skirt is led round the legs (moves/skirt.ts): a figure that stands is drawn as ever. */
import * as THREE from "three";
import type {Uniforms} from "./shade";
/* so far out (metres) a leg comes at most; what lies further behind it is something else, such as the skirt behind a lifted foot */
const OUT = .20, LOW = .20;
/* distances are stored in 16 bits, from NEAR to NEAR + DEEP metres before the camera */
const DEEP = 6;
const AROUND = .012, RING = 32;
/* a leg behind which the hem lies has not come through but out under it, when it is so much higher up (in the stance) than that hem */
const SLIP = .08;
export const noVeil = (): Uniforms => ({veil: {value: null}, veilK: {value: new THREE.Vector4()}, veilY: {value: new THREE.Vector3()}});
/* the legs: of the skin what lies under the hips and is no hand, of a piece the tights in it (tint.b) */
const LEGS = {skin: "abs(vRest.x) < .20 && vRest.y < .80", tights: "vTint.b > .5"};
/* veilK = how many pixels AROUND is (0 = off), NEAR, and the corner of the picture on the canvas. veilY = how high on the leg that begins (in the stance): below it the leg is seen. x = before the back of the skirt,
   y and z = the left and the right leg before the front of it, where a knee that is still inside the hem is covered too (`Veil.legs`).
   Nine points decide together, or a fold would leave a sliver of the leg, and a thin hem would be drawn across it. Where there is no cloth at all behind the leg it stays, or one would look through the figure */
export const VEIL = "uniform sampler2D veil; uniform vec4 veilK; uniform vec3 veilY;\n";
export const through = (legs: keyof typeof LEGS) => `if (veilK.x > 0. && ${LEGS[legs]}) {
  ivec2 most = textureSize(veil, 0) - 1; vec2 p = gl_FragCoord.xy - veilK.zw; float n = 0.; vec2 from = vec2(veilY.x, vRest.x > 0. ? veilY.y : veilY.z), reach = ${OUT} * smoothstep(from, from + .06, vRest.yy);
  if (texelFetch(veil, clamp(ivec2(p), ivec2(0), most), 0).a > .5) for (int i = 0; i < 9; i++) {
    vec4 q = texelFetch(veil, clamp(ivec2(p + veilK.x * vec2(i % 3 - 1, i / 3 - 1)), ivec2(0), most), 0); float behind = veilK.y + (q.r * 255. * 256. + q.g * 255.) / 65535. * ${DEEP}. - vViewPosition.z;
    if (q.b > max(0., vRest.y - ${SLIP}) && behind < (q.a < .9 ? reach.y : reach.x) && (i != 4 || behind > -.006)) n++; }
  if (n > 4.) discard; }\n`;
/* the inside of a hem is a ring of its own, a few millimetres in. In a wide step it can come through the outside: where its back is turned to us it is drawn as if it lay 1.5 cm further in, behind the outside. A piece without the attribute has 0 */
export const LINING = "if (lining > .5) { vec4 deep = projectionMatrix * (mvPosition - vec4(0., 0., .015 * smoothstep(.1, -.1, dot(vNormal, -normalize(mvPosition.xyz))), 0.)); gl_Position.z = deep.z / deep.w * gl_Position.w; }";
/* what lies under the skirt throws no shadow on it: the cloth has its own */
const shadows = Object.fromEntries((Object.keys(LEGS) as (keyof typeof LEGS)[]).map(legs => [legs, (u: Uniforms) => {
  const m = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking}); m.customProgramCacheKey = () => "veil " + legs;
  m.onBeforeCompile = s => {
    s.uniforms.veilY = u.veilY; const out = "varying vec3 vRest; varying vec4 vTint;\n"; s.vertexShader = ("attribute vec3 rest; attribute vec4 tint;\n" + out + s.vertexShader).replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = rest; vTint = tint;");
    s.fragmentShader = ("uniform vec3 veilY;\n" + out + s.fragmentShader).replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\nif (${LEGS[legs]} && vRest.y > veilY.x + .03) discard;`);
  }; return m;
}]));
const cloth = new THREE.ShaderMaterial({side: THREE.DoubleSide, blending: THREE.NoBlending, uniforms: {near: {value: 0}, hem: {value: 0}},
  vertexShader: "attribute float outer; attribute vec3 rest; varying float vOuter; varying float far; varying float high; varying float front; uniform float hem; void main() { vOuter = outer; front = rest.z + .03; high = rest.y + smoothstep(hem + .03, hem + .07, rest.y); vec4 p = modelViewMatrix * vec4(position, 1.); far = -p.z; gl_Position = outer < 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * p; }",
  fragmentShader: `uniform float near; varying float vOuter; varying float far; varying float high; varying float front; void main() { float d = clamp((far - near) / ${DEEP}., 0., 1.) * 65535., a = floor(d / 256.); gl_FragColor = vec4(a / 255., floor(d - a * 256.) / 255., (gl_FrontFacing ? vOuter > .75 : vOuter < .25) ? clamp(high, .01, 1.) : 0., front > 0. ? .75 : 1.); }`});
/* for every point of a skirt whether the front of its triangles is the outside of the cloth (1), or the inside (0: the inside of a hem is a ring of its own, turned round), or neither (.5: the narrow edge between them, a button), or whether it is no cloth but tights (-1). `tights` = [first corner, how many] */
export function sides(g: THREE.BufferGeometry, tights: number[][]): THREE.BufferAttribute {
  const t = g.index!.array, p = g.getAttribute("rest"), n = p.count, of = new Int32Array(n).map((_, i) => i), top = (i: number) => { while (of[i] !== i) i = of[i] = of[of[i]]; return i; };
  for (let i = 0; i < t.length; i += 3) { const a = top(t[i]); of[top(t[i + 1])] = a; of[top(t[i + 2])] = a; }
  /* how much of the cloth at each point faces away from the middle of the body, and how much cloth there is; then the same for each piece that hangs together, and how low it hangs */
  const face = new Float32Array(n), all = new Float32Array(n), Face = new Float32Array(n), All = new Float32Array(n), low = new Float32Array(n).fill(9), v = [0, 1, 2].map(() => new THREE.Vector3());
  for (let i = 0; i < t.length; i += 3) {
    v.forEach((q, k) => q.fromBufferAttribute(p, t[i + k])); const x = (v[0].x + v[1].x + v[2].x) / 3, z = (v[0].z + v[1].z + v[2].z) / 3 + .026; v[1].sub(v[0]); v[2].sub(v[0]); v[1].cross(v[2]);
    const a = v[1].length(), q = (v[1].x * x + v[1].z * z) / (Math.hypot(x, z) || 1); for (let c = 0; c < 3; c++) { face[t[i + c]] += q; all[t[i + c]] += a; }
  }
  for (let i = 0; i < n; i++) { const k = top(i); Face[k] += face[i]; All[k] += all[i]; low[k] = Math.min(low[k], p.getY(i)); }
  /* a piece has one outside. One that is bent round, such as a knitted band, has both sides in it, and there each point goes by itself; a sleeve does not count */
  const side = (f: number, a: number) => f < -.2 * a ? 0 : f > .2 * a ? 1 : .5, out = new Float32Array(n);
  for (let i = 0; i < n; i++) { const k = top(i); out[i] = Math.abs(Face[k]) > .6 * All[k] ? side(Face[k], All[k]) : low[k] < .70 ? side(face[i], all[i]) : .5; } for (const [a, k] of tights) for (let i = a; i < a + k; i++) out[t[i]] = -1;
  return new THREE.BufferAttribute(out, 1);
}
/* the inside of a hem (0 in `sides`) */
export const lining = (outer: THREE.BufferAttribute) => new THREE.BufferAttribute(Float32Array.from(outer.array, v => v === 0 ? 1 : 0), 1);
const size = new THREE.Vector4(), clear = new THREE.Color(), at = new THREE.Vector3();
/* the picture of the skirts `cloths` (where each is, and the whole of it with an attribute `outer`), made again before each time that legs are drawn. on = the uniforms of the legs' materials */
export class Veil {
  private scene = new THREE.Scene(); private to = new THREE.WebGLRenderTarget(1, 1, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false}); private on: [THREE.Mesh, Uniforms, THREE.Material][] = [];
  /* `legs` = the meshes with legs in them and their uniforms. hem = how high it is in the stance, short = 1 for a skirt that the thighs carry. In a long one the shin comes through as well, up to LOW metres under the hem;
     but never what is seen above the shoe or its sock, or the shoe would stand there empty */
  constructor(cloths: {mesh: THREE.Mesh; whole: THREE.BufferGeometry}[], legs: [THREE.Mesh, Uniforms][], private hem: number, short: number, shoe?: THREE.Mesh) {
    let rim = 0; if (shoe) { const p = shoe.geometry.getAttribute("rest"), i = shoe.geometry.index!, all = shoe.geometry.groups; for (const {start, count} of all.length ? all : [{start: 0, count: i.count}]) for (let q = start; q < start + count; q++) rim = Math.max(rim, p.getY(i.getX(q))); } this.from = [LOW * (1 - short), LOW].map(low => Math.max(rim + .01, hem - low));
    for (const c of cloths) { const m = new THREE.Mesh(c.whole, cloth); m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; m.userData.of = c.mesh; this.scene.add(m); }
    this.scene.matrixWorldAutoUpdate = false; for (const [m, u] of legs) { u.veilY.value.setScalar(this.from[0]); this.on.push([m, u, shadows[m.name === "skin" ? "skin" : "tights"](u)]); m.onBeforeRender = (r, _, cam, g, __, part) => { /* not when the figure is drawn for its shadow on the ground (ground.ts) */ if (this.live && (cam as THREE.PerspectiveCamera).isPerspectiveCamera && (!part || part as unknown === g.groups[0])) this.draw(r, cam, u); }; }
  }
  private draw(r: THREE.WebGLRenderer, cam: THREE.Camera, u: Uniforms) {
    const was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, alpha = r.getClearAlpha(); r.getClearColor(clear); r.getCurrentViewport(size); if (this.to.width !== size.z || this.to.height !== size.w) this.to.setSize(size.z, size.w);
    let mid = 9; for (const m of this.scene.children) { m.matrixWorld.copy(m.userData.of.matrixWorld); mid = -at.setFromMatrixPosition(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse).z; } const near = mid - DEEP / 2, P = cam.projectionMatrix.elements;
    cloth.uniforms.near.value = near; cloth.uniforms.hem.value = this.hem; u.veil.value = null; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.to); r.setClearColor(0, 0); r.clear(); r.render(this.scene, cam); r.setRenderTarget(was); r.setClearColor(clear, alpha); r.shadowMap.autoUpdate = auto;
    u.veil.value = this.to.texture; u.veilK.value.set(AROUND * size.w / 2 * P[5] / (P[15] || mid), near, size.x, size.y);
  }
  /* the hem as it hangs now, seen from above: for each of RING directions its lowest point on the outside. A leg that is just going through it has its middle at most a leg's thickness inside: such a knee is covered down to below the
     hem of a short skirt. Further in nothing comes out; and once its middle is outside, or the hem has risen above the knee, the leg has stepped out under it and is seen */
  legs(bones: Record<string, THREE.Bone>, root: THREE.Object3D) {
    if (this.from[0] === this.from[1]) return; const inv = this.inv.copy(root.matrixWorld).invert();
    this.ring ||= this.scene.children.flatMap(c => { const g = (c as THREE.Mesh).geometry, rest = g.getAttribute("rest"), outer = g.getAttribute("outer"), low = new Int32Array(RING).fill(-1); for (let i = 0; i < rest.count; i++) if (outer.getX(i) === 1) { const a = Math.floor((Math.atan2(rest.getX(i), rest.getZ(i) + .026) / Math.PI / 2 + .5) * RING) % RING; if (low[a] < 0 || rest.getY(i) < rest.getY(low[a])) low[a] = i; } return [...low].filter(i => i >= 0).map(i => ({of: c, i, p: new THREE.Vector3()})); });
    for (const q of this.ring) q.p.fromBufferAttribute((q.of as THREE.Mesh).geometry.getAttribute("position"), q.i).setY(q.p.y + q.of.userData.of.position.y);
    const w = ["L", "R"].map(s => {
      const [hip, knee, foot] = ["leg", "shin", "foot"].map((n, i) => this.at[i].setFromMatrixPosition(bones[n + s].matrixWorld).applyMatrix4(inv)); let {x, y, z} = knee;
      for (let k = 0; k < 4; k++) { let W = 0, Y = 0; for (const {p} of this.ring!) { const w = 1 / (.0004 + (p.x - x) ** 2 + (p.z - z) ** 2); W += w; Y += w * p.y; } y = Y / W; const [a, b] = y > knee.y ? [hip, knee] : [knee, foot], u = Math.max(0, Math.min(1, (a.y - y) / (a.y - b.y || 1))); x = a.x + (b.x - a.x) * u; z = a.z + (b.z - a.z) * u; }
      let inside = false, near = 9; this.ring!.forEach(({p}, i, all) => { const o = all[(i + all.length - 1) % all.length].p, dx = o.x - p.x, dz = o.z - p.z, u = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz || 1))); if ((p.z > z) !== (o.z > z) && x < dx * (z - p.z) / dz + p.x) inside = !inside; near = Math.min(near, Math.hypot(x - p.x - dx * u, z - p.z - dz * u)); });
      return inside ? THREE.MathUtils.smoothstep(near, .005, .025) * (1 - THREE.MathUtils.smoothstep(near, .045, .06)) * THREE.MathUtils.smoothstep(knee.y - y, 0, .03) : 0; });
    for (const [, u] of this.on) u.veilY.value.set(this.from[0], ...w.map(k => this.from[0] + (this.from[1] - this.from[0]) * k));
  }
  private ring: {of: THREE.Object3D; i: number; p: THREE.Vector3}[] | null = null; private from: number[]; private at = [0, 1, 2].map(() => new THREE.Vector3()); private inv = new THREE.Matrix4();
  live = false;
  show(on: boolean) { this.live = on; for (const [m, u, s] of this.on) { m.customDepthMaterial = on ? s : undefined; if (!on) { u.veil.value = null; u.veilK.value.x = 0; } } }
  dispose() { this.show(false); this.to.dispose(); for (const [, , s] of this.on) s.dispose(); }
}
