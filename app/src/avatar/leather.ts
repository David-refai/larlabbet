/* Sewn shoes (kind "leather", shade.ts; the shapes: tools/avatar/cobbler.py). tint: r = light, g = metres from the edge of the part / .012, b = colour of the palette `kpal` and the seam, a = what it is made of:
     0 polished leather   1 rubber   2 lining   3 sock   4 thread
   huv = metres along the edge of the part and in from it.
   Polished leather is dark in itself; what one sees is the room in it. So its shine is not a spot of light but a photographer's studio, drawn here by hand (`room_`): a wide soft light overhead, a white table under it
   and darkness round about. It was measured on David's sheet: how bright the leather is for each direction it mirrors. */
export const LEATHER_HEAD = `uniform vec3 kpal[8]; float kh; float kst; float kgl; float kd;
/* how bright the studio is in the direction r (x to the right, y up, z towards the viewer) */
float room_(vec3 r){
  float d = dot(r, vec3(.08, .907, -.413)), top = smoothstep(.875, 1., d), wide = smoothstep(.50, .98, d) * exp(-r.x * r.x * 5.5), table = smoothstep(-.28, -.66, r.y), back = smoothstep(.60, .99, dot(r, vec3(-.30, .60, -.74)));
  return .0045 + .28 * top + .055 * wide + .022 * back + .055 * table; }
`;
export const LEATHER_COL = `{ kst = floor(vTint.a * 16.); float cs = floor(vTint.b * 32.), sl = floor(cs / 4.), se = cs - sl * 4., px = length(fwidth(vRest)); int s_ = int(sl); kd = vTint.g * .012; vec3 base = kpal[s_]; kh = 0.; kgl = 0.;
  float fine = clamp(1.6 - px / .0006, 0., 1.), w = fwidth(kd) + 1e-5, d = kd, al = vUvH.x;
  if (kst < .5) { kgl = 1.;
    /* calfskin: a very fine grain, and long, weak waves where the skin was stretched over the last */
    float g = n3(vRest * 1500.) * .6 + n3(vRest * 760.) * .4; kh = (g - .5) * .000010 * fine + (n3(vRest * vec3(55., 75., 38.)) - .5) * .00012; base *= .94 + .10 * n3(vRest * 45.);
    if (se > .5 && se < 1.5) { float r = abs(d - .0021), k = fract(al / .0024), on = smoothstep(.12, .24, k) * smoothstep(.90, .78, k), vis = clamp(1.5 - w / .0006, 0., 1.), ln = smoothstep(.00042 + w * .5, .00012, r); kh += (-.00016 * smoothstep(.0011, .0002, r) + .00022 * ln * on) * vis; kgl *= 1. - (.45 - .25 * on) * ln * vis; }
    if (se > 1.5) { /* gathered at the seam round the toes */ float k = al / .0031, ga = .5 + .5 * cos(k * 6.2832), vis = clamp(1.5 - px / .0011, 0., 1.), in_ = smoothstep(.0062, .0004, d); if (se < 2.5) { kh += ga * .00015 * in_ * in_ * vis; kgl *= mix(.42, 1., smoothstep(.0, .0085, d)); kgl *= 1. - .35 * (1. - ga) * in_ * vis; } kgl *= mix(.25, 1., smoothstep(.0002, .0019, d)); }
    kgl *= mix(.55, 1., smoothstep(0., .0006 + w, d + (se < .5 ? 1. : 0.))); }
  else if (kst < 1.5) { base *= .93 + .12 * n3(vRest * 900.) * fine + .05 * n3(vRest * 30.); kh = (n3(vRest * 1100.) - .5) * .00005 * fine; if (se > .5) { float k = fract(al / .0042), on = smoothstep(.08, .2, k) * smoothstep(.92, .8, k); base *= .94 + .07 * on; } }
  else if (kst < 2.5) base *= .8 + .4 * n3(vRest * 700.);
  else if (kst < 3.5) { float r = cos(atan(abs(vRest.x) - .110, vRest.z + .068) * 72.), f = clamp(1.6 - px / .0022, 0., 1.); base *= .86 + .13 * r * f; kh = r * .0004 * f; }
  diffuseColor.rgb = base; }`;
export const LEATHER_NRM = "normal = bumped(normal, -vViewPosition, kh, 1.);";
export const LEATHER_ROUGH = "float roughnessFactor = kst < .5 ? .6 : .85;";
export const LEATHER_LIGHT = `{ float open = smoothstep(.02, .85, vTint.r); reflectedLight.indirectDiffuse *= mix(.25, 1., open); reflectedLight.directDiffuse *= mix(.35, 1., open);
  if (kst < .5) { vec3 e = normalize(vViewPosition), r = inverseTransformDirection(reflect(-e, normal), viewMatrix); float c = saturate(dot(normal, e)), f = 1. + 4.5 * pow(1. - c, 5.); reflectedLight.directDiffuse *= .6; reflectedLight.directSpecular = vec3(.985, 1., 1.02) * room_(r) * f * kgl * mix(.05, 1., open); reflectedLight.indirectSpecular = vec3(0.); }
  else { reflectedLight.directSpecular *= .35 * open; reflectedLight.indirectSpecular *= .5 * open; } }`;
