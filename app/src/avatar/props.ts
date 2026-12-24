/* The things on a selfie that are not the figure (selfie.ts): a halo, horns, puppy ears, cucumber slices, hearts, stars, tears, a knife and a fork ...
   Real 3D in the figure's own light, so they have the same shine and shade as everything else. They hang on the head (they turn and tilt with it) or lie in a hand.
   Made once for each picture and thrown away after it, so nothing is fetched or kept. Places are given as on the start figure standing still (metres, x = its left, y up, z to the front);
   `top` = how high the hair, the hat or the head cloth reaches, so that a halo floats above a cap and ears sit on a hijab */
import * as THREE from "three";

export type Prop = "halo" | "horns" | "puppy" | "cucumber" | "hearts" | "heartEyes" | "starEyes" | "stars" | "tears" | "zzz" | "snow" | "steam" | "cutlery" | "bulb" | "tongue" | "heldHeart" | "sweat";
type Put = (o: THREE.Object3D, on: "head" | "handL" | "handR" | "world", at?: number[]) => void;

const gloss = (c: string, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({color: c, roughness: .32, clearcoat: 1, clearcoatRoughness: .12, sheen: .2, ...o});
const gold = () => new THREE.MeshPhysicalMaterial({color: "#ffd95e", metalness: .85, roughness: .2, emissive: "#c79a1a", emissiveIntensity: .55});
const metal = () => new THREE.MeshPhysicalMaterial({color: "#dfe4ea", metalness: 1, roughness: .18});
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; return x; };

