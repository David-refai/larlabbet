/* What a bag is made of, in the shader (kind "bag", shade.ts). tint: r = light in the folds, g = the second colour (a darker shade of the chosen one), b = dark (zips, cord ends),
   a = the stuff, as BAG_STUFF in tools/avatar/bags.py: 0 nylon (fine ripstop squares), .25 canvas (a coarse weave), .5 leather (grain),
   .75 metal (buckles, pullers, rings), .95 webbing (the ribs of a woven strap). huv = metres along and across the cloth */
export const BAG_COL = `{ float st = vTint.a, hb = 0.; vec2 q = vUvH; vec3 base = mix(mix(diffuseColor.rgb, diffuseColor.rgb * .58 + .015, vTint.g), colC, vTint.b);
  float fd = clamp(1.25 - length(fwidth(vRest)) * 330., 0., 1.);
  if (st < .12) { vec2 g = abs(fract(q * 190.) - .5); float l = smoothstep(.44, .49, max(g.x, g.y)) * clamp(1.6 - fwidth(q.x * 190.) * 3., 0., 1.); hb = l * .00005 + n2(q * 2400.) * .00003; base *= 1. - .025 * l; }
  else if (st < .37) { float w = sin(q.x * 3770.) * sin(q.y * 3770.); hb = w * .00010 + n2(q * 900.) * .00008; base *= 1. + w * .05 * fd + (n2(q * 300.) - .5) * .06; }
  else if (st < .62) { float g = n3(vRest * 1100.) * .6 + n3(vRest * 2600.) * .4; hb = g * .00012; base *= .96 + .08 * g; }
  else if (st < .87) { base = mix(vec3(.78, .79, .81), base, .25); }
  else { float r = abs(fract(q.x * 900.) - .5); hb = smoothstep(.1, .45, r) * .00010; base *= 1. - .07 * smoothstep(.2, .5, r) * fd; }
  bagH = hb * fd; diffuseColor.rgb = base * mix(.28, 1., smoothstep(.0, .95, vTint.r)); }`;
export const BAG_NRM = `normal = bumped(normal, -vViewPosition, bagH, 1.);`;
export const BAG_ROUGH = `float roughnessFactor = vTint.a < .12 ? .52 : vTint.a < .37 ? .90 : vTint.a < .62 ? .42 : vTint.a < .87 ? .28 : .80;`;
export const BAG_METAL = `float metalnessFactor = vTint.a > .62 && vTint.a < .87 ? .85 : 0.;`;
