import {SIDELIGHT} from "./fabric";
/* What a bag is made of, in the shader (kind "bag", shade.ts; the shapes: tools/avatar/bags.py). tint: r = light in the folds, g = the second colour (.5 = its edge, so that the line between two colours is sharp however
   coarse the points are), b = dark, a = the stuff, (number + .5) / 16 with the numbers of BAG_STUFF in bags.py:
     0 nylon   1 canvas   2 leather   3 patent   4 foil   5 suede   6 webbing   7 metal (b = 0 gold, .5 steel, 1 black)   8 net   9 zip   10 thread   11 cord   12 rubber   13 plush   14 print   15 bottle
   huv = metres on the cloth: along and across on a strap, a zip, a row of stitches or a cord. Everything is worked out per pixel, so it stays sharp close up; px = metres to a pixel, F(d) = how well a detail of d metres can be seen.
   hb = height of the grain and the threads, hc = height of the creases of worn cloth (seen from further off) */
export const BAG_HEAD = `float hb; float hc; float px; float rgh; float mtl; float glo;
float F(float d){ return clamp(1.6 - px / d * 1.1, 0., 1.); }
float soft_(vec3 p, float n){ return n3(p * vec3(n, n * 1.4, n)) * .65 + n3(p * vec3(n * 2.1, n * 2.7, n * 2.1) + 7.) * .35; }
float ridge_(vec3 p, float n){ vec3 q = p * vec3(n, n * 1.4, n); q += (n3(q * .5 + 3.) - .5) * 1.2; float a = 2. * n3(q) - 1., b = 2. * n3(q * 2.1 + 5.) - 1.; a = 1. - sqrt(a * a + .015); b = 1. - sqrt(b * b + .02); return a * a * .7 + b * b * .3; }
/* cells of uneven size, as the grain of leather: x = how far to the nearest groove, y = which cell */
vec2 cells_(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = vec2(x, y); float r = h21(i + c); vec2 q = c + vec2(r, fract(r * 57.3)) * .8 + .1 - f; float d = dot(q, q); if (d < a) { b = a; a = d; id = r; } else if (d < b) b = d; } return vec2(sqrt(b) - sqrt(a), id); }
float line_(float d, float w){ float e = fwidth(d) * .8 + 1e-5; return smoothstep(w + e, w - e * .4, abs(d)); }
`;
export const BAG_COL = `{ float st = floor(vTint.a * 16.); vec2 q = vUvH; px = length(fwidth(vRest)); hb = hc = 0.; mtl = 0.; rgh = .7; glo = 0.;
  float two = smoothstep(.5 - max(fwidth(vTint.g) * .7, .002), .5 + max(fwidth(vTint.g) * .7, .002), vTint.g); vec3 base = mix(mix(diffuseColor.rgb, colB, two), colC, vTint.b);
  if (st < .5) { /* nylon: a fine net woven in, crisp small creases, a dull shine */
    vec2 k = q / .0042, e = fwidth(k), g = smoothstep(.08 + e, .04 - e * .5, abs(fract(k) - .5)); float n = max(g.x, g.y) * clamp(1.4 - max(e.x, e.y) * 2.2, 0., 1.); base *= (1. - .09 * n) * mix(.97, 1.03, mix(.5, n2(q * 1900.), F(.001))); hb = n * .00010; hc = soft_(vRest, 34.) * .0007; rgh = .52; }
  else if (st < 1.5 || st > 13.5 && st < 14.5) { /* canvas: thick threads over and under each other, some thicker than others */
    vec2 k = q / .00165, c = fract(k) - .5; float ov = mod(floor(k.x) + floor(k.y), 2.), f = clamp(1.6 - max(fwidth(k.x), fwidth(k.y)) * 3.4, 0., 1.), h = ov > .5 ? (1. - 3. * c.y * c.y) * (1. - 1.4 * c.x * c.x) : (1. - 3. * c.x * c.x) * (1. - 1.4 * c.y * c.y), sl = n2(vec2(q.x * 60., q.y * 640.)) * .5 + n2(vec2(q.x * 640. + 30., q.y * 60.)) * .5;
    if (st > 13.) { /* our own print: a sun that goes down behind waves, in thick screen ink */
      vec2 p = q / .19; float r = length(p - vec2(0., .10)), sun = smoothstep(.262 + fwidth(r), .262 - fwidth(r), r), cutl = p.y - .10, gap = 0.; for (int i = 0; i < 5; i++) { float y = -.02 - float(i) * .052, w = .005 + float(i) * .0036; gap = max(gap, smoothstep(w + fwidth(cutl), w - fwidth(cutl), abs(cutl - y))); }
      float ink = sun * (1. - gap), sea = 0.; for (int i = 0; i < 4; i++) { float y = -.185 - float(i) * .062, a = p.y - y - .016 * sin(p.x * 17. + float(i) * 1.9), wd = .42 - float(i) * .055; sea = max(sea, smoothstep(.0115 + fwidth(a), .0115 - fwidth(a), abs(a)) * smoothstep(wd + .01, wd - .01, abs(p.x))); }
      ink = max(ink * step(-.17, p.y), sea) * mix(.80, 1., smoothstep(.10, .30, sl)); base = mix(base, colB, ink); hb += ink * .00006; h = mix(h, h * .6 + .3, ink); }
    base *= mix(1., mix(.80, 1.08, h), f) * mix(.93, 1.06, mix(.5, sl, F(.0022))) * mix(.96, 1.04, n3(vRest * 60.)); hb += h * .00026 * f; hc = soft_(vRest, 26.) * .0009; rgh = .93; }
  else if (st < 2.5) { /* leather: small pebbles with grooves between them, creases that are rubbed lighter on top */
    vec2 a = cells_(q / .0019), b = cells_(q / .0037 + 7.); float g = smoothstep(.02, .34, a.x) * .65 + smoothstep(.0, .22, b.x) * .35, w = ridge_(vRest, 30.), t = clamp(1.7 - px / .00075, 0., 1.); base *= mix(1., mix(.80, 1.07, g), t) * mix(.93, 1.05, mix(.5, n3(vRest * 210.), F(.0045))) * (.95 + .10 * n3(vRest * 34.)) * mix(1., mix(.96, 1.05, b.y), t * .6); base += base * smoothstep(.55, .95, w) * .16; hb = g * .00010 * t * t; hc = w * .0007 + soft_(vRest, 15.) * .0012; rgh = .52 - .10 * smoothstep(.5, .9, w) + .10 * (1. - g) * t; glo = .18; }
  else if (st < 3.5) { hc = soft_(vRest, 24.) * .0006; hb = n3(vRest * 800.) * .00002; rgh = .15; glo = 1.; }
  else if (st < 4.5) { /* foil: thin metal on soft leather, crumpled in small facets */
    float w = ridge_(vRest, 40.), s = ridge_(vRest + 3., 95.); base = mix(base * 1.15, vec3(dot(base, vec3(.34))) * 1.3 + .12, .30) * (.86 + .25 * w); hc = w * .0024 + s * .0007; hb = n2(q * 1500.) * .00005; rgh = .24 + .16 * n3(vRest * 70.); mtl = .82; }
  else if (st < 5.5) { /* suede: a short nap that lies this way and that, lighter where it is brushed up */
    float a = n3(vRest * 55.) * .6 + n3(vRest * 120.) * .4, f = n2(q * vec2(2600., 900.)) * .5 + n2(q * vec2(900., 2600.) + 5.) * .5, fr = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); base *= mix(.86, 1.12, smoothstep(.3, .7, a)) * mix(1., mix(.84, 1.14, f), F(.0010)); base += (base * .55 + .015) * pow(fr, 2.) * .8; hb = f * .00014; hc = soft_(vRest, 20.) * .0013; rgh = 1.; }
  else if (st < 6.5) { /* webbing: a herringbone of thick yarn */
    vec2 k = vec2(q.x / .0021, q.y / .0036); float z = abs(fract(k.y) - .5) * 2., r = abs(fract(k.x + z * .9) - .5) * 2., f = clamp(1.6 - fwidth(k.x) * 2., 0., 1.); r = mix(.5, smoothstep(.05, .8, r), f); base *= mix(.70, 1.10, r) * mix(1., .93, smoothstep(.8, 1., z) * f); hb = r * .00030; rgh = .86; }
  else if (st < 7.5) { base = vTint.b < .25 ? vec3(.90, .61, .24) : vTint.b < .75 ? vec3(.80, .81, .84) : vec3(.10, .10, .115); mtl = vTint.b < .75 ? .95 : .55; rgh = .20 + .10 * n3(vRest * 260.); hb = n3(vRest * 900.) * .00001; }
  else if (st < 8.5) { /* net: small open holes, the bag seen through them in the dark */
    vec2 k = q / .0034; k.x += .5 * mod(floor(k.y), 2.); vec2 c = fract(k) - .5; float d = length(c), f = clamp(1.6 - fwidth(k.y) * 1.6, 0., 1.), h = mix(.55, smoothstep(.24, .36, d), f); base = mix(base * .25, base * 1.05, h); hb = h * .00045; rgh = .8; }
  else if (st < 9.5) { /* a zip: two rows of teeth that grip each other, woven tape beside them */
    float y = q.y, s = y > 0. ? 0. : .5, k = q.x / .0025 + s, f = clamp(1.7 - fwidth(k) * 2., 0., 1.), e = fwidth(y) + 1e-5, on = smoothstep(.0024 + e, .0024 - e, abs(y)), tooth = smoothstep(.34, .22, abs(fract(k) - .5)) * smoothstep(-.0008, .0002, abs(y)), t = mix(.55, tooth, f);
    vec3 tape = colC * mix(.9, 1.25, smoothstep(.2, .8, abs(fract(q.x / .0012 + y / .0012) - .5) * 2.)); vec3 steel = vTint.b < .25 ? vec3(.90, .61, .24) : vec3(.80, .81, .84); base = mix(tape, steel * mix(.16, 1., t), on); hb = on * (.0002 + t * .0007); mtl = on * t * .8; rgh = mix(.85, .32, on); }
  else if (st < 10.5) { /* a row of stitches: each a short thick thread that dips into the cloth at both ends */
    float k = q.x / .0040, u = fract(k) - .5, v = q.y / .00062, e = fwidth(k), ev = fwidth(v), r = length(vec2(max(abs(u) - .27, 0.) * 6.4, v)), a = smoothstep(1. + ev, 1. - ev, r); a = mix(a * .72 + .0, a, clamp(1.5 - e * 1.6, 0., 1.)); if (a < .45) discard; float tw = sin((u * 14. + v) * 3.1416); base *= mix(.72, 1.12, 1. - r * r * .7) * mix(1., 1. + .12 * tw, clamp(1.4 - e * 4., 0., 1.)); hb = (1. - r * r) * .00030; rgh = .55; }
  else if (st < 11.5) { /* cord: braided strands, a fleck of the second colour here and there */
    float a = q.y / .0021, b = q.x / .0030, s = sin((a + b) * 3.1416) * sin((a - b) * 3.1416), f = clamp(1.6 - max(fwidth(a), fwidth(b)) * 1.8, 0., 1.), h = mix(.6, abs(s), f), fl = step(.86, h21(floor(vec2(a + b, a - b)))); base = mix(base, colB, fl * .8 * f * (1. - two)); base *= mix(.66, 1.10, sqrt(h)); hb = sqrt(h) * .00035; rgh = .72; }
  else if (st < 12.5) { base *= .97 + .06 * n3(vRest * 500.); hb = n3(vRest * 1500.) * .00002; rgh = .48; }
  else if (st < 13.5) { /* plush: short soft hairs in small tufts */
    float a = n3(vRest * 260.), b = n3(vRest * 640.), c = n3(vRest * 1700.), fr = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); base *= mix(1., mix(.80, 1.13, a * .5 + b * .5), F(.004)) * mix(1., mix(.86, 1.12, c), F(.0012)); base += (base * .35 + .03) * pow(fr, 1.8) * .9; hb = a * .0011 * F(.004) + b * .0006 * F(.002) + c * .0002; hc = soft_(vRest, 30.) * .0012; rgh = 1.; }
  else { base = mix(base, vec3(1.), .10); rgh = .12; glo = .8; }
  diffuseColor.rgb = base * mix(vec3(.34, .32, .38), vec3(1.), smoothstep(.0, .92, vTint.r)); }`;