function heartShape(r: number) {
  const s = new THREE.Shape(); s.moveTo(0, -r * .95);
  s.bezierCurveTo(-r * 1.35, -r * .05, -r * 1.05, r * 1.05, 0, r * .45); s.bezierCurveTo(r * 1.05, r * 1.05, r * 1.35, -r * .05, 0, -r * .95); return s;
}
function starShape(r: number, n = 5, k = .48) {
  const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + i * Math.PI / n, d = i % 2 ? r * k : r; i ? s.lineTo(Math.cos(a) * d, Math.sin(a) * d) : s.moveTo(Math.cos(a) * d, Math.sin(a) * d); } s.closePath(); return s;
}
/* a puffy shape: extruded with a deep round edge, as a toy or a sticker of soft plastic */
const puffy = (s: THREE.Shape, r: number, depth = .45) => { const g = new THREE.ExtrudeGeometry(s, {depth: r * depth, bevelEnabled: true, bevelThickness: r * .28, bevelSize: r * .22, bevelSegments: 6, curveSegments: 18}); g.center(); g.computeVertexNormals(); return g; };
const heart = (r: number, c = "#ff3d6b") => mesh(puffy(heartShape(r), r), gloss(c));
const star = (r: number, c = "#ffc83a") => mesh(puffy(starShape(r), r, .35), gloss(c, {roughness: .25, emissive: "#7a5200", emissiveIntensity: .15}));
function zShape(a: number, t: number) { const s = new THREE.Shape(); s.moveTo(-a, a); s.lineTo(a, a); s.lineTo(a, a - t); s.lineTo(-a + t * 1.6, -a + t); s.lineTo(a, -a + t); s.lineTo(a, -a); s.lineTo(-a, -a); s.lineTo(-a, -a + t); s.lineTo(a - t * 1.6, a - t); s.lineTo(-a, a - t); s.closePath(); return s; }
function drop(r: number) { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI; pts.push(new THREE.Vector2(Math.sin(a) * r * (1 - .55 * Math.max(0, Math.cos(a)) ** 2), -Math.cos(a) * r * 1.5 + r * .5)); } return mesh(new THREE.LatheGeometry(pts.reverse(), 20), gloss("#8fd3ff", {transparent: true, opacity: .88, roughness: .05, ior: 1.33})); }
function slice() {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!, q = g.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, "#f4fbe0"); q.addColorStop(.75, "#c9e79c"); q.addColorStop(.86, "#9fd16a"); q.addColorStop(.9, "#3f7f2f"); q.addColorStop(1, "#2f6a24"); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "rgba(255,255,240,.95)"; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; g.beginPath(); g.ellipse(64 + Math.cos(a) * 26, 64 + Math.sin(a) * 26, 6, 3, a, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const face = new THREE.MeshPhysicalMaterial({map: t, roughness: .35, clearcoat: .8, clearcoatRoughness: .2}), rind = new THREE.MeshPhysicalMaterial({color: "#2f6a24", roughness: .5});
  const m = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .008, 48), [rind, face, face]); m.rotation.x = Math.PI / 2; m.castShadow = true; return m;
}
function flake(r: number) {
  const s = new THREE.Shape(), arm = (a: number, l: number, w: number) => { const c = Math.cos(a), si = Math.sin(a), p = (x: number, y: number) => [x * c - y * si, x * si + y * c]; return [p(0, -w), p(l, -w), p(l, w), p(0, w)]; };
  const g = new THREE.Group(), m = gloss("#9fd0ff", {roughness: .2, emissive: "#3d86d1", emissiveIntensity: .3});
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(r * 2, r * .16, r * .12), m); b.rotation.z = i * Math.PI / 3; g.add(b);
    for (const d of [-1, 1]) for (const e of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(r * .45, r * .1, r * .1), m); const a = i * Math.PI / 3 + (d < 0 ? Math.PI : 0); t.position.set(Math.cos(a) * r * .6, Math.sin(a) * r * .6, 0); t.rotation.z = a + e * .8; g.add(t); } }
  void s; void arm; return g;
}
function fork() {
  const g = new THREE.Group(), m = metal(), h = new THREE.Mesh(new THREE.BoxGeometry(.012, .11, .006), m); h.position.y = -.02; g.add(h);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(.026, .02, .005), m); neck.position.y = .045; g.add(neck);
  for (const x of [-.0095, -.0032, .0032, .0095]) { const t = new THREE.Mesh(new THREE.BoxGeometry(.0042, .05, .004), m); t.position.set(x, .078, 0); g.add(t); } g.traverse(o => { (o as THREE.Mesh).castShadow = true; }); return g;
}
function knife() {
  const g = new THREE.Group(), m = metal(), h = new THREE.Mesh(new THREE.BoxGeometry(.012, .11, .006), m); h.position.y = -.02; g.add(h);
  const s = new THREE.Shape(); s.moveTo(-.008, 0); s.lineTo(-.008, .1); s.quadraticCurveTo(.004, .11, .012, .085); s.lineTo(.01, 0); s.closePath();
  const b = new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: .0025, bevelEnabled: true, bevelThickness: .0008, bevelSize: .0008, bevelSegments: 2}), m); b.position.set(0, .035, -.0012); g.add(b); g.traverse(o => { (o as THREE.Mesh).castShadow = true; }); return g;
}
function bulb() {
  const g = new THREE.Group(), glass = new THREE.MeshPhysicalMaterial({color: "#fff4b8", emissive: "#ffd23f", emissiveIntensity: 1.1, roughness: .1, clearcoat: 1}), base = metal();
  const b = new THREE.Mesh(new THREE.SphereGeometry(.03, 32, 24), glass); g.add(b); const n = new THREE.Mesh(new THREE.CylinderGeometry(.013, .016, .022, 24), glass); n.position.y = -.03; g.add(n);
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.0135, .003, 8, 24), base); r.rotation.x = Math.PI / 2; r.position.y = -.044 - i * .006; g.add(r); }
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.007, 12, 8), base); tip.position.y = -.064; g.add(tip); return g;
}

