/* How the figure's surfaces look: skin that lets a little light through, hair with strands and a silky shine, and soft cloth.
   They are three.js' own physical materials with a few lines of the shader changed. */
import * as THREE from "three";

/* tint on skin: light in the folds, face picture on/off, hair growth on the scalp, inside of the mouth
   tint on cloth: light in the folds, second colour, third colour, extra      tint on hair: light, tip, tone, which strands */
const NOISE = `
varying vec3 vRest; varying vec4 vTint; varying vec2 vUvH;
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y), mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
vec3 bumped(vec3 n, vec3 view, float h, float k){ vec3 a = dFdx(view), b = dFdy(view), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - g * k); }
`;
export type Kind = "skin" | "cloth" | "stripe" | "denim" | "knit" | "jacket" | "hair" | "shoe" | "plain" | "lash" | "hat" | "logo" | "frame" | "lens" | "scarf";
const CLOTHS: Kind[] = ["cloth", "stripe", "denim", "knit", "jacket"];
/* where on the garment a pixel is: wuv = metres round and along the body or the sleeve, sA = metres down the sleeve from the shoulder */
const PLACE = `bool arm; float sA; vec2 wuv;
#define LINE(o, d, w, on) { float e_ = fwidth(d) * .8 + .0002; o = max(o, (on) * smoothstep(w + e_, w - e_ * .3, abs(d))); }
void place(){ arm = vTint.a > .25 && vTint.a < .8; vec3 q = vec3(abs(vRest.x), vRest.yz), D = vec3(.4787, -.8648, .1504), o = q - vec3(.148, 1.185, -.038); sA = dot(o, D);
  if (arm) { vec3 r = o - D * sA, e1 = normalize(vec3(.8648, .4787, 0.)); wuv = vec2(atan(dot(r, e1), r.z) * .048, sA); } else wuv = vec2(vRest.y < .72 ? atan(q.x - .098, vRest.z + .045) * .058 : atan(vRest.x, vRest.z + .025) * .135, vRest.y); }
`;
type U = Record<string, THREE.IUniform>;
const mats = new WeakMap<THREE.Material, U>();
export const uni = (m: THREE.Material) => mats.get(m)!;
const DIRECT = "vec3 irradiance = dotNL * directLight.color;", SPEC = "reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );";
const lights = (f: (s: string) => string) => f(THREE.ShaderChunk.lights_physical_pars_fragment);
/* the light comes from large soft lamps: a shadow is sharp where something touches and melts away further off */
const SHADOWS = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/#if defined\( SHADOWMAP_TYPE_PCF \)[\s\S]*?#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)/, `#if defined( SHADOWMAP_TYPE_PCF )
      float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, zb = 0., nb = 0.;
      for (int i = 0; i < 12; i ++) { float a = float(i) * 2.39996 + turn; vec2 o = vec2(cos(a), sin(a)) * sqrt(float(i) / 12.) * .05; float z = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + o)); if (z < shadowCoord.z - .001) { zb += z; nb += 1.; } }
      if (nb > .5) { float pen = clamp((shadowCoord.z - zb / nb) * shadowRadius, .0022, .05); shadow = 0.;
        for (int i = 0; i < 20; i ++) { float a = float(i) * 2.39996 + turn, r = sqrt((float(i) + .5) / 20.); shadow += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a)) * r * pen, shadowCoord.z - r * pen * .12); } shadow /= 20.; }
    #elif defined( SHADOWMAP_TYPE_PCF_SOFT )`);

