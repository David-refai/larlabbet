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
const AROUND = .012;
/* a leg behind which the hem lies has not come through but out under it, when it is so much higher up (in the stance) than that hem */
const SLIP = .08;
export const noVeil = (): Uniforms => ({veil: {value: null}, veilK: {value: new THREE.Vector4()}, veilY: {value: 0}});
/* the legs: of the skin what lies under the hips and is no hand, of a piece the tights in it (tint.b) */
const LEGS = {skin: "abs(vRest.x) < .20 && vRest.y < .80", tights: "vTint.b > .5"};
/* veilK = how many pixels AROUND is (0 = off), NEAR, and the corner of the picture on the canvas. veilY = how high on the leg that begins (in the stance): below it the leg is seen.
   Nine points decide together, or a fold would leave a sliver of the leg, and a thin hem would be drawn across it. Where there is no cloth at all behind the leg it stays, or one would look through the figure */
export const VEIL = "uniform sampler2D veil; uniform vec4 veilK; uniform float veilY;\n";
export const through = (legs: keyof typeof LEGS) => `if (veilK.x > 0. && ${LEGS[legs]}) {
  ivec2 most = textureSize(veil, 0) - 1; vec2 p = gl_FragCoord.xy - veilK.zw; float n = 0., reach = ${OUT} * smoothstep(veilY, veilY + .06, vRest.y);
  if (texelFetch(veil, clamp(ivec2(p), ivec2(0), most), 0).a > .5) for (int i = 0; i < 9; i++) {
    vec4 q = texelFetch(veil, clamp(ivec2(p + veilK.x * vec2(i % 3 - 1, i / 3 - 1)), ivec2(0), most), 0); float behind = veilK.y + (q.r * 255. * 256. + q.g * 255.) / 65535. * ${DEEP}. - vViewPosition.z;
    if (q.b > max(0., vRest.y - ${SLIP}) && behind < reach && (i != 4 || behind > -.006)) n++; }
  if (n > 4.) discard; }\n`;
/* what lies under the skirt throws no shadow on it: the cloth has its own */
const shadows = Object.fromEntries((Object.keys(LEGS) as (keyof typeof LEGS)[]).map(legs => [legs, (u: Uniforms) => {
  const m = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking}); m.customProgramCacheKey = () => "veil " + legs;
  m.onBeforeCompile = s => {
    s.uniforms.veilY = u.veilY; const out = "varying vec3 vRest; varying vec4 vTint;\n"; s.vertexShader = ("attribute vec3 rest; attribute vec4 tint;\n" + out + s.vertexShader).replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = rest; vTint = tint;");
    s.fragmentShader = ("uniform float veilY;\n" + out + s.fragmentShader).replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\nif (${LEGS[legs]} && vRest.y > veilY + .03) discard;`);
  }; return m;
}]));
const cloth = new THREE.ShaderMaterial({side: THREE.DoubleSide, blending: THREE.NoBlending, uniforms: {near: {value: 0}, hem: {value: 0}},
  vertexShader: "attribute float outer; attribute vec3 rest; varying float vOuter; varying float far; varying float high; uniform float hem; void main() { vOuter = outer; high = rest.y + smoothstep(hem + .03, hem + .07, rest.y); vec4 p = modelViewMatrix * vec4(position, 1.); far = -p.z; gl_Position = outer < 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * p; }",
  fragmentShader: `uniform float near; varying float vOuter; varying float far; varying float high; void main() { float d = clamp((far - near) / ${DEEP}., 0., 1.) * 65535., a = floor(d / 256.); gl_FragColor = vec4(a / 255., floor(d - a * 256.) / 255., (gl_FrontFacing ? vOuter > .75 : vOuter < .25) ? clamp(high, .01, 1.) : 0., 1.); }`});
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
const size = new THREE.Vector4(), clear = new THREE.Color(), at = new THREE.Vector3();
/* the picture of the skirts `cloths` (each with an attribute `outer`), made again before each time that legs are drawn. on = the uniforms of the legs' materials */
export class Veil {
  private scene = new THREE.Scene(); private to = new THREE.WebGLRenderTarget(1, 1, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false}); private on: [THREE.Mesh, Uniforms, THREE.Material][] = [];
  /* `legs` = the meshes with legs in them and their uniforms. hem = how high it is in the stance, short = 1 for a skirt that the thighs carry. In a long one the shin comes through as well, up to LOW metres under the hem;
     but never what is seen above the shoe or its sock, or the shoe would stand there empty */
  constructor(cloths: THREE.Mesh[], legs: [THREE.Mesh, Uniforms][], private hem: number, short: number, shoe?: THREE.Mesh) {
    let rim = 0; if (shoe) { const p = shoe.geometry.getAttribute("rest"), i = shoe.geometry.index!, all = shoe.geometry.groups; for (const {start, count} of all.length ? all : [{start: 0, count: i.count}]) for (let q = start; q < start + count; q++) rim = Math.max(rim, p.getY(i.getX(q))); } const from = Math.max(rim + .01, hem - LOW * (1 - short));
    for (const c of cloths) { const m = new THREE.Mesh(c.geometry, cloth); m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; m.userData.of = c; this.scene.add(m); }
    this.scene.matrixWorldAutoUpdate = false; for (const [m, u] of legs) { u.veilY.value = from; this.on.push([m, u, shadows[m.name === "skin" ? "skin" : "tights"](u)]); m.onBeforeRender = (r, _, cam, g, __, part) => { if (this.live && (!part || part as unknown === g.groups[0])) this.draw(r, cam, u); }; }
  }
  private draw(r: THREE.WebGLRenderer, cam: THREE.Camera, u: Uniforms) {
    const was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, alpha = r.getClearAlpha(); r.getClearColor(clear); r.getCurrentViewport(size); if (this.to.width !== size.z || this.to.height !== size.w) this.to.setSize(size.z, size.w);
    let mid = 9; for (const m of this.scene.children) { m.matrixWorld.copy(m.userData.of.matrixWorld); mid = -at.setFromMatrixPosition(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse).z; } const near = mid - DEEP / 2, P = cam.projectionMatrix.elements;
    cloth.uniforms.near.value = near; cloth.uniforms.hem.value = this.hem; u.veil.value = null; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.to); r.setClearColor(0, 0); r.clear(); r.render(this.scene, cam); r.setRenderTarget(was); r.setClearColor(clear, alpha); r.shadowMap.autoUpdate = auto;
    u.veil.value = this.to.texture; u.veilK.value.set(AROUND * size.w / 2 * P[5] / (P[15] || mid), near, size.x, size.y);
  }
  live = false;
  show(on: boolean) { this.live = on; for (const [m, u, s] of this.on) { m.customDepthMaterial = on ? s : undefined; if (!on) { u.veil.value = null; u.veilK.value.x = 0; } } }
  dispose() { this.show(false); this.to.dispose(); for (const [, , s] of this.on) s.dispose(); }
}