/* `top` = the highest point of the head with what is on it; eyes, nose and mouth as on the start figure */
export function props(list: Prop[], put: Put, top: number, glasses: boolean) {
  const eyes = [.0645, -.0645], eyeY = 1.4965, front = glasses ? .134 : .124;
  for (const p of list) switch (p) {
    case "halo": { const h = mesh(new THREE.TorusGeometry(.088, .0095, 20, 64), gold()); h.rotation.x = Math.PI / 2 - .32; put(h, "head", [0, top + .03, -.01]); break; }
    case "horns": for (const s of [1, -1]) { const g = new THREE.ConeGeometry(.02, .07, 24, 4); g.translate(0, .035, 0); const pos = g.getAttribute("position"); for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); pos.setX(i, pos.getX(i) + s * 18 * (y / .07) ** 2 * .0012); } g.computeVertexNormals();
      const h = mesh(g, gloss("#e3262c", {roughness: .28})); h.rotation.z = -s * .45; h.rotation.x = .15; put(h, "head", [s * .068, top - .028, .02]); } break;
    case "puppy": {
      for (const s of [1, -1]) { const g = new THREE.Group(), outer = mesh(new THREE.SphereGeometry(1, 32, 20), gloss("#8a5a3a", {roughness: .7, clearcoat: .2, sheen: 1, sheenColor: new THREE.Color("#c99a74")})), inner = mesh(new THREE.SphereGeometry(1, 24, 16), gloss("#f0a3a0", {roughness: .6, clearcoat: .1}));
        outer.scale.set(.044, .092, .016); inner.scale.set(.028, .066, .007); inner.position.set(0, -.006, -.012); g.add(outer, inner); g.position.y = -.085; const e = new THREE.Group(); e.add(g); e.rotation.z = s * .22; e.rotation.x = -.3; e.rotation.y = -s * .25; put(e, "head", [s * (top > 1.69 ? .1 : .082), 1.685, top > 1.69 ? .085 : .04]); }
      const n = mesh(new THREE.SphereGeometry(1, 28, 20), gloss("#2a1a14", {roughness: .2})); n.scale.set(.026, .019, .016); put(n, "head", [0, 1.447, .178]); break; }
    case "cucumber": for (const x of eyes) put(slice(), "head", [x * 1.02, eyeY - .004, front + .01]); break;
    case "heartEyes": for (const x of eyes) { const h = heart(.026, "#e8203a"); h.rotation.z = Math.sign(x) * .12; put(h, "head", [x, eyeY - .002, front + .004]); } break;
    case "starEyes": for (const x of eyes) put(star(.03), "head", [x, eyeY, front + .004]); break;
    case "hearts": [[-.11, .02, .021, "#ff5c8a"], [-.06, .07, .016, "#ff8fb1"], [.0, .09, .024, "#e8366e"], [.07, .065, .017, "#ff7aa2"], [.12, .015, .02, "#ff4d7d"], [-.15, -.05, .013, "#ff9ab8"], [.155, -.06, .012, "#ff5c8a"]]
      .forEach(([x, y, r, c]) => { const h = heart(r as number, c as string); h.rotation.set(.2, (x as number) * 2, -(x as number) * 2.2); put(h, "head", [x as number, top + (y as number) - .01, .03]); }); break;
    case "stars": for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, s = star(.021, i % 2 ? "#ffd84a" : "#ffb52e"); s.rotation.z = a; put(s, "head", [Math.cos(a) * .17, top + .045 + Math.sin(a) * .03, Math.sin(a) * .14]); } break;
    case "tears": for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const d = drop(.019 - i * .003); d.rotation.z = s * (1.9 - i * .3); put(d, "head", [s * (.105 + i * .03), eyeY + .008 - i * .022, .1 - i * .012]); } break;
    case "zzz": [[.0, 0, .016], [.042, .042, .021], [.094, .09, .027]].forEach(([x, y, a]) => { const z = mesh(new THREE.ExtrudeGeometry(zShape(a, a * .38), {depth: a * .35, bevelEnabled: true, bevelThickness: a * .1, bevelSize: a * .08, bevelSegments: 3}), gloss("#5b6df0", {roughness: .25})); z.rotation.z = .12; put(z, "head", [.1 + x, top - .07 + y, .04]); }); break;
    case "snow": [[-.17, .0, .032], [.18, .03, .026], [-.2, -.14, .022], [.19, -.12, .028], [.03, .07, .02]].forEach(([x, y, r]) => { const f = flake(r); f.rotation.z = x * 9; put(f, "head", [x, top - .04 + y, .06]); }); break;
    case "steam": for (const s of [1, -1]) [[.15, 1.46, .017], [.175, 1.49, .022], [.205, 1.525, .028]].forEach(([x, y, r]) => { const b = mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshPhysicalMaterial({color: "#ffffff", roughness: .9, sheen: 1, transparent: true, opacity: .92})); put(b, "head", [s * x, y, -.01]); }); break;
    case "sweat": { const d = drop(.011); d.rotation.z = .3; put(d, "head", [.075, top - .07, .09]); break; }
    case "bulb": { const b = bulb(); b.rotation.z = -.2; put(b, "head", [.13, top + .03, .02]); break; }
    case "tongue": { const t = mesh(new THREE.SphereGeometry(1, 32, 20), gloss("#e5677c", {roughness: .35, clearcoat: .6})); t.scale.set(.021, .028, .009); t.rotation.x = .45; put(t, "head", [0, 1.362, .108]); break; }
    /* in the fist: the handle goes across the closed hand, from the thumb side out (z of a hand at rest) */
    case "cutlery": for (const [s, o] of [["handL", fork()], ["handR", knife()]] as const) { o.rotation.x = Math.PI / 2; o.position.set(0, -.062, .012); put(o, s); } break;
    case "heldHeart": { const h = heart(.085, "#ff2f63"); put(h, "world", [0, .012, -.04]); break; }
  }
}
