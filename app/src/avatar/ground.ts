/* The figure's shadow on the ground (David 2026-12-30: without one under the feet it looked as if the body was pasted on the picture). Three things that belong together:
   - its own silhouette, thrown on the ground by the sun of the scene it stands in. It is sharp at the feet and melts away further off, so that it never reaches past a stone or a road;
   - a dark spot under each foot, which fades as soon as the foot leaves the ground;
   - a wide, weak one under the body, which stays while it runs or jumps.
   The silhouette is the figure itself drawn once more, small, with a camera that lays it down on the ground: so clothes, hair and bags are in it by themselves, and no shader knows about it. */
import * as THREE from "three";
import type {Figure3, studio} from "./figure";

/* where a scene's sun throws the shadow: how far to the right and away from the one who looks (m for a metre of height).
   ISLES: the floating islands on the path (tools/blender/island.py). CLIMB: inside the climbing islands (tools/blender/isle/inside.py), where it comes from the other side. The same directions, a little shorter */
export type Sun = {right: number; away: number};
export const ISLES: Sun = {right: .42, away: .30}, CLIMB: Sun = {right: -.40, away: .36};
/* the ground as it is seen in the picture. true = by the same camera as the figure. The pictures for the path are taken from the front, where the ground would be a line: there the shadow is laid as the islands lie, seen from about 35 degrees above */
const LAID = 35 * Math.PI / 180;
/* how high over the sole the ankle's joint is (m), the part of the ground that is drawn (m, round the figure), and how many points of the silhouette there are for a metre */
const ANKLE = .10, HALF = {x: .78, z: .62}, FINE = 110;
const DARK = "vec3(.115, .105, .27)";
/* always behind the figure, whatever lies nearer: the ground is a picture on the page */
const BACK = "gl_Position.z = gl_Position.w * .9999; edge = gl_Position.y / gl_Position.w;";
/* the pictures from the front end 9 cm below the feet: the shadow is gone before that, or it would have a straight edge there */
const END = (seen: boolean) => seen ? "1." : "smoothstep(-.995, -.925, edge)";

export type Below = {L: number; R: number; body: number};
const FLAT: Below = {L: 0, R: 0, body: 0};