export const BAG_NRM = `{ float fd = clamp(1.25 - px * 330., 0., 1.); normal = bumped(normal, -vViewPosition, hb * fd + hc * F(.010), 1.); }`;
export const BAG_ROUGH = `float roughnessFactor = clamp(rgh, .08, 1.);`;
export const BAG_METAL = `float metalnessFactor = mtl;`;
/* the same window at the side as on the clothes, and a hard clear shine on patent leather and plastic; metal keeps what it mirrors */
export const BAG_LIGHT = `vec3 vw_ = normalize(vViewPosition), rf_ = reflect(-vw_, normal); if (mtl < .4) ${SIDELIGHT} else { /* metal is seen by what it mirrors: a dark floor, a bright wall over the horizon, two lamps */
  float deep = smoothstep(.0, .95, vTint.r), y = rf_.y + .22 * rf_.x, wall = smoothstep(-.10, .22, y) * mix(1., .45, smoothstep(.45, .95, y)), lamp = smoothstep(.72, .90, dot(rf_, normalize(vec3(-.55, .55, .62)))) + .5 * smoothstep(.86, .95, dot(rf_, normalize(vec3(.70, .25, .66)))), low = smoothstep(-.35, -.95, y) * .22;
  reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular * .6, diffuseColor.rgb * (.13 + .85 * wall + low + .9 * lamp), .85) * mix(.35, 1., deep); reflectedLight.directSpecular *= mix(.4, 1., deep); }
if (glo > 0.) { float fr = .06 + .94 * pow(1. - saturate(dot(vw_, normal)), 4.), w = smoothstep(.62, .80, dot(rf_, normalize(vec3(-.55, .55, .62)))) * .55 + smoothstep(.86, .93, dot(rf_, normalize(vec3(.70, .25, .66)))) * .25 + smoothstep(-.2, 1., rf_.y) * .10; reflectedLight.directSpecular += vec3(1., .98, .95) * w * glo * smoothstep(.2, .9, vTint.r) * (.35 + fr); }`;
/* the colour that goes with the chosen one: "deep" = the same, darker, "tan" = natural leather, "cream" = light trimmings (dark ones on a light bag), "pale" = nearly white with a breath of the colour */
export function mate(hex: string, duo = "deep") {
  const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), lum = v[0] * .3 + v[1] * .59 + v[2] * .11, to = (k: number) => "#" + v.map(x => Math.round(x * k).toString(16).padStart(2, "0")).join("");
  if (duo === "pale") return "#" + v.map(x => Math.round(x * .16 + 255 * .84).toString(16).padStart(2, "0")).join("");
  return duo === "tan" ? (Math.abs(v[0] - 178) + Math.abs(v[1] - 120) + Math.abs(v[2] - 72) < 110 ? "#5b3a24" : "#a9713f") : duo === "cream" ? (lum > 190 ? "#4b4742" : "#efe6d4") : lum < 60 ? "#54565e" : to(lum > 190 ? .72 : .58);
}
