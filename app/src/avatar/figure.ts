/* The pupil's own figure in 3D (three.js). The meshes are sculpted by tools/avatar (Python) and packed in body/avatar.bin:
   one skeleton, a head and body, and separate pieces for hair, clothes and glasses that all follow the same skeleton.
   A look is a small record of choices, so it is cheap to store, to sync and later to show for a friend. */
import * as THREE from "three";
import {RoomEnvironment} from "three/examples/jsm/environments/RoomEnvironment.js";
import {SKIN, HAIRC, EYEC, CLOTH, HEIGHT, type Look3} from "./look";

type MeshInfo = {n: number; t: number; lo: number[]; sc: number[]; p: number; nm: number; c: number; si: number; sw: number; i: number; uv?: number; mo?: Record<string, [number, number]>};
type Item = {slot: string; mat: string; hides?: string[]};
type Head = {meshes: Record<string, MeshInfo>; bones: [string, string | null, number[]][]; items: Record<string, Item>; eye: number[]; er: number};
export type Data = {h: Head; geo: Record<string, THREE.BufferGeometry>};

/* arrays are stored as differences to the row before, with the byte planes apart (tools/avatar/pack.py) */
function rows(raw: Uint8Array, at: number, n: number, k: number, bytes: 1 | 2) {
  const out = bytes === 2 ? new Uint16Array(n * k) : new Uint8Array(n * k), N = n * k;
  for (let c = 0; c < k; c++) for (let i = 0, v = 0; i < n; i++) { const s = c * n + i; v += raw[at + s] + (bytes === 2 ? raw[at + N + s] * 256 : 0); v &= bytes === 2 ? 65535 : 255; out[i * k + c] = v; }
  return out;
}
export async function unpack(buf: ArrayBuffer): Promise<Data> {
  const all = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const n = new DataView(all).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(all, 4, n))) as Head, raw = new Uint8Array(all, 4 + n);
  const geo: Data["geo"] = {};
  for (const [k, m] of Object.entries(h.meshes)) {
    const g = new THREE.BufferGeometry(), q = rows(raw, m.p, m.n, 3, 2), pos = new Float32Array(m.n * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = m.lo[i % 3] + q[i] / 65520 * m.sc[i % 3];
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("rest", new THREE.BufferAttribute(pos, 3));
    const nm = new Int8Array(rows(raw, m.nm, m.n, 3, 1).buffer), n4 = new Int8Array(m.n * 4); for (let i = 0; i < m.n; i++) for (let a = 0; a < 3; a++) n4[i * 4 + a] = nm[i * 3 + a];
    g.setAttribute("normal", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(n4, 4), 3, 0, true));
    g.setAttribute("tint", new THREE.BufferAttribute(rows(raw, m.c, m.n, 4, 1), 4, true));
    g.setAttribute("skinIndex", new THREE.BufferAttribute(rows(raw, m.si, m.n, 4, 1), 4));
    g.setAttribute("skinWeight", new THREE.BufferAttribute(rows(raw, m.sw, m.n, 4, 1), 4, true));
    if (m.uv != null) g.setAttribute("huv", new THREE.BufferAttribute(rows(raw, m.uv, m.n, 2, 2), 2, true));
    g.setIndex(new THREE.BufferAttribute(rows(raw, m.i, m.t, 1, 2), 1));
    if (m.mo) {
      g.morphTargetsRelative = true; g.morphAttributes.position = [];
      for (const [name, [r, at]] of Object.entries(m.mo)) {
        const s = new Int16Array(rows(raw, at, m.n, 3, 2).buffer), b = new THREE.BufferAttribute(Float32Array.from(s, x => x / 32767 * r), 3);
        b.name = name; g.morphAttributes.position.push(b);
      }
    }
    geo[k] = g;
  }
  return {h, geo};
}

