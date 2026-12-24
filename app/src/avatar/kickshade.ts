/* What a shoe is made of, in the shader (kind "kick", shade.ts). The shoes themselves: tools/avatar/footwear.py.
   tint: r = light, g = how far from the edge of the piece (12 mm = 1; on a sole = how far up its side), b = slot of the palette * 4 + seam, of 32 (seam: 1 one row of stitches, 2 two rows, 3 a pressed edge), a = the stuff, of 16, in the order of STUFF there.
   huv = metres along the edge, and metres up from the ground. kpal = the eight colours of the shoe, the last one is the thread.
   David 2026-12-24: like real leather, matt, never one flat colour, no dough and no bright shine. So: `cells` = the grain, small pebbles with darker furrows between them; `tone` = the dye lies uneven, darker down at the sole and
   along the seams, lighter where the leather is worn; KICK_LIGHT = one window from the side, deep shade on the other side and in every fold, and only a soft, broad gleam (`ks` = how much of the shine is left) */
export const KICK_HEAD = `uniform vec3 kpal[8]; float kh, kr, km, ks;
vec2 cells(vec3 x){ vec3 i = floor(x), f = x - i; float a = 9., b = 9.; for (int u = -1; u <= 1; u++) for (int v = -1; v <= 1; v++) for (int w = -1; w <= 1; w++) { vec3 o = vec3(u, v, w), c = i + o, d = o + vec3(h31(c), h31(c + 7.1), h31(c + 13.7)) - f; float r = dot(d, d); if (r < a) { b = a; a = r; } else if (r < b) b = r; } return sqrt(vec2(a, b)); }
float ridged(vec3 x){ return 1. - abs(2. * n3(x) - 1.); }
`;
export const KICK_COL = `{ int st = int(vTint.a * 16.), cs = int(vTint.b * 32.), sl = cs / 4, se = cs - sl * 4; vec3 base = kpal[sl], p = vRest; float px = length(fwidth(p)), D = vTint.g * .012, lum = dot(base, vec3(.3, .6, .1)), dark = 1. - smoothstep(.03, .22, lum), pale = smoothstep(.35, .70, lum); vec2 e = vUvH; kh = 0.; kr = .8; km = 0.; ks = .5;
  #define FADE(s) clamp(1.7 - px / (s), 0., 1.)
  float hide = st == 0 || st == 7 || st == 11 ? 1. : 0., cut = hide * step(D, .00002) * step(float(se), .5);
  if (hide > .5) {      /* leather; 7 = softer with a coarser grain; 11 = small punched holes */
    float big = st == 7 ? 1. : 0., n0 = n3(p * 45.); vec3 w = p + (vec3(n3(p * 210.), n3(p * 210. + 9.), n3(p * 210. + 21.)) - .5) * .0022;
    vec2 c = cells(w * mix(980., 700., big)), c2 = cells(w * mix(420., 330., big)); float peb = smoothstep(.02, .42, c.y - c.x), peb2 = smoothstep(.0, .22, c2.y - c2.x), f1 = FADE(.0006), f2 = FADE(.0013), pore = n3(p * 2600.);
    float toes = (1. - big) * smoothstep(.034, .0, abs(p.z - .050)) * smoothstep(.034, .048, p.y) * smoothstep(.092, .076, p.y), ank = smoothstep(.034, .0, abs(p.y - .112)), r1 = ridged(vec3(p.x * 11., p.y * 26., p.z * 190. + 1.6 * n0)), r2 = ridged(vec3(p.x * 14., p.y * 170. + 2. * n0, p.z * 14.)), cr = max(toes * smoothstep(.70, .99, r1), ank * smoothstep(.70, .99, r2));
    kh = peb * .00010 * f1 + peb2 * .00011 * f2 + pore * .00003 * f1 - cr * .00062 + (toes * r1 + ank * r2) * .00035 + n3(p * 60.) * .00045;
    float tone = (n3(p * 20.) - .5) * .34 + (n3(p * 52.) - .5) * .16, low = smoothstep(.050, .022, p.y), rub = smoothstep(.45, .80, n3(p * 34. + 5.));
    vec3 deep = mix(vec3(.60, .58, .60), vec3(.80, .765, .71), pale), worn = mix(base * 1.5 + .018, base * 1.06, pale);
    base *= 1. + tone * mix(1., .45, pale); base *= mix(vec3(1.), deep, low * .75); base *= mix(vec3(1.), deep, (1. - smoothstep(.0, .0085, D)) * (se > 0 ? .50 : .0)); base = mix(base, worn, rub * mix(.22, .20, pale)); base *= 1. - mix(.20, .07, pale) * (1. - peb) * f1; base *= 1. - mix(.13, .05, pale) * (1. - peb2) * f2; base *= mix(vec3(1.), deep, cr * .9); base = mix(base, worn, (toes * smoothstep(.45, .7, r1) * (1. - cr)) * .20);
    kr = mix(.60, .70, big) + .14 * (n3(p * 60.) - .5); ks = mix(.80, .60, big);
    base = mix(base, mix(kpal[sl] * 1.55 + .012, kpal[sl] * .74, pale), cut * .8); kr = mix(kr, .95, cut); ks *= 1. - .8 * cut;      /* the raw edge where the leather was cut */
    if (st == 11) { vec2 q = vec2(p.x - .137, p.z) / .0062; q.x += .5 * mod(floor(q.y), 2.); float r = length(fract(q) - .5) * .0062, h = smoothstep(.00115, .00075, r) * smoothstep(.0040, .0065, D + .001); base *= 1. - .80 * h; kh -= h * .0008; } }
  else if (st == 1) { float g = n3(p * 1300.) * .5 + n3(p * vec3(500., 900., 500.)) * .5, c = n3(p * 60.) * .6 + n3(p * 160.) * .4; base *= .80 + .32 * c + .16 * (g - .5) * FADE(.0008); kh = g * .00020 * FADE(.0008); kr = 1.; ks = .1; }
  else if (st == 2) { vec2 q = vec2(p.z + p.x * .5, p.y + p.x * .35) * 640.; float r = sin(q.x) * sin(q.y + sin(q.x * .5)), f = FADE(.0022); base *= mix(1., .72 + .36 * smoothstep(-.6, .7, r), f) * (.92 + .16 * n3(p * 40.)); kh = r * .00024 * f; kr = .95; ks = .2; }
  else if (st == 3) { vec2 q = vec2(p.z + p.x * .6, p.y + p.x * .4) * 1500.; float r = max(sin(q.x) * step(0., sin(q.x * .5 + q.y * .5)), sin(q.y)), f = FADE(.0010); base *= mix(1., .84 + .20 * r, f) * (.90 + .20 * n3(p * 420.)) * (.94 + .12 * n3(p * 30.)); kh = r * .00014 * f; kr = .96; ks = .15; }
  else if (st == 4 || st == 14) {      /* rubber: dull, scuffed, dirtier towards the ground. With a seam: a groove round the side with stitches lying in it, and fine lines below */
    float g = n3(p * 1800.), u = vTint.g, sc = n3(vec3(p.x * 60., p.y * 420., p.z * 60.)); kh = g * .00006 * FADE(.0008) + sc * .00005; base *= (.94 + .06 * g + .05 * sc) * mix(mix(.70, .82, pale), 1., smoothstep(.0, .020, p.y)); kr = st == 4 ? .82 : .92; ks = .30;
    if (se > 0) { float wd = fwidth(u) + 1e-4, gr = smoothstep(.055 + wd, .03, abs(u - .80)), d = fract(e.x / .0040), on = smoothstep(.10, .20, d) * smoothstep(.92, .82, d), th = smoothstep(.030 + wd, .012, abs(u - .80)) * on * clamp(1.6 - fwidth(e.x) * 700., 0., 1.), ln = float(se == 1) * smoothstep(.16, .04, abs(fract(u * 5.) - .5)) * step(u, .62) * step(.10, u); base *= 1. - .42 * gr; base = mix(base, mix(kpal[7], kpal[sl], .35), th); kh += -gr * .0007 + th * .0006 - ln * .00020 * FADE(.0022); base *= 1. - .14 * ln * FADE(.0022); } }
  else if (st == 5) { float r = abs(fract((p.x + p.y * .7 + p.z * .3) * 620.) - .5) * 2., q = sin((p.z + p.y * .7) * 2600.), f = FADE(.0011); base *= mix(.92, .74 + .30 * r + .08 * q, f) * (.92 + .16 * n3(p * 300.)); kh = r * .00020 * f; kr = .95; ks = .15; }
  else if (st == 6) { float r = cos(atan(abs(p.x) - .110, p.z + .068) * 72.); base = kpal[5] * (.86 + .13 * r) * (.95 + .10 * n3(p * 500.)); kh = r * .0004 * FADE(.0035); kr = 1.; ks = .1; }
  else if (st == 8) { kr = .16; ks = 1.; }
  else if (st == 9) { vec2 q = abs(fract(vec2(p.z + p.x, p.y) * 260.) - .5); float r = smoothstep(.42, .49, max(q.x, q.y)); kh = n3(p * vec3(90., 160., 90.)) * .0007 + r * .00004 * FADE(.0009); base *= .90 + .20 * n3(p * 50.); kr = .66; ks = .5; }
  else if (st == 10) { kr = .42; km = .80; ks = .8; base *= .8 + .3 * n3(p * 700.); }
  else if (st == 12) { float g = n3(p * 1100.); base *= .84 + .24 * g; kh = g * .00015 * FADE(.0008); kr = 1.; ks = .1; }
  else if (st == 15) { float r = sin(e.y * 3600.), f = FADE(.0022); base *= mix(1., .74 + .26 * r, f); kh = r * .0002 * f; kr = .95; ks = .2; }
  if (se > 0 && st != 4 && st != 14) {      /* the seams follow the edge: a thread in every stitch, and the leather is drawn in under it */
    float w = fwidth(D) + 1e-5, row = se == 3 ? 9. : abs(D - .0024); if (se == 2) row = min(row, abs(D - .0046)); float d = fract(e.x / .0028), on = smoothstep(.10, .20, d) * smoothstep(.94, .84, d), fd = clamp(1.6 - w * 2200., 0., 1.), ed = step(fwidth(e.x), .004), line = smoothstep(.00040 + w * .6, .00018, row) * ed, groove = smoothstep(.0013 + w, .0002, row) * ed;
    base *= 1. - .42 * groove; base = mix(base, mix(kpal[7], base * 1.3, .35), line * mix(.45, on * .95, fd)); kh += -groove * .00055 + line * on * .00050 * fd; base *= mix(.72, 1., smoothstep(0., .0010, D)); }
  diffuseColor.rgb = base * mix(vec3(.16, .155, .18), vec3(1.), smoothstep(.02, .95, pow(vTint.r, 1.25))); kh *= clamp(1.4 - px * 300., 0., 1.); }`;
export const KICK_NRM = `normal = bumped(normal, -vViewPosition, kh, 1.);`;
export const KICK_ROUGH = "float roughnessFactor = kr;";
export const KICK_METAL = "float metalnessFactor = km;";
export const KICK_LIGHT = `{ vec3 nk = normalize(mix(normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), normal, .22)); float sd = dot(nk, vec3(-.70, .52, .49)), sl = smoothstep(-.36, .98, sd), deep = smoothstep(.0, .95, vTint.r), dk = 1. - smoothstep(.02, .14, dot(diffuseColor.rgb, vec3(.34))); sl = mix(sl, sl * sl, dk * .8); vec3 form = mix(mix(vec3(.40, .40, .44), vec3(.30, .31, .36), dk), mix(vec3(1.24, 1.18, 1.10), vec3(3.00, 2.93, 2.82), dk), sl);
  reflectedLight.directDiffuse *= form; reflectedLight.indirectDiffuse *= form * mix(.35, 1., deep); reflectedLight.directSpecular *= ks * mix(.4, 1., deep); reflectedLight.indirectSpecular *= ks * deep * mix(.55, 1., smoothstep(-.3, .7, sd)); }`;
