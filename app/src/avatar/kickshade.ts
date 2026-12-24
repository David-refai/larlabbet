/* What a shoe is made of, in the shader (kind "kick", shade.ts). The shoes themselves: tools/avatar/footwear.py.
   tint: r = light, g = how far from the edge of the piece (12 mm = 1), b = slot of the palette * 4 + seam, of 32 (seam: 1 one row of stitches, 2 two rows, 3 a pressed edge), a = the stuff, of 16, in the order of STUFF there.
   huv = metres along the edge, and metres up from the ground. kpal = the eight colours of the shoe, the last one is the thread */
export const KICK_HEAD = "uniform vec3 kpal[8]; float kh, kr, km, kn;\n";
export const KICK_COL = `{ int st = int(vTint.a * 16.), cs = int(vTint.b * 32.), sl = cs / 4, se = cs - sl * 4; vec3 base = kpal[sl], p = vRest; float px = length(fwidth(p)), F1 = clamp(1.5 - px * 1500., 0., 1.), F2 = clamp(1.4 - px * 520., 0., 1.), D = vTint.g * .012, lum = dot(base, vec3(.3, .6, .1)); vec2 e = vUvH; kh = 0.; kr = .5; km = 0.; kn = 0.;
  if (st == 0 || st == 7 || st == 11) {      /* leather: fine pores, soft wrinkles where the foot bends; 7 = softer with a coarser grain; 11 = small punched holes */
    float big = st == 7 ? 1. : 0., g = n3(p * mix(1500., 900., big)) * .6 + n3(p * mix(3100., 1900., big)) * .4, g2 = n3(p * mix(760., 520., big)), n0 = n3(p * 45.);
    float toes = (1. - big) * smoothstep(.036, .0, abs(p.z - .050)) * smoothstep(.036, .050, p.y) * smoothstep(.090, .075, p.y), ank = smoothstep(.030, .0, abs(p.y - .112)), c1 = 1. - abs(2. * n3(vec3(p.x * 11., p.y * 26., p.z * 200. + 1.6 * n0)) - 1.), c2 = 1. - abs(2. * n3(vec3(p.x * 14., p.y * 180. + 2. * n0, p.z * 14.)) - 1.), cr = max(toes * smoothstep(.72, .98, c1), ank * smoothstep(.72, .98, c2) * .9);      /* thin creases across the toes and round the ankle */
    kh = g * mix(.00008, .00016, big) * F1 + g2 * mix(.00013, .00024, big) * F2 - cr * .00050 + (toes * c1 + ank * c2) * .00025 + n3(p * 70.) * .00035; base *= .94 + .06 * g * F1 + .06 * g2 * F2 + .08 * (n3(p * 38.) - .5); base *= 1. - .22 * cr; kr = mix(.45, .60, big) + .16 * (n3(p * 90.) - .5) + .10 * (g2 - .5) * F2;
    if (st == 11) { vec2 q = vec2(p.x - .137, p.z) / .0062; q.x += .5 * mod(floor(q.y), 2.); float r = length(fract(q) - .5) * .0062, h = smoothstep(.00115, .00075, r) * smoothstep(.0040, .0065, D + .001); base *= 1. - .72 * h; kh -= h * .0006; } }
  else if (st == 1) { float g = n3(p * 1300.) * .5 + n3(p * vec3(500., 900., 500.)) * .5, c = n3(p * 60.) * .6 + n3(p * 160.) * .4; base *= .86 + .20 * c + .10 * (g - .5) * F1; kh = g * .00016 * F1; kr = .96; kn = .55; }
  else if (st == 2) { vec2 q = vec2(p.z + p.x * .5, p.y + p.x * .35) * 640.; float r = sin(q.x) * sin(q.y + sin(q.x * .5)); base *= mix(1., .80 + .26 * smoothstep(-.6, .7, r), F2); kh = r * .00022 * F2; kr = .92; }
  else if (st == 3) { vec2 q = vec2(p.z + p.x * .6, p.y + p.x * .4) * 1500.; float r = max(sin(q.x) * step(0., sin(q.x * .5 + q.y * .5)), sin(q.y)); base *= mix(1., .90 + .12 * r, F1) * (.95 + .10 * n3(p * 420.)); kh = r * .00012 * F1; kr = .90; }
  else if (st == 4 || st == 14) { float g = n3(p * 1800.); kh = g * .00004 * F1; base *= .985 + .03 * g; kr = st == 4 ? .58 : .78; }
  else if (st == 5) { float r = sin((p.x + p.y * .7) * 2600.) * sin((p.z + p.y * .7) * 2600.); base *= mix(1., .92 + .10 * r, F1); kh = r * .00012 * F1; kr = .88; }
  else if (st == 6) { float r = cos(atan(abs(p.x) - .110, p.z + .068) * 72.); base = kpal[5] * (.93 + .07 * r); kh = r * .0004 * F2; kr = .95; }
  else if (st == 8) kr = .16;
  else if (st == 9) { vec2 q = abs(fract(vec2(p.z + p.x, p.y) * 260.) - .5); float r = smoothstep(.42, .49, max(q.x, q.y)); kh = n3(p * vec3(90., 160., 90.)) * .0007 + r * .00004 * F1; kr = .48; }
  else if (st == 10) { kr = .30; km = .85; }
  else if (st == 12) { float g = n3(p * 1100.); base *= .92 + .12 * g; kh = g * .00015 * F1; kr = .95; }
  else if (st == 15) { float r = sin(e.y * 3600.); base *= mix(1., .82 + .18 * r, F2); kh = r * .0002 * F2; kr = .9; }
  if (se > 0) {      /* the seams follow the edge: a thread in every stitch, and the leather is drawn in under it */
    float w = fwidth(D) + 1e-5, row = se == 3 ? 9. : abs(D - .0024); if (se == 2) row = min(row, abs(D - .0046)); float d = fract(e.x / .0026), on = smoothstep(.10, .20, d) * smoothstep(.96, .86, d), fd = clamp(1.6 - w * 2200., 0., 1.), ed = step(fwidth(e.x), .004), line = smoothstep(.00042 + w * .6, .00020, row) * ed, groove = smoothstep(.0011 + w, .0002, row) * ed;
    base *= 1. - .22 * groove; base = mix(base, mix(kpal[7], base * 1.2, .5), line * mix(.55, on * .95, fd)); kh += -groove * .00035 + line * on * .00040 * fd; base *= mix(.80, 1., smoothstep(0., .0009, D)); }
  diffuseColor.rgb = base * mix(vec3(.24, .235, .26), vec3(1.), smoothstep(.02, .95, vTint.r)); kh *= clamp(1.3 - px * 330., 0., 1.); }`;
export const KICK_NRM = `normal = bumped(normal, -vViewPosition, kh, 1.);`;
export const KICK_ROUGH = "float roughnessFactor = kr;";
export const KICK_METAL = "float metalnessFactor = km;";