/* ---------- materials ---------- */
/* tint.r = light in the folds, tint.g = how much of the second colour, tint.b = the third, tint.a = extra (freckles area) */
const NOISE = `
varying vec3 vRest; varying vec4 vTint; uniform vec3 colB; uniform vec3 colC; uniform float weave;
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y), mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
`;
type Kind = "skin" | "cloth" | "stripe" | "marine" | "denim" | "knit" | "hair" | "buzz" | "rubber" | "plain";
const mats = new WeakMap<THREE.Material, Record<string, THREE.IUniform>>();
export function material(kind: Kind) {
  const m = new THREE.MeshPhysicalMaterial({roughness: .8, envMapIntensity: 1});
  if (kind === "skin") { m.roughness = .52; m.sheen = .35; m.sheenRoughness = .5; m.sheenColor.set("#ff9d7a"); m.clearcoat = .08; m.clearcoatRoughness = .5; }
  const cloth = kind === "cloth" || kind === "stripe" || kind === "marine"; if (cloth || kind === "knit" || kind === "denim") { m.roughness = .88; m.sheen = .5; m.sheenRoughness = .6; m.sheenColor.set("#ffffff").multiplyScalar(.25); }
  if (kind === "hair") { m.roughness = .46; m.sheen = .25; m.sheenColor.set("#ffffff").multiplyScalar(.2); m.side = THREE.DoubleSide; }
  if (kind === "rubber") m.roughness = .55; if (kind === "buzz") m.roughness = .95;
  if (kind === "plain") m.roughness = .4;
  if (kind !== "skin" && kind !== "hair") m.side = THREE.DoubleSide;
  const u: Record<string, THREE.IUniform> = {colB: {value: new THREE.Color("#fff")}, colC: {value: new THREE.Color("#222")}, weave: {value: 1}, freck: {value: 0}};
  mats.set(m, u);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 tint; attribute vec3 rest; varying vec3 vRest; varying vec4 vTint;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = rest; vTint = tint;");
    const fold = kind === "skin" ? "vec3(1.) - (1. - vTint.r) * vec3(.42, .72, .78)" : "vec3(mix(.42, 1., vTint.r))";
    let col = "", bump = "";
    if (kind === "skin") {
      col = `diffuseColor.rgb = mix(diffuseColor.rgb, colB, vTint.g);
        diffuseColor.rgb = mix(diffuseColor.rgb, colC, vTint.b * .55);
        vec2 fc = vRest.xy * 118., fi = floor(fc); float fd = length(fract(fc) - .5 - .5 * (vec2(h31(vec3(fi, 1.)), h31(vec3(fi, 2.))) - .5)), fs = h31(vec3(fi, 3.));
        float fr = smoothstep(.10 + .12 * fs, .04 + .10 * fs, fd) * step(.35, fs) * vTint.a * freck; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.68, .50, .40), fr * .8);`;
    } else if (kind === "hair") {
      /* on a lock the strands follow its length; on the cap under the locks (tint.b) they run down from the crown */
      col = `vec3 sc = mix(vec3(vUvH.x * 26., vUvH.y * 1.5, 1.), vec3(atan(vRest.x, vRest.z + .012) * 34., vRest.y * 5., 3.), step(.5, vTint.b));
        float st = n3(sc) * .6 + n3(sc * vec3(2.3, 2., 1.) + 7.) * .4; diffuseColor.rgb *= mix(.68, 1.3, st); diffuseColor.rgb = mix(diffuseColor.rgb, colB, vTint.g);`;
    } else col = `diffuseColor.rgb = mix(mix(diffuseColor.rgb, colB, vTint.g), colC, vTint.b);`;
    /* seams and stripes are drawn per pixel from the place on the cloth, so they stay sharp */
    if (kind === "marine") col += `vec3 q = vec3(abs(vRest.x), vRest.yz); bool arm = q.x - .128 - max(1. - q.y, 0.) * .35 > 0.;
        float s = arm ? distance(q, vec3(.118, 1.012, -.008)) + .008 : 1.02 - q.y; float p = abs(fract(s / .056) - .5) * 2., e = fwidth(s) / .056 * 2.;
        diffuseColor.rgb = mix(diffuseColor.rgb, colB, smoothstep(.56 - e, .56 + e, p) * step(q.y, 1.022));`;
    if (kind === "stripe") col += `vec3 q = vec3(abs(vRest.x), vRest.yz); float e = fwidth(q.z) + .0004; float on = smoothstep(.0135 + e, .0135 - e, abs(q.z + .004)) - .75 * smoothstep(.0045 + e, .0045 - e, abs(q.z + .004));
        diffuseColor.rgb = mix(diffuseColor.rgb, colB, on * step(.085, q.x) * smoothstep(.702, .699, q.y) * smoothstep(.104, .107, q.y) * (1. - vTint.b));`;
    if (kind === "denim") col += `vec3 q = vec3(abs(vRest.x), vRest.yz); float e = max(fwidth(q.y), fwidth(q.z)) * .8 + .0003, sm = 0.;
        #define LN(d, w) smoothstep(w + e, w - e * .3, abs(d))
        sm = max(sm, LN(abs(q.z + .004) - .0042, .0008) * step(.098, q.x) * step(q.y, .698));
        sm = max(sm, LN(q.y - .7045, .0009)); sm = max(sm, LN(q.y - .7225, .0009)); sm = max(sm, LN(q.y - .0795, .0009));
        float pk = length(vec2(q.x - .122, (q.y - .706) * .9)); sm = max(sm, max(LN(pk - .055, .0009), LN(pk - .0585, .0009)) * step(.02, q.z) * step(q.y, .70));
        sm = max(sm, LN(vRest.x - .017, .0009) * step(.05, q.z) * step(.625, q.y) * step(q.y, .70));
        float bx = max(abs(q.x - .055) - .030, abs(q.y - .640) - .032 - .010 * (1. - abs(q.x - .055) / .03)); sm = max(sm, LN(bx, .0009) * step(q.z, -.03));
        diffuseColor.rgb = mix(diffuseColor.rgb, colB, sm * .8); diffuseColor.rgb *= 1. - .22 * LN(abs(q.z + .004), .0016) * step(.098, q.x) * step(q.y, .698);`;
    if (kind === "denim") col += `float dn = n3(vRest * vec3(900., 260., 900.)); diffuseColor.rgb *= mix(.86, 1.12, dn); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + .03, vTint.a * .5);`;
    if (kind === "buzz") { col = `diffuseColor.rgb *= mix(.7, 1.35, n3(vRest * vec3(520., 340., 520.)));`; bump = `float hb = n3(vRest * vec3(520., 340., 520.)) * .0016;`; }
    /* ribbed cuffs and hems */
    if (kind === "cloth" || kind === "knit" || kind === "stripe") col += `float rb = sin((abs(vRest.x) > .2 ? dot(vRest, vec3(0., .25, 1.)) * 1150. : atan(vRest.z, vRest.x) * 92.)); diffuseColor.rgb *= 1. - .26 * vTint.a * smoothstep(-.2, .9, rb);`;
    if (kind === "knit") col += `float kn = abs(fract(vRest.y * 62. + .5 * abs(fract((abs(vRest.x) > .2 ? vRest.z * 2.2 : vRest.x + vRest.z * .4) * 48.) - .5)) - .5) * 2.; diffuseColor.rgb *= mix(.80, 1.06, smoothstep(.05, .6, kn) * (1. - vTint.a) + vTint.a);`;
    if (cloth) bump = `float hb = n3(vRest * 700.) * .00022;`;
    if (kind === "denim") bump = `float hb = n3(vRest * vec3(1000., 300., 1000.)) * .0004;`;
    if (kind === "knit") bump = `float hb = kn * .0006;`;
    if (kind === "hair") bump = `float hb = st * .0022 * step(vTint.b, .5);`;
    if (kind === "hair") {
      s.vertexShader = s.vertexShader.replace("varying vec3 vRest;", "varying vec3 vRest; varying vec2 vUvH;" + " attribute vec2 huv;").replace("vRest = rest;", "vRest = rest; vUvH = huv;");
    }
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + (kind === "hair" ? "varying vec2 vUvH;\n" : "") + "uniform float freck;\n" + NOISE)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${col}\ndiffuseColor.rgb *= ${fold};`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${bump ? bump + `
        vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), r1 = cross(dpy, normal), r2 = cross(normal, dpx);
        float dt = dot(dpx, r1); float fade = clamp(1. - length(fwidth(vRest)) * 420., 0., 1.);
        ${kind === "hair" ? "fade = 1.;" : ""}
        vec3 gr = sign(dt) * (dFdx(hb) * r1 + dFdy(hb) * r2); normal = normalize(abs(dt) * normal - gr * fade * weave);` : ""}`);
  };
  m.customProgramCacheKey = () => "av-" + kind;
  return m;
}
const setCol = (m: THREE.MeshPhysicalMaterial, a: string, b?: string, c?: string) => { m.color.set(a); const u = mats.get(m)!; if (b) u.colB.value.set(b); if (c) u.colC.value.set(c); };
const shade = (hex: string, k: number, to = "#000000") => "#" + new THREE.Color(hex).lerp(new THREE.Color(to), k).getHexString();