/* where hair grows on the head: per degree from the forehead (0) to the nape (180), how far down from the top (degrees) it reaches; see `hairline` in tools/avatar/hair.py */
const AT = [0, 28, 46, 57, 63, 76, 88, 108, 122, 140, 180];
export function scalp(m: THREE.Material, line?: number[], fade?: number[]) {
  const u = uni(m); u.buzz.value = line && fade ? 1 : 0; if (!line || !fade) return;
  const [f, t, s, n, b] = line, v = [f, f + 1, t, t + 6, b - 6, b, s, s + 1, n - 8, n, n], d = (u.line.value as THREE.DataTexture).image.data as Uint8Array;
  for (let i = 0, k = 0; i < 128; i++) { const a = i / 127 * 180; while (k < 9 && a > AT[k + 1]) k++; d[i] = Math.round((v[k] + (v[k + 1] - v[k]) * Math.min(1, (a - AT[k]) / (AT[k + 1] - AT[k]))) / 180 * 255); }
  u.line.value.needsUpdate = true; u.grow.value.set(fade[0], fade[1]);
}
export function material(kind: Kind, seam?: number[]): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({roughness: .8});
  const u: U = {colB: {value: new THREE.Color("#fff")}, colC: {value: new THREE.Color("#222")}, face: {value: null}, surf: {value: null}, buzz: {value: 0}, beard: {value: new THREE.Vector3()}, grow: {value: new THREE.Vector2(0, .2)}, line: {value: null as THREE.DataTexture | null}, seam: {value: new THREE.Vector3(...(seam || [0, 0, 0]))}, gloss: {value: 1}};
  if (kind === "skin") { u.line.value = new THREE.DataTexture(new Uint8Array(128), 128, 1, THREE.RedFormat); u.line.value.magFilter = u.line.value.minFilter = THREE.LinearFilter; m.addEventListener("dispose", () => u.line.value.dispose()); m.roughness = .52; m.sheen = .35; m.sheenRoughness = .5; m.sheenColor.set("#ff9d7a"); }
  if (kind === "hair") { m.roughness = .5; m.side = THREE.DoubleSide; }
  if (CLOTHS.includes(kind)) { m.roughness = .92; m.sheen = kind === "denim" ? .2 : .55; m.sheenRoughness = .6; m.sheenColor.set("#ffffff").multiplyScalar(.25); m.side = THREE.DoubleSide; }
  if (kind === "shoe") { m.roughness = .5; m.side = THREE.DoubleSide; }
  if (kind === "plain") m.roughness = .38;
  if (kind === "frame") m.roughness = .26;
  if (kind === "lens") { m.roughness = .14; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; }
  if (kind === "lash") { m.color.set("#24130d"); m.roughness = .7; m.envMapIntensity = .4; }
  if (kind === "hat") { m.roughness = .85; m.sheen = .45; m.sheenRoughness = .6; m.sheenColor.set("#ffffff").multiplyScalar(.22); m.side = THREE.DoubleSide; }
  if (kind === "scarf") { m.roughness = .88; m.sheen = .5; m.sheenRoughness = .55; m.sheenColor.set("#ffffff").multiplyScalar(.2); m.side = THREE.DoubleSide; }
  if (kind === "logo") { m.transparent = true; m.alphaTest = .04; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -4; m.polygonOffsetUnits = -4; m.roughness = .55; }
  mats.set(m, u);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 tint; attribute vec3 rest; attribute vec2 huv; varying vec3 vRest; varying vec4 vTint; varying vec2 vUvH;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = rest; vTint = tint; vUvH = huv;");
    if (kind === "hair") s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 along; varying vec3 vAlong;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAlong = mat3(modelViewMatrix) * along;");
    let head = "uniform vec3 colB; uniform vec3 colC;\n" + NOISE, col = "", nrm = "", f = s.fragmentShader.replace("#include <shadowmap_pars_fragment>", SHADOWS);
    if (kind === "skin") {
      head += "uniform sampler2D face; uniform sampler2D surf; uniform float buzz; uniform vec3 beard; uniform vec2 grow; uniform sampler2D line; vec4 sf; float bz;\n";
      col = `sf = mix(vec4(.5, 0., 0., 1.), texture2D(surf, vUvH), vTint.g);
        diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(face, vUvH).rgb, vTint.g);
        /* short hair on the skin itself: single dark hairs that get denser higher up */
        bz = 0.; if ((buzz > .5 || beard.z > .01) && vRest.y > 1.30) { vec3 q = vRest - vec3(0., 1.520, -.012); float az = abs(atan(q.x, q.z)) / 3.14159, hg = (texture2D(line, vec2(az, .5)).r * 180. - degrees(acos(clamp(q.y / length(q), -1., 1.)))) / 30.;
          float k = n3(vRest * vec3(330., 210., 330.)) * .45 + n3(vRest * vec3(760., 480., 760.)) * .55; bz = smoothstep(grow.x, grow.y, hg + (k - .5) * .10) * vTint.b * buzz; bz = clamp(bz * 1.5 - k * .5 * step(bz, .98), 0., 1.);
          float hr = n3(vRest * vec3(1500., 700., 1500.)), lo = mix(-.62, -.10, smoothstep(.35, .43, az)), bd = smoothstep(lo + .06, lo - .06, hg) * smoothstep(.52, .49, az) * step(.04, vTint.b) * smoothstep(beard.x, beard.y, vTint.b + (hr - .5) * .22) * (1. - sf.b); bz = max(bz, bd * beard.z * mix(.55, 1.25, hr)); diffuseColor.rgb = mix(diffuseColor.rgb, colB * mix(.50, 1.45, k), bz * .95); }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .035, .035), vTint.a);
        float ao = vTint.r; diffuseColor.rgb *= mix(vec3(.56, .33, .28), vec3(1.), smoothstep(.08, .90, ao));`;
      nrm = `float fd = clamp(1.2 - length(fwidth(vRest)) * 900., 0., 1.); float pore = (n3(vRest * 1700.) * .6 + n3(vRest * 800.) * .4) * .00006 * fd; normal = bumped(normal, -vViewPosition, pore + (sf.r - .5) * .0045 + bz * n3(vRest * 620.) * .0009 * fd, 1.);`;
      f = f.replace("#include <lights_physical_pars_fragment>", lights(c => c.replace(DIRECT, `vec3 wr = vec3(.38, .24, .18); vec3 irradiance = pow(saturate((dot(geometryNormal, directLight.direction) + wr) / (1. + wr)), vec3(1.15)) * directLight.color;`).replace(SPEC, SPEC.replace("irradiance", "dotNL * directLight.color"))))
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(roughness - sf.g * .30 + bz * .35, .08, 1.);");
    }
    if (CLOTHS.includes(kind)) {
      /* patterns are worked out per pixel from the place on the cloth, so they stay sharp. extra: 0 body, .5 sleeve, 1 ribbing; on hems uv = how far (6 cm = 1) the edge and the neck are */
      head += "uniform vec3 seam; float hb;\n" + PLACE;
      col = `place(); float rib = step(.8, vTint.a), ink = 0.; hb = 0.; diffuseColor.rgb = mix(mix(diffuseColor.rgb, colB, ${kind === "jacket" ? "smoothstep(.5 - fwidth(vTint.g), .5 + fwidth(vTint.g), vTint.g)" : "vTint.g"}), colC, vTint.b);`;
      if (kind === "stripe") col += `{ float ea = fwidth(sA), eb = fwidth(vRest.y), e = (arm ? ea : eb) / .066 * 2., p = abs(fract((arm ? sA + .012 : 1.21 - vRest.y) / .066) - .5) * 2.; diffuseColor.rgb = mix(diffuseColor.rgb, colB, smoothstep(.52 - e, .52 + e, p) * (1. - rib)); }`;
      if (kind === "denim") col += `{ float tw = n3(vec3(wuv * vec2(520., 90.), 1.)) * .5 + n3(vec3(wuv * vec2(1100., 260.), 4.)) * .5, lg = abs(vRest.x); diffuseColor.rgb *= mix(.88, 1.12, tw);
          float worn = exp(-pow((lg - .092) / .036, 2.) - pow((vRest.y - .56) / .12, 2.)) * smoothstep(-.03, .02, vRest.z) + .6 * exp(-pow((lg - .096) / .032, 2.) - pow((vRest.y - .42) / .05, 2.)) * smoothstep(-.03, .02, vRest.z); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.22 + .05, worn * .6); hb = tw * .00022; float sd = abs(wuv.x) - (vRest.y < .72 ? .0911 : .2121); LINE(ink, sd, .0007, 1.); diffuseColor.rgb *= 1. - .10 * smoothstep(.006, .0, abs(sd)); }`;
      if (kind === "knit") col += `{ float gx = wuv.x / .0125, cx = fract(gx) - .5, rw = wuv.y / .0095 + abs(cx) * 1.25, yy = fract(rw) - .5, y = smoothstep(.5, .12, abs(yy)) * smoothstep(.5, .30, abs(cx)) * smoothstep(.0, .10, abs(cx)); float fade = clamp(1.4 - fwidth(gx) * 2.2, 0., 1.); y = mix(.75, y, fade); y = mix(y, 1., rib); diffuseColor.rgb *= mix(.66, 1.08, y) * mix(.95, 1.05, h31(floor(vec3(gx, rw, 2.)))); hb = y * .0011; }`;
      if (kind === "jacket") col += `diffuseColor.rgb = mix(diffuseColor.rgb, colB, rib * (1. - vTint.b) * (smoothstep(.24, .27, vUvH.y) * smoothstep(.38, .35, vUvH.y) + smoothstep(.50, .53, vUvH.y) * smoothstep(.64, .61, vUvH.y)));`;
      if (kind !== "denim" && kind !== "knit") col += `{ float w = n3(vRest * 900.) * .5 + n3(vRest * 380.) * .5; diffuseColor.rgb *= mix(.965, 1.035, w); hb = w * .00016; }`;
      col += `if (seam.x > 0.) { float d = vUvH.x * .06 - seam.x; LINE(ink, d, .0006, 1. - rib); if (seam.y > 0.) LINE(ink, vUvH.y * .06 - seam.y, .0006, 1. - rib); ${kind === "denim" ? "diffuseColor.rgb = mix(diffuseColor.rgb, colB, ink * .8);" : ""} diffuseColor.rgb *= 1. - .20 * ink; hb -= ink * .0005; }
        if (rib > .5) { float r = cos(vUvH.x * 1608.495), fade = clamp(1.3 - fwidth(vUvH.x) * 256. * 2., 0., 1.); r = mix(.3, r, fade); diffuseColor.rgb *= mix(.78, 1.04, smoothstep(-1., .5, r)); hb = r * .0009; }
        diffuseColor.rgb *= mix(vec3(.34, .32, .38), vec3(1.), smoothstep(.0, .92, vTint.r));`;
      nrm = `{ float fd = clamp(1.25 - length(fwidth(vRest)) * 330., 0., 1.); normal = bumped(normal, -vViewPosition, hb * fd, 1.); }`;
    }
    if (kind === "shoe") {
      /* extra: 1 sole, .75 sock, .5 laces, 0 upper; on the upper uv = along the foot from the toes (0) to the heel (1), and across it. High shoes (tint.b) have a rubber toe cap and white laces */
      col = `float ex = vTint.a, sole = step(.9, ex), sock = step(.7, ex) * step(ex, .8), lace = step(.4, ex) * step(ex, .6), upr = step(ex, .1), high = step(.5, vTint.b), ink = 0.; vec2 w = vUvH; vec3 main = diffuseColor.rgb, acc = colB;
        if (upr > .5) { float e = fwidth(w.x) + .0005; float heel = smoothstep(.845 - e, .845 + e, w.x); diffuseColor.rgb = mix(main, acc, heel); ink = max(ink, smoothstep(1.4, .4, abs(w.x - .845) / e)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(main, vec3(1.), .35), vTint.g);
          if (high > .5) { float d = w.x - .165 + 1.6 * (w.y - .5) * (w.y - .5); diffuseColor.rgb = mix(diffuseColor.rgb, colC, smoothstep(e, -e, d)); ink = max(ink, smoothstep(1.4, .4, abs(d) / e)); } diffuseColor.rgb *= 1. - .22 * ink; }
        diffuseColor.rgb = mix(mix(diffuseColor.rgb, colC, max(sole, sock)), mix(acc, colC, high * step(vRest.y, .20) * step(.5, vTint.b)), lace);
        if (sole > .5) { float e = fwidth(w.y) + .002; diffuseColor.rgb = mix(diffuseColor.rgb, acc, smoothstep(.34 - e, .34 + e, w.y) * smoothstep(.52 + e, .52 - e, w.y)); }
        if (sock > .5) diffuseColor.rgb *= .92 + .08 * cos(atan(abs(vRest.x) - .110, vRest.z + .06) * 60.);
        diffuseColor.rgb *= mix(vec3(.40), vec3(1.), smoothstep(.0, .92, vTint.r));`;
      nrm = `{ float fd = clamp(1.25 - length(fwidth(vRest)) * 330., 0., 1.); normal = bumped(normal, -vViewPosition, (n3(vRest * 800.) * .00010 - ink * .0006) * fd, 1.); }`;
    }
    if (kind === "hat") {
      /* tint.a = the stuff (tools/avatar/hats.py STUFF): 0 cotton twill, .2 mesh, .4 felt, .6 straw, .8 tweed, 1 leather; uv = metres round the head and along the rows.
         seam.x = how many panels a cap has (stitched lines from the top), seam.y = metres between stitched rings on a brim (only where uv.y < seam.z, if that is set);
         with seam.y = 0, seam.z = metres between the rows of stitches along the edge of a peak (tint.g = PEAK in hats.py, uv.y = 1 at the edge) */
      head += "uniform vec3 seam; float hb;\n#define LINE(o, d, w, on) { float e_ = fwidth(d) * .8 + .0002; o = max(o, (on) * smoothstep(w + e_, w - e_ * .3, abs(d))); }\n";
      col = `float st = floor(vTint.a * 5. + .5), ink = 0.; hb = 0.; vec2 w = vUvH; diffuseColor.rgb = mix(mix(diffuseColor.rgb, colB, vTint.g), colC, vTint.b);
        vec3 q = vRest - vec3(0., 1.520, -.012); float az = atan(q.x, q.z), up = q.y / length(q);
        if (st < .5) { float m = n3(vRest * 48.), rd = az / 6.2831853, t = n3(vec3(rd * 906. + w.y * 900., w.y * 300., 1.)) * .6 + n3(vRest * 1300.) * .4, k = rd * 387. + w.y / .0026, tw = sin(k * 6.2832) * clamp(1.5 - fwidth(k) * 2.5, 0., 1.);   /* cotton: slanting twill lines, fine threads and soft, slightly worn patches */
          diffuseColor.rgb *= mix(.91, 1.05, m) * mix(.92, 1.06, t) * (1. + .07 * tw); hb = t * .00016 + m * .0010 + tw * .00010; }
        else if (st < 1.5) { vec2 g = fract(w * 260.) - .5; float h = smoothstep(.30, .18, length(g)); diffuseColor.rgb *= 1. - .25 * h; hb = -h * .0002; }
        else if (st < 2.5) { float m = n3(vRest * 70.), t = n3(vRest * 600.) * .45 + n3(vRest * 2600.) * .35 + n3(vRest * 7000.) * .2; diffuseColor.rgb *= mix(.90, 1.05, m) * mix(.90, 1.07, t); hb = t * .00020 + m * .00025; }   /* felt: a soft, fuzzy wool with a slightly mottled nap */
        else if (st < 3.5) { float r = w.y / .0075, k = fract(r), row = floor(r), d = fract(w.x / .009 + (mod(row, 2.) < 1. ? k : -k) * .9), fade = clamp(1.4 - fwidth(r) * 2., 0., 1.);
          float y = mix(.7, smoothstep(.0, .25, k) * smoothstep(1., .75, k) * (.75 + .25 * smoothstep(.0, .5, abs(d - .5) * 2.)), fade); diffuseColor.rgb *= mix(.72, 1.08, y) * mix(.94, 1.06, h21(vec2(row, floor(w.x / .03)))); hb = y * .0004; }
        else if (st < 4.5) { float c = w.x / .006, r = w.y / .006, hz = abs(fract(c * .5) - .5) * 2., t = fract(r + hz * .9), fade = clamp(1.4 - fwidth(c) * 2., 0., 1.), f = n3(vRest * 1800.);
          float y = mix(.6, smoothstep(.0, .3, t) * smoothstep(1., .6, t), fade); diffuseColor.rgb *= mix(.80, 1.08, y) * mix(.9, 1.08, f); float ht = n3(vRest * 3100.); diffuseColor.rgb *= mix(vec3(.86, .88, .92), vec3(1.10, 1.06, 1.0), ht); hb = y * .0003; }
        else { float t = n3(vRest * 900.); diffuseColor.rgb *= mix(.94, 1.05, t); hb = t * .00006; }
        if (seam.x > .5 && up > .35 && vTint.g < .5) { float p = az / 6.2832 * seam.x + .5, d = (fract(p) - .5) * 6.2832 / seam.x * length(q.xz), wide = seam.x > 7. ? 1.8 : 1.; LINE(ink, abs(d) - .0035 * wide, .0004 * wide, 1.); LINE(ink, d, .0009 * wide, smoothstep(.40, .55, up)); hb -= smoothstep(.006 * wide, 0., abs(d)) * .0006 * wide; }
        if (seam.y > .0 && (seam.z < .001 || w.y < seam.z)) { float d = (fract(w.y / seam.y) - .5) * seam.y; LINE(ink, d, .0005, 1. - vTint.g); }
        if (seam.y < .0001 && seam.z > .0) { float d = w.y - 1., k = d / seam.z, pk = step(.036, vTint.g) * step(vTint.g, .08) * step(.0, d), row = abs(fract(k) - .5) * seam.z, on = pk * step(k, 5.) * step(.5, k);   /* a peak: five rows of stitches along its edge */
          LINE(ink, row, .0004, on * (.55 + .45 * smoothstep(.25, .35, abs(fract(w.x / .0034) - .5)))); hb -= on * smoothstep(.0014, 0., row) * .00035; }
        diffuseColor.rgb *= 1. - .30 * ink; hb -= ink * .0004;
        diffuseColor.rgb *= mix(vec3(.36, .33, .36), vec3(1.), smoothstep(.0, .92, vTint.r));`;
      nrm = `{ float fd = clamp(1.25 - length(fwidth(vRest)) * 330., 0., 1.); normal = bumped(normal, -vViewPosition, hb * fd, 1.); }`;
      f = f.replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness - (floor(vTint.a * 5. + .5) > 4.5 ? .35 : 0.);");
    }
    if (kind === "scarf") {
      /* head cloths and the beanie (tools/avatar/covers.py). tint.a = the stuff: 0 crepe, .25 jersey, .5 cotton, .75 cord, 1 knit; uv = metres round and along the cloth
         (on the beanie uv.x counts the ribs). seam.x = 1: the shemagh's checks in the second colour */
      head += "uniform vec3 seam; float hb;\n";
      col = `float st = floor(vTint.a * 4. + .5); hb = 0.; vec2 w = vUvH; vec3 second = colB;
        if (seam.x > .5 && st > 1.5 && st < 2.5) { /* squares in every other place, tied together at the corners; along the hem (tint.g: how near it is) a border of stripes */
          vec2 p = w / .0112, f = abs(fract(p) - .5), c = .5 - f, e = fwidth(p) * .75 + .001; float odd = mod(floor(p.x) + floor(p.y), 2.), sq = smoothstep(.46 + e.x, .46 - e.x, f.x) * smoothstep(.46 + e.y, .46 - e.y, f.y) * (1. - odd), tie = smoothstep(.17 + e.x, .17 - e.x, c.x + c.y);
          float k = mix(.50, max(sq, tie), clamp(1.6 - max(e.x, e.y) * 1.6, 0., 1.)), hd = (1. - vTint.g) * .045, he = fwidth(hd) + .0002;
          #define BAND(a, b) (smoothstep(a - he, a + he, hd) * smoothstep(b + he, b - he, hd))
          if (vTint.g > .001) k = mix(k, BAND(-.01, .0025) + BAND(.0065, .0085) + BAND(.0125, .0245) * .75 + BAND(.0285, .0305), smoothstep(.0345 + he, .0345 - he, hd));
          diffuseColor.rgb = mix(diffuseColor.rgb, colB, .08 + k * .88); }
        if (st > 1.5 && st < 2.5) second = diffuseColor.rgb;
        diffuseColor.rgb = mix(mix(diffuseColor.rgb, second, vTint.g), colC, vTint.b);
        if (st < .5) { float t = n3(vec3(w * vec2(1500., 420.), 2.)) * .55 + n3(vRest * 520.) * .45; diffuseColor.rgb *= mix(.955, 1.04, t); hb = t * .00013; }
        else if (st < 1.5) { float t = n3(vRest * 1700.); diffuseColor.rgb *= mix(.975, 1.02, t); hb = t * .00005; }
        else if (st < 2.5) { float t = n3(vec3(w * 1300., 1.)) * .5 + n3(vRest * 700.) * .5; diffuseColor.rgb *= mix(.96, 1.035, t); hb = t * .00012; }
        else if (st < 3.5) { float a = atan(vRest.x, vRest.z + .012) * 150. + vRest.y * 900., t = mix(.5, .5 + .5 * sin(a), clamp(1.5 - fwidth(a) * .5, 0., 1.)); diffuseColor.rgb *= mix(.82, 1.22, t); hb = t * .0005; }
        if (seam.y > .5) { vec3 q = vRest - vec3(0., 1.250, -.030); float az = atan(q.x, q.z), rr = length(q.xz), ink = 0., e0 = fwidth(az) * rr + .0002, lo = smoothstep(1.345, 1.325, vRest.y) * step(-.5, q.z), d = min(abs(az), abs(abs(az) - .62)) * rr; ink = lo * smoothstep(.0011 + e0, .0011 - e0, d);
          float e1 = fwidth(vRest.y) + .0002; ink = max(ink, smoothstep(.0011 + e1, .0011 - e1, abs(vRest.y - 1.296)) * smoothstep(1.2, .6, abs(az))); float e2 = fwidth(vRest.x) + .0002; ink = max(ink, smoothstep(.0011 + e2, .0011 - e2, abs(abs(vRest.x) - .046)) * smoothstep(1.555, 1.585, vRest.y));
          diffuseColor.rgb *= 1. - .42 * ink; hb -= ink * .0011; }
        if (st > 3.5) { float r = cos(w.x * 6.2832), fade = clamp(1.4 - fwidth(w.x) * 2.4, 0., 1.), row = w.y / .0042 + abs(fract(w.x * 2.) - .5) * .9, y = smoothstep(.5, .15, abs(fract(row) - .5)), fy = clamp(1.4 - fwidth(row) * 2.2, 0., 1.);
          r = mix(.2, r, fade); y = mix(.7, y, fy); diffuseColor.rgb *= mix(.70, 1.06, smoothstep(-1., .6, r)) * mix(.84, 1.06, y); hb = r * .0006 + y * .0005; }
        /* deep in a fold the light has been thrown back from the cloth itself, so the shade there takes the cloth's own colour */
        { float ao = mix(.16, 1., smoothstep(.0, .95, vTint.r)); vec3 al = diffuseColor.rgb; diffuseColor.rgb *= max(vec3(ao), ((ao * (2.0404 * al - .3324) + (-4.7951 * al + .6417)) * ao + (2.7552 * al + .6903)) * ao); }`;
      nrm = `{ float fd = clamp(1.25 - length(fwidth(vRest)) * 330., 0., 1.); normal = bumped(normal, -vViewPosition, hb * fd, 1.); }`;
      f = f.replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness - (abs(vTint.a - .25) < .1 ? .16 : abs(vTint.a - .75) < .1 ? .30 : 0.);");
    }
    if (kind === "plain") { col = "diffuseColor.rgb = mix(mix(diffuseColor.rgb, colB, vTint.g), colC, vTint.b); diffuseColor.rgb *= mix(.3, 1., vTint.r);"; f = f.replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(roughness, .16, vTint.g);"); }
    if (kind === "frame") {
      /* tint on glasses, headphones and earrings: light, second colour, soft and dark (cushions, pads), metal. gloss > 1 = tortoiseshell with spots of colC */
      col = `if (gloss > 1.5) { float t = n3(vRest * vec3(150., 95., 150.)) * .65 + n3(vRest * vec3(330., 210., 330.)) * .35; diffuseColor.rgb = mix(diffuseColor.rgb, colC, smoothstep(.50, .72, t) * .85); }
        diffuseColor.rgb = mix(diffuseColor.rgb, colB, vTint.g); diffuseColor.rgb *= mix(1., .55, vTint.b) * mix(.35, 1., smoothstep(.0, .9, vTint.r));`; head += "uniform float gloss;\n";
      f = f.replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(mix(roughness, .24, vTint.a), .75, vTint.b);").replace("#include <metalnessmap_fragment>", "float metalnessFactor = vTint.a * .72;");
    }
    /* a lens is as clear as it is tinted, but what it mirrors is always seen; sunglasses are a little lighter at the bottom */
    if (kind === "lens") f = f.replace("#include <opaque_fragment>", "diffuseColor.a *= mix(.90, 1., vUvH.y); { float m_ = max(totalSpecular.r, max(totalSpecular.g, totalSpecular.b)); outgoingLight = totalDiffuse * diffuseColor.a + totalSpecular; diffuseColor.a = clamp(diffuseColor.a + m_, 0., 1.); outgoingLight /= max(diffuseColor.a, .001); }\n#include <opaque_fragment>");
    if (kind === "hair") {
      /* strands in three sizes run along the lock: they tilt the light a little and break up the shine, so the lock looks combed and not moulded. uv = across the lock (-1..1) and metres along it */
      head += `uniform float gloss; varying vec3 vAlong; vec3 hT; vec3 hTip; float hS; float hK;
        float strands(float u, float v, float id, float f1, float f2, float f3){ return n2(vec2(u * 3.4 + id, v * 5. + id * .7)) * .50 + mix(.5, n2(vec2(u * 9. + id * 3., v * 7.)), f1) * .28 + mix(.5, n2(vec2(u * 26. + id * 7., v * 9.)), f2) * .15 + mix(.5, n2(vec2(u * 64. + id * 11., v * 12.)), f3) * .10; }\n`;
      col = `float hid = floor(vTint.a * 255. + .5) * 7.31, hw = fwidth(vUvH.x), f1 = clamp(1.3 - hw * 9., 0., 1.), f2 = clamp(1.3 - hw * 26., 0., 1.), f3 = clamp(1.3 - hw * 64., 0., 1.), he = max(hw, .012);
        hS = strands(vUvH.x, vUvH.y, hid, f1, f2, f3); hK = (strands(vUvH.x + he, vUvH.y, hid, f1, f2, f3) - strands(vUvH.x - he, vUvH.y, hid, f1, f2, f3)) / (2. * he);
        diffuseColor.rgb = mix(diffuseColor.rgb, colB, clamp(vTint.g * .85 + (hS - .5) * .55 + (vTint.b - .5) * .30, 0., 1.)); diffuseColor.rgb *= mix(.86, 1.14, hS) * mix(.92, 1.08, vTint.b); hTip = diffuseColor.rgb;
        diffuseColor.rgb *= mix(vec3(.46, .38, .36), vec3(1.), smoothstep(.0, .85, vTint.r)); if (!gl_FrontFacing) diffuseColor.rgb *= .42;`;
      nrm = `hT = normalize(vAlong); hT = normalize(hT - normal * dot(hT, normal) + 1e-5); vec3 hB = cross(hT, normal); normal = normalize(normal - hB * clamp(hK * .16, -.55, .55));`;
      f = f.replace("#include <lights_physical_pars_fragment>", lights(c => c.replace(DIRECT, `vec3 irradiance = pow(saturate((dot(geometryNormal, directLight.direction) + .30) / 1.30), 1.1) * directLight.color;`).replace(SPEC, `
          float sh = (hS - .5) * .55; vec3 hH = normalize(directLight.direction + geometryViewDir), t1 = normalize(hT + geometryNormal * (sh - .08)), t2 = normalize(hT + geometryNormal * (sh + .16)); float a1 = dot(t1, hH), a2 = dot(t2, hH);
          float k1 = pow(sqrt(max(0., 1. - a1 * a1)), 90.), k2 = pow(sqrt(max(0., 1. - a2 * a2)), 18.), lit = smoothstep(-.10, .55, dot(geometryNormal, directLight.direction)) * smoothstep(.1, .85, vTint.r);
          reflectedLight.directSpecular += gloss * lit * directLight.color * (k1 * .13 * (.4 + hS) * (vec3(.62, .57, .54) + hTip) + k2 * .30 * (.4 + hS) * hTip);`)));
    }
    s.fragmentShader = f.replace("#include <common>", "#include <common>\n" + head).replace("#include <color_fragment>", "#include <color_fragment>\n" + col).replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + nrm);
    /* felt (fedora, cowboy hat, fez, beret) gets a velvety nap: a soft sheen in its own colour at the edges and no shine */
    if (kind === "hat") s.fragmentShader = s.fragmentShader.replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nif (vTint.a < .1) material.sheenColor *= .45; if (abs(vTint.a - .4) < .1) { material.sheenColor = mix(vec3(dot(diffuseColor.rgb, vec3(.34))), diffuseColor.rgb, .35) * 1.1 + .06; material.sheenRoughness = .32; material.roughness = 1.; material.specularColor *= .8; }");
    if (kind === "hair") s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= .75 * vTint.r * gloss;");
    if (kind === "scarf") s.fragmentShader = s.fragmentShader.replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.sheenColor *= smoothstep(.15, .9, vTint.r);").replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= smoothstep(.1, .9, vTint.r);");
    if (kind === "skin") s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= smoothstep(.1, .9, vTint.r) * (1. - vTint.a);")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nfloat drk = smoothstep(.0, .22, dot(diffuseColor.rgb, vec3(.34))); material.sheenColor *= drk * (1. - .85 * bz); material.specularColor *= mix(.25, 1., drk);");
  };
  m.customProgramCacheKey = () => "av3-" + kind;
  return m;
}