export function ground(sun: Sun, seen: boolean) {
  const all = new THREE.Group(), to = new THREE.WebGLRenderTarget(Math.round(2 * HALF.x * FINE), Math.round(2 * HALF.z * FINE)), eye = new THREE.Camera(), v = new THREE.Vector3(), t = new THREE.Vector3(), plane = new THREE.PlaneGeometry(2, 2);
  to.texture.generateMipmaps = false; eye.matrixWorldAutoUpdate = false;
  /* a spot: soft from the middle to the edge */
  const spot = (w: number, d: number) => { const m = new THREE.Mesh(plane, new THREE.ShaderMaterial({transparent: true, depthWrite: false, toneMapped: false, uniforms: {k: {value: 0}},
    vertexShader: `varying vec2 at; varying float edge; void main(){ at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); ${BACK} }`,
    fragmentShader: `varying vec2 at; varying float edge; uniform float k; void main(){ float q = max(0., 1. - dot(at, at)); gl_FragColor = vec4(${DARK}, k * q * q * ${END(seen)}); }`})); m.scale.set(w / 2, d / 2, 1); m.frustumCulled = false; all.add(m); return m; };
  const lying = (m: THREE.Mesh, yaw = 0) => { m.rotation.set(seen ? -Math.PI / 2 : -(Math.PI / 2 - LAID), 0, yaw, "XYZ"); };
  const k = (m: THREE.Mesh, x: number) => { (m.material as THREE.ShaderMaterial).uniforms.k.value = x; m.visible = x > .004; };
  const cast = new THREE.Mesh(plane, new THREE.ShaderMaterial({transparent: true, depthWrite: false, toneMapped: false, uniforms: {map: {value: to.texture}, feet: {value: new THREE.Vector2()}, size: {value: new THREE.Vector2(HALF.x, HALF.z)}, k: {value: .5}},
    vertexShader: `varying vec2 at; varying float edge; uniform vec2 size; void main(){ at = position.xy * size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); ${BACK} }`,
    /* the further from the feet, the softer and the weaker */
    fragmentShader: `varying vec2 at; varying float edge; uniform sampler2D map; uniform vec2 feet, size; uniform float k;
      void main(){ float far = length((at - feet) * vec2(1., 1.25)), wide = mix(.012, .075, smoothstep(.05, .6, far)), a = 0.;
        for (int i = 0; i < 24; i ++) { float r = sqrt((float(i) + .5) / 24.) * wide, w = float(i) * 2.39996; a += texture2D(map, (at + r * vec2(cos(w), sin(w))) / size * .5 + .5).a; }
        gl_FragColor = vec4(${DARK}, k * a / 24. * (1. - smoothstep(.12, ${seen ? ".66" : ".54"}, far)) * ${END(seen)}); }`})); cast.frustumCulled = false; all.add(cast);
  const body = spot(.80, .56), feet = [spot(.25, .40), spot(.25, .40)]; all.children.forEach(m => { m.renderOrder = -9; });
  return {all,
    /* called with the figure in its place, before the picture is drawn. `below` = how high the ground lies under each foot and under the body */
    lay(st: ReturnType<typeof studio>, f: Figure3, size: number, below: Below = FLAT) {
      f.root.updateMatrixWorld(true); let low = 1; const mid = new THREE.Vector2();
      (["L", "R"] as const).forEach((q, i) => {
        const M = f.bones["foot" + q].matrixWorld; v.setFromMatrixPosition(M); t.set(0, -.10, .10).applyMatrix4(M); const at = below[q], up = Math.max(0, v.y - at - ANKLE * size), m = feet[i]; low = Math.min(low, up); mid.x += (v.x + t.x) / 4; mid.y += (v.z + t.z) / 4;
        /* under the whole shoe, and along it */
        const x = v.x + (t.x - v.x) * .55, z = v.z + (t.z - v.z) * .55; m.position.set(x, at + (seen ? .004 : .018), z); lying(m, Math.atan2(t.x - v.x, t.z - v.z)); k(m, .72 * Math.max(0, 1 - up / .16));
      });
      v.setFromMatrixPosition(f.bones.hips.matrixWorld); const G = below.body, tilt = seen ? 1 : .15, sin = seen ? 1 : Math.sin(LAID);
      body.position.set(v.x + sun.right * .12, G + (seen ? .002 : .05), v.z - (seen ? .02 : 0)); lying(body); body.scale.set(.40 * (1 + low), .28 * (1 + low), 1); k(body, .30 * Math.max(.4, 1 - low * 2));
      /* a point of the figure -> where its shadow falls on the ground: (x to the right, y away). From the front the depth is nearly not seen, so there the shadow keeps to the feet as they stand in the picture */
      const X = v.x, Z = v.z, ex = eye.projectionMatrix, a = 1 / HALF.x, b = 1 / HALF.z;
      ex.set(a, a * sun.right, 0, -a * (X + sun.right * G), 0, b * sun.away * sin, -b * tilt, b * (tilt * Z - sun.away * sin * G), 0, -.25, 0, .5 + .25 * G, 0, 0, 0, 1); eye.projectionMatrixInverse.copy(ex).invert();
      const u = (cast.material as THREE.ShaderMaterial).uniforms; u.feet.value.set(mid.x - X, -(mid.y - Z) * tilt); u.k.value = .54 * Math.max(.45, 1 - low * 1.2);
      if (seen) { cast.position.set(X, G + .001, Z); cast.rotation.set(-Math.PI / 2, 0, 0); } else { cast.position.set(X, G - .04 * Z, 0); cast.rotation.set(0, 0, 0); } cast.scale.set(HALF.x, HALF.z, 1);
      const {r, s} = st, auto = r.shadowMap.autoUpdate, was = r.getRenderTarget(); all.visible = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(to); r.clear(); r.render(s, eye); r.setRenderTarget(was); r.shadowMap.autoUpdate = auto; all.visible = true;
    },
    dispose() { to.dispose(); plane.dispose(); all.children.forEach(m => ((m as THREE.Mesh).material as THREE.Material).dispose()); }};
}