/* the eye: white, a coloured iris with a dark ring, and two painted glints so it stays alive in small sizes */
function eyeTexture(hex: string) {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!, m = 256, base = new THREE.Color(hex);
  const css = (k: THREE.Color) => "#" + k.getHexString();
  const w = g.createRadialGradient(m, m, 130, m, m, 256); w.addColorStop(0, "#ffffff"); w.addColorStop(.6, "#f7f4f2"); w.addColorStop(1, "#d9cfcc"); g.fillStyle = w; g.fillRect(0, 0, 512, 512);
  const R = 152, i = g.createRadialGradient(m, m + 40, 8, m, m, R);
  i.addColorStop(0, css(base.clone().lerp(new THREE.Color("#fff"), .38))); i.addColorStop(.55, css(base)); i.addColorStop(.86, css(base.clone().multiplyScalar(.45))); i.addColorStop(1, css(base.clone().multiplyScalar(.14)));
  g.fillStyle = i; g.beginPath(); g.arc(m, m, R, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(m, m, R * .9, 0, 7); g.clip();
  for (let k = 0; k < 90; k++) { const a = k * 2.399, l = .55 + .4 * ((k * 37 % 17) / 17); g.strokeStyle = k % 2 ? "rgba(255,255,255,.13)" : "rgba(0,0,0,.12)"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(m + Math.cos(a) * 56, m + Math.sin(a) * 56); g.lineTo(m + Math.cos(a) * R * l * 1.05, m + Math.sin(a) * R * l * 1.05); g.stroke(); }
  g.restore();
  g.fillStyle = "#0d0a0c"; g.beginPath(); g.arc(m, m, 74, 0, 7); g.fill();
  g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.ellipse(m + 40, m - 50, 27, 31, .4, 0, 7); g.fill();
  g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.arc(m - 48, m + 52, 13, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------- the figure ---------- */
/* the elbows bend forwards around the arm's own cross axis (the arms are sculpted held out at 45 degrees) */
const ELBOW = {foreL: new THREE.Vector3(.69, .72, 0), foreR: new THREE.Vector3(.69, -.72, 0)};
export type Move = "idle" | "walk" | "cheer" | "wave";
export class Figure3 {
  root = new THREE.Group();
  bones: Record<string, THREE.Bone> = {};
  private rest: Record<string, THREE.Vector3> = {};
  private skel: THREE.Skeleton; private bind = new THREE.Matrix4();
  private mesh: Record<string, THREE.SkinnedMesh> = {};
  private eyes: THREE.Mesh[] = []; private eyeMat: THREE.MeshPhysicalMaterial;
  private lidMat = new THREE.MeshPhysicalMaterial({roughness: .55});
  constructor(private d: Data) {
    for (const [n, p, at] of d.h.bones) {
      const b = new THREE.Bone(); b.name = n; const w = new THREE.Vector3(...at as [number, number, number]); this.rest[n] = w; this.bones[n] = b;
      if (p) { b.position.copy(w).sub(this.rest[p]); this.bones[p].add(b); } else { b.position.copy(w); this.root.add(b); }
    }
    this.root.updateMatrixWorld(true);
    this.skel = new THREE.Skeleton(Object.values(this.bones));
    this.eyeMat = new THREE.MeshPhysicalMaterial({roughness: .18, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .7});
    const [ex, ey, ez] = d.h.eye, r = d.h.er, hb = this.rest.head;
    for (const s of [1, -1]) {
      /* the texture sits flat on the front of the eyeball */
      const g = new THREE.SphereGeometry(r, 40, 30), p = g.getAttribute("position"), uv = g.getAttribute("uv");
      for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / (2.02 * r), p.getZ(i) < 0 ? 0 : .5 + p.getY(i) / (2.02 * r));
      const e = new THREE.Mesh(g, this.eyeMat); e.position.set(s * ex - hb.x, ey - hb.y, ez - hb.z); e.rotation.y = -s * .07; this.bones.head.add(e); this.eyes.push(e);
    }
  }
  private put(name: string, kind: Kind) {
    const m = new THREE.SkinnedMesh(this.d.geo[name], material(kind)); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.name = name;
    this.root.add(m); m.bind(this.skel, this.bind); this.mesh[name] = m; return m;
  }
  /* puts on everything the look asks for and takes the rest off */
  wear(l: Look3) {
    const skin = SKIN[l.skin] || SKIN[2], want: Record<string, (m: THREE.SkinnedMesh) => void> = {};
    const paintSkin = (m: THREE.SkinnedMesh) => { const mt = m.material as THREE.MeshPhysicalMaterial; setCol(mt, skin.c, skin.lip, skin.blush); mt.sheenColor.set(skin.glow); mats.get(mt)!.freck.value = l.freck ? 1 : 0;
      const mi = m.morphTargetInfluences; if (mi) { const names = this.d.geo[m.name].morphAttributes.position!.map(a => a.name); names.forEach((n, i) => mi[i] = n === "face" + l.face || n === "nose" + l.nose ? 1 : 0); } };
    const hc = HAIRC[l.hairC] || HAIRC[0];
    const items = this.d.h.items, hide = new Set<string>();
    const use = (id: string, colour: string) => { const it = items[id]; if (!it) return; (it.hides || []).forEach(h => hide.add(h));
      want[id] = m => { const k = CLOTH[colour] || CLOTH.white, mt = m.material as THREE.MeshPhysicalMaterial;
        if (it.mat === "hair" || it.mat === "buzz") setCol(mt, hc.c, hc.tip); else setCol(mt, k.c, k.b || shade(k.c, .28), it.slot === "bottom" ? "#2b2d38" : "#f7f6f3"); }; };
    this.lidMat.color.set(skin.c).multiplyScalar(.93);
    want.head = paintSkin; for (const b of ["torso", "arms", "hands", "legs", "feet"]) want[b] = paintSkin;
    if (l.top) use("top-" + l.top, l.topC); if (l.bottom) use("bot-" + l.bottom, l.botC); if (l.shoes) use("shoe-" + l.shoes, l.shoesC);
    if (l.hair) use("hair-" + l.hair, l.hair === "hijab" ? l.scarfC : ""); use("brow-" + l.brow, ""); if (l.lash) use("lash", "");  use("lashline", ""); if (l.glass) use("glass-" + l.glass, l.glassC);
    for (const h of hide) delete want[h];
    for (const n of Object.keys(this.mesh)) if (!want[n]) { const m = this.mesh[n]; this.root.remove(m); (m.material as THREE.Material).dispose(); delete this.mesh[n]; }
    for (const [n, f] of Object.entries(want)) { if (!this.d.geo[n]) continue; const m = this.mesh[n] || this.put(n, (items[n]?.mat || "skin") as Kind); f(m); }
    for (const n of ["lash", "lashline"]) if (this.mesh[n]) setCol(this.mesh[n].material as THREE.MeshPhysicalMaterial, "#1d1512");
    const brow = this.mesh["brow-" + l.brow]; if (brow) setCol(brow.material as THREE.MeshPhysicalMaterial, hc.brow || shade(hc.c, .25));
    this.eyeMat.map?.dispose(); this.eyeMat.map = eyeTexture(EYEC[l.eyes] || EYEC[0]); this.eyeMat.needsUpdate = true;
    const k = HEIGHT[l.h] || HEIGHT[1]; this.tall = k; this.pose("idle", 0);
  }
  private tall = HEIGHT[1];
  /* a taller body lifts the head, but the head itself keeps nearly the same size */
  headUp() { return 1.14 * this.tall.k + .19 * this.tall.head - 1.33 * this.tall.k; }
  /* one frame of a move; t in seconds (walk: one full stride is 1 s) */
  pose(mv: Move, t: number) {
    const b = this.bones, S = Math.sin, C = Math.cos, w = t * Math.PI * 2, bend = (n: "foreL" | "foreR", x: number) => b[n].quaternion.setFromAxisAngle(ELBOW[n], -x), rx = (n: string, x: number, y = 0, z = 0) => b[n].rotation.set(x, y, z);
    for (const n in b) { b[n].rotation.set(0, 0, 0); }
    b.hips.position.copy(this.rest.hips);
    const br = S(t * 1.9) * .012;
    if (mv === "walk") {
      const s = S(w); b.hips.position.y += Math.abs(C(w)) * .022 - .014; rx("hips", .03, s * .10, 0); rx("spine", .03, -s * .10); rx("chest", 0, -s * .08); rx("head", -.04, s * .06);
      const leg = (side: string, ph: number) => { const a = S(w + ph), kn = Math.max(0, C(w + ph)); const z = side === "L" ? -.085 : .085; rx("leg" + side, -a * .44 - .05, 0, z); rx("shin" + side, .12 + kn * .75); rx("foot" + side, a > 0 ? -.10 * a : .28 * -a, 0, -z * .8); };
      leg("L", 0); leg("R", Math.PI);
      rx("armL", s * .5, 0, -.62); rx("armR", -s * .5, 0, .62); bend("foreL", .45 + .25 * Math.max(0, -s)); bend("foreR", .45 + .25 * Math.max(0, s));
    } else {
      rx("spine", br); rx("chest", br * .8); rx("head", -br, S(t * .7) * .05, S(t * .5) * .015); rx("hips", 0, 0, 0);
      rx("armL", .03, 0, -.63 + br); rx("armR", .03, 0, .63 - br); bend("foreL", .18); bend("foreR", .18); rx("handL", -.05); rx("handR", -.05);
      rx("legL", -.02, .05, -.055); rx("legR", -.02, -.05, .055); rx("footL", 0, 0, .05); rx("footR", 0, 0, -.05); rx("shinL", .03); rx("shinR", .03);
      if (mv === "wave") { rx("armR", -.25, 0, -1.65); rx("foreR", -.2, 0, -.55 + S(t * 9) * .28); rx("head", 0, 0, -.07); }
      if (mv === "cheer") { const j = Math.abs(S(t * 5)); b.hips.position.y += j * .11; rx("armL", 0, 0, 1.55 + S(t * 10) * .1); rx("armR", 0, 0, -1.55 - S(t * 10) * .1); rx("foreL", 0, 0, .25); rx("foreR", 0, 0, -.25); rx("head", -.12); rx("shinL", .1 + j * .5); rx("shinR", .1 + j * .5); rx("legL", -j * .28); rx("legR", -j * .28); }
    }
    /* taller pupils have longer legs and body, not a bigger head */
    const T = this.tall; this.root.scale.setScalar(T.k); b.head.scale.setScalar(T.head / T.k);
  }
  /* for a blink the eyeball simply takes the colour of the lids */
  blink(on: boolean) { for (const e of this.eyes) e.material = on ? this.lidMat : this.eyeMat; }
  dispose() { for (const m of Object.values(this.mesh)) (m.material as THREE.Material).dispose(); this.eyeMat.map?.dispose(); this.eyeMat.dispose(); this.lidMat.dispose(); this.skel.dispose(); }
}

/* ---------- light and camera, the same for the design page and for the pictures on the islands ---------- */
export function studio(canvas?: HTMLCanvasElement, w = 512, h = 768, ratio = 1) {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, preserveDrawingBuffer: true}); r.setPixelRatio(ratio); r.setSize(w, h, false);
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), .035); s.environment = env.texture; s.environmentIntensity = .52; pm.dispose();
  const key = new THREE.DirectionalLight("#fff1e0", 2.5); key.position.set(-1.3, 2.7, 2.4); key.target.position.set(0, .8, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .006;
  const c = key.shadow.camera; c.left = -1; c.right = 1; c.top = 1.2; c.bottom = -1; c.near = .5; c.far = 7;
  const fill = new THREE.DirectionalLight("#cfe0ff", .75); fill.position.set(2.2, 1.4, 2); const rim = new THREE.DirectionalLight("#ffe3f2", 2.2); rim.position.set(1.2, 2.2, -2.6);
  s.add(key, key.target, fill, rim, new THREE.HemisphereLight("#eaf2ff", "#e9c9b4", .5));
  const cam = new THREE.PerspectiveCamera(20, w / h, .1, 20);
  return {r, s, cam, key, dispose() { env.dispose(); key.shadow.map?.dispose(); r.dispose(); }};
}

/* ---------- pictures ---------- */
export type View = "body" | "face" | "hair" | "top" | "bottom" | "shoes" | "walk";
/* where the camera looks (height), how much it sees (height in metres) and how far the figure is turned */
const VIEW: Record<View, [number, number, number]> = {body: [.86, 1.84, 16], walk: [.86, 1.84, 62], face: [1.335, .56, 10], hair: [1.31, .60, 28], top: [.86, .76, 18], bottom: [.42, .86, 22], shoes: [.09, .34, 48]};
export function frame(st: ReturnType<typeof studio>, f: Figure3, v: View, aspect: number) {
  const [y, see, yaw] = VIEW[v], k = v === "body" || v === "walk" ? 1 : f.root.scale.y, head = v === "face" || v === "hair", up = head ? f.headUp() : 0, dist = see / 2 / Math.tan(10 * Math.PI / 180);
  f.root.rotation.y = yaw * Math.PI / 180; st.cam.aspect = aspect; st.cam.updateProjectionMatrix();
  st.cam.position.set(0, y * k + up + (head ? .02 : .16) * dist / 4, dist); st.cam.lookAt(0, y * k + up, 0);
}
/* one hidden renderer with one figure makes all still pictures: keeping them means the shaders are compiled once.
   They are put away when nothing has been drawn for a while. */
let shared: {st: ReturnType<typeof studio>; f: Figure3} | null = null, rest = 0;
export function booth(d: Data, l: Look3, mv: Move, t: number, v: View, w: number, h: number) {
  if (!shared) { shared = {st: studio(undefined, w, h), f: new Figure3(d)}; shared.st.key.shadow.mapSize.set(1024, 1024); shared.st.s.add(shared.f.root); }
  const {st, f} = shared; clearTimeout(rest); rest = window.setTimeout(() => { shared?.f.dispose(); shared?.st.dispose(); shared?.st.r.forceContextLoss(); shared = null; }, 20000);
  st.r.setSize(w, h, false); f.wear(l); f.pose(mv, t); frame(st, f, v, w / h); st.r.render(st.s, st.cam);
  return st.r.domElement;
}
const pause = () => new Promise(r => setTimeout(r));
export async function shoot(d: Data, l: Look3, frames: number) {
  const face = booth(d, l, "idle", 0, "face", 256, 256).toDataURL("image/webp", .9), body = booth(d, l, "idle", 0, "body", 324, 480).toDataURL("image/webp", .9);
  const c = document.createElement("canvas"), W = 162, H = 240; c.width = W * frames; c.height = H; const g = c.getContext("2d")!;
  for (let i = 0; i < frames; i++) { g.drawImage(booth(d, l, "walk", i / frames, "walk", W * 2, H * 2), i * W, 0, W, H); await pause(); }
  return {face, body, walk: c.toDataURL("image/webp", .86)};
}
