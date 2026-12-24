/* How the figure's surfaces look: skin that lets a little light through, hair with strands and a silky shine, and soft cloth.
   They are three.js' own physical materials with a few lines of the shader changed. */
import * as THREE from "three";
import {BAG_HEAD, BAG_COL, BAG_NRM, BAG_ROUGH, BAG_METAL, BAG_LIGHT} from "./bagshade";
import {SEWN as JACKETS} from "./sewn";
import {LEATHER_HEAD, LEATHER_COL, LEATHER_NRM, LEATHER_ROUGH, LEATHER_LIGHT} from "./leather";
import {COTTON, MATT, NAP, TWILL, FABRICS, FABRIC_HEAD, SIDELIGHT, sidelight, stuffOf, type Stuff} from "./fabric";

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
/* the tone mapper (Khronos neutral) takes the light out of the darkest channel of dark colours, so dark brown hair turned orange. This adds what it is going to take, w = how much of it */
const LIFT = (w: string) => `{ float d_ = max(min(outgoingLight.r, min(outgoingLight.g, outgoingLight.b)), 0.); outgoingLight += (d_ < .04 ? .4 * sqrt(d_) - d_ : .04) * ${w}; }\n#include <opaque_fragment>`;
export type Kind = "skin" | "cloth" | "stripe" | "denim" | "print" | "knit" | "jacket" | "track" | "check" | "flora" | "cord" | "hair" | "shoe" | "plain" | "lash" | "hat" | "logo" | "frame" | "lens" | "scarf" | "bag" | "sewn" | "leather";
const CLOTHS: Kind[] = ["cloth", "stripe", "denim", "print", "knit", "jacket", "track", "check", "flora", "cord", "sewn"];
/* where on the garment a pixel is: wuv = metres round and along the body or the sleeve, sA = metres down the sleeve from the shoulder */
const PLACE = `bool arm; float sA; vec2 wuv;
#define LINE(o, d, w, on) { float e_ = fwidth(d) * .8 + .0002; o = max(o, (on) * smoothstep(w + e_, w - e_ * .3, abs(d))); }
/* metres round a leg, from the middle of the body out over the hip and on round the back, the same above and below the place where the legs meet, so that checks and stripes go on without a break; the two ends meet at the inseam */
float legU(){ float X = abs(vRest.x), b = atan(X, vRest.z + .025) * .135, t = atan(X - .098, vRest.z + .045); if (t < -1.5708) t += 6.28318; return mix(.098 + t * .080, b, smoothstep(.655, .735, vRest.y)); }
void place(){ arm = vTint.a > .25 && vTint.a < .8; vec3 q = vec3(abs(vRest.x), vRest.yz), D = vec3(.4787, -.8648, .1504), o = q - vec3(.148, 1.185, -.038); sA = dot(o, D);
  if (arm) { vec3 r = o - D * sA, e1 = normalize(vec3(.8648, .4787, 0.)); wuv = vec2(atan(dot(r, e1), r.z) * .048, sA); } else wuv = vec2(vRest.y < .72 ? atan(q.x - .098, vRest.z + .045) * .058 : atan(vRest.x, vRest.z + .025) * .135, vRest.y); }
`;
/* the same on a skirt: metres round the whole of it, where it is as wide as it is cut */
/* what hangs over a piece shades it: a jumper the skirt under it, a skirt the legs. `edge` = how high the hem of the upper one is, in 24 directions round the body (build.py), edgeK = how dark it gets under it and over how many metres that fades. Without it a skirt looks put on from outside */
const HEM = `uniform float edge[24]; uniform vec2 edgeK;
float below(vec3 p){ float a = fract(atan(p.x, p.z + .026) / 6.28318 + 1.) * 24.; int i = int(a) % 24; return mix(edge[i], edge[(i + 1) % 24], fract(a)) - p.y; }`;
const UNDER = HEM + `varying vec3 vPlace;
float under(){ if (edgeK.x <= 0.) return 1.; float d = below(vPlace); if (d < -.12) return 1.; d = max(d, 0.); return 1. - edgeK.x * (.62 * exp(-d / (edgeK.y * .42)) + .38 * exp(-d / (edgeK.y * 1.5))); }
`;
/* a skirt is sewn: small gathers under the waist and under each tier (seam.y = -1 or the print 6), and a hem that puckers a little along its stitches */
/* skirts that are gathered into a waistband or into seams between tiers (skirts.py): uv.y says how far back in a fold a place lies. The folds start at the seam in a deeper tone of the cloth's own colour, as narrow lines that run down and fade before the next seam, with small tight pleats where the thread pulls */
const GATHERED = `{ float V = vRest.y, tiers = step(abs(seam.y + 1.), .5) + step(abs(seam.y - 6.), .5), d = max(.785 - V, 0.), len = tiers > .5 ? .160 : .50, no = 0.; if (tiers > .5) { if (V < .625) { d = .625 - V; len = .170; no = 1.; } if (V < .455) { d = .455 - V; no = 2.; } if (V < .285) { d = .285 - V; no = 3.; } }
  float around = atan(vRest.x, vRest.z + .026) / 6.28318 + .5, run = d / len, back = smoothstep(.40, .74, vUvH.y + (n3(vRest * vec3(60., 9., 60.)) - .5) * .30) * mix(.85, .18, smoothstep(.0, .95, run)), pl = pleats(around * (84. + 12. * no) + no * 17., d) * smoothstep(.0, .004, d);
  float sh = 1. - smoothstep(-.46, .90, dot(normalize(vNormal), vec3(-.76, .38, .53))); vec3 own = diffuseColor.rgb; float pale = smoothstep(.35, .75, min(own.r, min(own.g, own.b))); diffuseColor.rgb = tones(own, max(back, pl * .85), sh) * mix(vec3(1.), mix(vec3(1.16, 1.02, .80), vec3(1.28, 1.10, .87), pale), max(sh, max(back, pl))); /* the light from the other side is cool: without this the folds of a cloth turn grey, a pale one most */ hc -= pl * .0009;
  if (tiers > .5) for (int i = 0; i < 3; i++) { float e = (i == 0 ? .625 : i == 1 ? .455 : .285) - V; diffuseColor.rgb = mix(diffuseColor.rgb, deep_(own) * mix(vec3(.86), vec3(1.10, .88, .60), pale), .80 * smoothstep(.0014 + fwidth(V) * 1.6, 0., abs(e))); hc -= .0003 * smoothstep(.0050, .0, abs(e)); } }`;
const SEWN = `{ float V = vRest.y, hm = vUvH.x * .06, fu = fwidth(wuv.x), clear_ = clamp(1.5 - fu * 210., 0., 1.), gt = smoothstep(.18, .82, n2(vec2(wuv.x * 120. + n2(vec2(wuv.x * 22., V * 12.)) * 1.2, V * 7.))), tiers = step(abs(seam.y + 1.), .5) + step(abs(seam.y - 6.), .5), g = GATHER * exp(-max(.785 - V, 0.) / .055); if (tiers > .5) for (int i = 0; i < 3; i++) { float d = (i == 0 ? .625 : i == 1 ? .455 : .285) - V; g = max(g, d > 0. ? exp(-d / .030) * smoothstep(0., .004, d) : .30 * exp(d / .008)); diffuseColor.rgb *= 1. - .24 * smoothstep(.0014 + fwidth(V) * 2.2, 0., abs(d)); hc -= .0006 * smoothstep(.0040, .0, abs(d)); }
  g *= clear_; hc += gt * .0019 * g; diffuseColor.rgb *= 1. + (gt - .5) * .20 * g;
  float pk = n2(vec2(wuv.x * 130., 2.)) * .6 + n2(vec2(wuv.x * 260., 7.)) * .4, hn = exp(-pow((hm - .010) / .0085, 2.)); hc += (pk - .5) * .0016 * hn; diffuseColor.rgb *= 1. + ((pk - .5) * .16 + .05 * smoothstep(.0022, .0004, hm)) * hn * F(.0045); }`;
const PLACE_SKIRT = PLACE.replace("} else wuv =", "} else if (vTint.b < .5 || vRest.y > .70) { float a_ = atan(vRest.x, vRest.z + .026); if (abs(a_) > 1.5708) a_ -= sign(a_) * 3.14159; wuv = vec2(a_ * length(vRest.xz + vec2(0., .026)), vRest.y); } else wuv =");      // the front and the back are cut apart: on each the threads run straight down from its middle, and they meet at the side seams
/* jeans with something more on them (trousers.py), from seam.z 3 on. Each is drawn from the place on the leg: L = metres round the leg from the middle of its front (outwards) and the height; sx = which leg. Nothing above the thigh */
const JEANS_MORE: Record<number, string> = {
  /* two curved seams from the hip out round the knee and in again to the ankle; the panel between them is a little darker */
  3: `{ float an = wuv.x / .058, c1 = .30 + .62 * exp(-pow((H - .44) / .19, 2.)), c2 = -.30 - .50 * exp(-pow((H - .44) / .19, 2.)), lo = on * step(H, .690) * step(-.045, F + .10), d1 = (an - c1) * .085, d2 = (an - c2) * .085; LINE(ink, d1, .0009, lo); LINE(st, d1 - .0036, .0006, lo * dash); LINE(st, d1 - .0084, .0006, lo * dash); LINE(ink, d2, .0009, lo); LINE(st, d2 + .0036, .0006, lo * dash);
      diffuseColor.rgb *= 1. - .16 * lo * smoothstep(-.001, .001, d1); hb += lo * smoothstep(.0012, 0., abs(d1 - .0018)) * .0006; }`,
  /* patchwork: pieces of old jeans in many blues, some of them sewn over with white thread in the way of Japanese sashiko: crosses, waves, rows of stitches */
  4: `{ float R = .096, lo = on * step(H, .655), cw = .0754, au = L.x + .3016, ci = floor(au / cw), h0 = h21(vec2(ci + 3., sx * 3. + 5.)), rh = .070 + .036 * h0, v0 = (H + h0 * .07) / rh; vec2 id = vec2(ci + sx * 11.5 + 20., floor(v0) + 3.), f = vec2(fract(au / cw) * cw, fract(v0) * rh);
      float r1 = h21(id + 2.7), r2 = h21(id + 9.1), ed = min(min(f.x, cw - f.x), min(f.y, rh - f.y)), lum = dot(diffuseColor.rgb, vec3(.3, .6, .1)); vec3 pc = r1 < .30 ? diffuseColor.rgb * .52 : r1 < .55 ? diffuseColor.rgb * 1.0 : r1 < .82 ? diffuseColor.rgb * 1.55 + .05 : mix(vec3(lum), diffuseColor.rgb, .35) * 1.7 + .16;
      diffuseColor.rgb = mix(diffuseColor.rgb, pc * mix(.88, 1.10, n2(wuv * 60. + id)), lo); float th_ = 0., in_ = lo * step(.0085, ed);
      if (r2 < .24) { vec2 g = (fract(f / .0125) - .5) * .0125; LINE(th_, min(abs(g.x), abs(g.y)), .0007, in_ * step(max(abs(g.x), abs(g.y)), .0042)); }
      else if (r2 < .46) { float S = .0200, ry = floor(f.y / (S * .5)); for (int k = 0; k < 2; k++) { float yy = ry - float(k), sh = mod(yy, 2.) * .5; vec2 q = vec2((fract(f.x / S + sh) - .5) * S, f.y - yy * S * .5); float d = length(q); if (d < S * .5 && (k == 1 ? length(vec2((fract(f.x / S + sh + .5) - .5) * S, f.y - ry * S * .5)) > S * .5 : true)) { float a_ = clamp(1.5 - fwidth(d) / .0012, .35, 1.); LINE(th_, d - .0092, .0006, in_ * a_); LINE(th_, d - .0060, .0006, in_ * a_); LINE(th_, d - .0030, .0006, in_ * a_); } } }
      else if (r2 < .62) { float y = (fract(f.y / .0072) - .5) * .0072; LINE(th_, y, .0006, in_ * smoothstep(.30, .22, abs(fract(f.x / .0072 + floor(f.y / .0072) * .5) - .5))); }
      LINE(ink, ed, .0010, lo); float al = f.x < f.y && f.x < rh - f.y || cw - f.x < f.y && cw - f.x < rh - f.y ? f.y : f.x; LINE(th_, ed - .0042, .0007, lo * smoothstep(.12, .22, abs(fract(al / .0056) - .5)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .84, .78), th_ * .92); hb += th_ * .00035 - lo * smoothstep(.0014, 0., ed) * .0008; }`,
  /* embroidered: planets, a moon, a rocket and stars in thick, shiny thread */
  5: `{ float lo = on * step(H, .640), best = 0.; vec3 tc = vec3(0.); float lift = 0.;
      for (int i = 0; i < 6; i++) { vec4 m = i == 0 ? vec4(1., .030, .515, .032) : i == 1 ? vec4(-1., .020, .565, .024) : i == 2 ? vec4(1., .075, .300, .021) : i == 3 ? vec4(-1., .045, .365, .040) : i == 4 ? vec4(-1., -.010, .205, .019) : vec4(1., -.005, .205, .017); if (m.x * sx < 0.) continue; vec2 p = L - m.yz; float r = m.w; if (dot(p, p) > r * r * 5.) continue; vec4 e = emb(i, p, r); if (e.w > 0.) { best = max(best, e.w); tc = mix(tc, e.rgb, e.w); lift = max(lift, e.w); } }
      { vec2 g = L / .043 + vec2(sx * 3.5, 0.), id = floor(g); float r = h21(id + 4.), s_ = h21(id + 8.); vec2 q = abs((fract(g) - .5 - (vec2(h21(id), r) - .5) * .5) * .043); float d = pow(pow(q.x, .55) + pow(q.y, .55), 1. / .55) - mix(.0035, .0085, s_ * s_), w = fwidth(d) + .0001; float k = smoothstep(w, -w, d) * step(.42, r) * step(best, .01); if (k > 0.) { tc = mix(tc, s_ > .55 ? vec3(.90, .62, .14) : vec3(.88, .86, .80), k); best = max(best, k); lift = max(lift, k); } }
      best *= lo; float th = sin((L.x * .8 + L.y * .6) / .00085 * 6.2832) * clamp(1.5 - px / .0004, 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, tc * (1. + .16 * th), best); hb = mix(hb, .0008 + th * .00010, best * lift); }`,
  /* a painter's jeans: splashes, drops and runs of thick paint */
  6: `{ float lo = on * step(H, .640), wd = px * .45 + .00012;
      for (int l = 0; l < 3; l++) { float S = l == 0 ? .095 : l == 1 ? .042 : .013; vec2 g = (L + vec2(sx * 1.7, 0.)) / S + float(l) * 3.7, id = floor(g); for (int j = 0; j < 9; j++) { vec2 c = id + vec2(float(j % 3) - 1., float(j / 3) - 1.); vec4 h = vec4(h21(c), h21(c + 5.3), h21(c + 11.9), h21(c + 17.1)); if (h.z > (l == 0 ? .55 : l == 1 ? .42 : .40)) continue;
          vec2 q = (g - c - .5 - (h.xy - .5) * .5) * S; float ln = length(q); if (ln > S * .95) continue; float r = S * mix(.08, l == 0 ? .24 : .22, h.w), rim = n2(q / max(ln, 1e-5) * 2.1 + h.xy * 40.) * .7 + n2(q / max(ln, 1e-5) * 5.5 + h.zw * 40.) * .5, d = ln - r * (.55 + .85 * rim); if (l == 0) { for (int k = 0; k < 4; k++) { float t = 6.2832 * fract(h.x * 3.1 + float(k) * .27 + h.y); d = min(d, length(q - vec2(cos(t), sin(t)) * r * (1.45 + .5 * fract(h.w * 9. + float(k) * .37))) - r * .13 * (1. + fract(h.z * 9. + float(k) * .61))); } }
          if (l < 2 && h.y > .72) { float dy = clamp(-q.y, 0., r * 3.2); d = min(d, length(vec2(q.x - (h.x - .5) * r * .8, -q.y - dy)) - r * (.13 + .07 * smoothstep(r * 2.6, r * 3.2, dy))); }      // now and then a run of paint downwards
          float k = smoothstep(wd, -wd, d) * lo; if (k <= 0.) continue; float pick = fract(h.x * 7.3 + h.z * 13.1); vec3 pc = pick < .28 ? vec3(.88, .87, .82) : pick < .46 ? vec3(.80, .075, .045) : pick < .64 ? vec3(.90, .50, .035) : pick < .84 ? vec3(.035, .28, .60) : vec3(.05, .38, .22);
          diffuseColor.rgb = mix(diffuseColor.rgb, pc * mix(.92, 1.05, tw), k * .95); hb = mix(hb, .00050 * smoothstep(0., -.0016, d), k); } } }`,
};
JEANS_MORE[7] = /* work jeans: a second layer of denim over the thigh and the knee, sewn on with two rows, and a long pocket for tools on the right leg */
  `{ float lo = on * step(H, .640) * step(-.045, F + .06), d = max(max(max(-L.x - .088, L.x - .1500), max(H - .605, .262 - H)), dot(vec2(-L.x - .060, H - .580), vec2(.707, .707))); LINE(ink, d, .0009, lo); LINE(st, d + .0036, .0006, lo * dash); LINE(st, d + .0092, .0006, lo * dash); hb += lo * smoothstep(.0010, -.0010, d) * .0012; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25 + .03, lo * smoothstep(.0030, .0, abs(d + .0010)) * .6); diffuseColor.rgb *= 1. + lo * step(d, 0.) * .05;
      if (sx < 0.) { vec2 q = abs(vec2(L.x < -.05 ? L.x + .6032 : L.x, H) - vec2(.150, .470)) - vec2(.030, .064); float b = max(q.x, q.y); LINE(ink, b, .0009, on); LINE(st, b + .0036, .0006, on * step(b, 0.) * dash); hb += on * smoothstep(.0010, -.0010, b) * .0009; } }`;
/* one embroidered picture: i = which one, p = metres from its middle, r = its size -> colour and how much of it covers the cloth */
const EMB = `vec4 lay(vec4 a, vec3 c, float d){ float w = fwidth(d) + .0001, k = smoothstep(w, -w, d); return vec4(mix(a.rgb, c, k), max(a.a, k)); }
vec4 emb(int i, vec2 p, float r){ vec4 o = vec4(0.); vec3 cream = vec3(.88, .86, .80), sun = vec3(.90, .55, .08), coral = vec3(.85, .16, .10), mint = vec3(.18, .62, .48), lilac = vec3(.42, .30, .72), sky = vec3(.20, .50, .82);
  if (i == 0 || i == 2) { vec2 q = mat2(.94, .34, -.34, .94) * p; float ring = abs(length(q / vec2(r * 1.62, r * .46)) - 1.) * r * .46 - r * .075; if (q.y > 0.) o = lay(o, cream, ring); float d = length(p) - r; o = lay(o, i == 0 ? coral : mint, d); o = lay(o, i == 0 ? sun : lilac, max(d + r * .06, abs(q.y - r * .42) - r * .13)); o = lay(o, i == 0 ? sun : lilac, max(d + r * .06, abs(q.y + r * .55) - r * .10)); if (q.y <= 0.) o = lay(o, cream, ring); }
  else if (i == 1) { o = lay(o, sun, max(length(p) - r, r * .86 - length(p - vec2(r * .45, r * .22)))); }
  else if (i == 3) { vec2 q = mat2(.87, .5, -.5, .87) * p / r; float b = max(length(vec2(q.x, max(abs(q.y) - .30, 0.) * .62)) - .30, -q.y - .60); o = lay(o, sun, (max(abs(q.x) * 1.2 + (-q.y - .60) * .55 - .16, q.y + .58)) * r); o = lay(o, coral, max(max(abs(q.x) - .52, abs(q.y + .42) - .22 + max(abs(q.x) - .25, 0.) * .6), .2 - abs(q.x)) * r); o = lay(o, cream, b * r); o = lay(o, coral, max(b, .42 - q.y) * r); o = lay(o, sky, (length(q - vec2(0., .10)) - .135) * r); }
  else if (i == 4) { float d = length(p) - r; o = lay(o, sky, d); o = lay(o, cream, max(d + r * .05, length(p - vec2(-r * .30, r * .25)) - r * .24)); o = lay(o, cream, max(d + r * .05, length(p - vec2(r * .35, -r * .30)) - r * .17)); }
  else { float a = atan(p.x, p.y), s_ = 1.2566, k = abs(mod(a + s_ * .5, s_) - s_ * .5), d = length(p); vec2 q = d * vec2(cos(k), sin(k)); o = lay(o, sun, dot(q - vec2(r, 0.), normalize(vec2(sin(.6283) * .45, 1. - cos(.6283) * .45)))); }
  return o; }
`;
/* stubble (worn when beard.z > 0): short, rather coarse hairs, drawn one by one on the skin where `stubble` in beard.ts says that it grows. p = degrees round from the middle of the face (with its sign) and down from the top,
   k = millimetres to a degree, px = millimetres to a pixel -> how much of the pixel hair covers, its tone, and how high it stands (mm) */
const BRISTLES = `
vec4 h42(vec2 p){ vec4 q = fract(p.xyxy * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
float inside(vec2 p){ float d = (textureLod(stub, vec2(abs(p.x) / 96., (p.y - 76.) / 76.), 0.).r - .5) * 16.; return burn.y > .5 && p.y < 104. ? min(d, abs(p.x) - 75.5 - (104. - p.y) * .5) : d; }
float upto(float th){ return burn.y > .5 ? smoothstep(92., 110., th) : smoothstep(86., 93., th); }
vec3 bristles(vec2 p, float k, float px){ vec3 o = vec3(1., .5, 0.); float S = 1.02, sp = sin(radians(p.y)), far = 1.85 + px * .5;
  for (int l = 0; l < 2; l++) { float up = float(l) * .5, r0 = floor(p.y / S + up);
    for (int j = -1; j < 2; j++) { float r = r0 + float(j), y = (r + .5 - up) * S, w = S / sin(radians(y)), sh = fract(r * .618 + up), c0 = floor(p.x / w + sh);
      for (int i = -1; i < 2; i++) { float c = c0 + float(i); vec4 h = h42(vec2(c + 200., r + 400. * float(l))); vec2 b = vec2((c + .5 - sh + (h.x - .5) * .9) * w, y + (h.y - .5) * .9 * S), q = vec2((p.x - b.x) * sp, p.y - b.y) * k; if (dot(q, q) > far * far) continue;
        /* it lies down the cheek, and outwards on the upper lip, but every hair a little its own way */
        float aa = abs(b.x), t = mix(.15, 1., smoothstep(2., 20., aa) * smoothstep(128., 122., b.y) * smoothstep(48., 30., aa)) + (h.w - .5) * 1.4; vec2 e = vec2((b.x < 0. ? -1. : 1.) * sin(t), cos(t));
        float tone = fract(h.x * 7.7 + h.w * 3.1), hl = mix(.65, 1.50, fract(h.y * 9.3 + h.z)), u = dot(q, e) / hl, v = dot(q, vec2(e.y, -e.x)), rad = mix(.35, .13, clamp(u * .5 + .5, 0., 1.)), f = length(vec2(max(abs(u) - 1., 0.) * hl, v)); if (f > rad + px * .5) continue;
        float d = inside(b); if (h.z >= smoothstep(-.6, 1., d) * mix(.70, .97, max(smoothstep(0., 5., d), smoothstep(30., 22., aa))) * upto(b.y)) continue;
        float cov = max(0., min(f + px * .5, rad) - max(f - px * .5, -rad)) / px * mix(.45, 1., fract(tone * 5.3)); o.x *= 1. - cov; o.y = mix(o.y, tone, cov); o.z = max(o.z, max(0., rad - f * f / rad)); } } }
  o.x = 1. - o.x; return o; }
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
        for (int i = 0; i < 20; i ++) { float a = float(i) * 2.39996 + turn, r = sqrt((float(i) + .5) / 20.); shadow += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a)) * r * pen, shadowCoord.z - r * pen * .12); } shadow = mix(1., shadow / 20., min(nb / 5., 1.)); }
      shadow -= dFdx(shadow) * (mod(floor(gl_FragCoord.x), 2.) - .5); shadow -= dFdy(shadow) * (mod(floor(gl_FragCoord.y), 2.) - .5);   // four pixels share their samples, so that the soft edge has no grain
    #elif defined( SHADOWMAP_TYPE_PCF_SOFT )`);

/* where hair grows on the head: degrees round from the forehead (0) to the nape (180), and how far down from the top (degrees) it reaches there; see `outline` in tools/avatar/hair.py */
export function scalp(m: THREE.Material, line?: number[][], fade?: number[]) {
  const u = uni(m); u.buzz.value = line && fade ? 1 : 0; if (!line || !fade) return;
  const [at, v] = line, d = (u.line.value as THREE.DataTexture).image.data as Uint8Array;
  for (let i = 0, k = 0; i < 128; i++) { const a = i / 127 * 180; while (k < at.length - 2 && a > at[k + 1]) k++; d[i] = Math.round((v[k] + (v[k + 1] - v[k]) * Math.min(1, (a - at[k]) / (at[k + 1] - at[k]))) / 180 * 255); }
  u.line.value.needsUpdate = true; u.grow.value.set(fade[0], fade[1], fade[2] || 0, fade[3] || 0);
}
/* the soft shadow of the hair or of a head cloth on the skin: how much light is left, 128 x 48 numbers round the head (`shadow` in tools/avatar/cuts.py, `touch` in covers.py) */
export function dimmed(m: THREE.Material, light?: Uint8Array) {
  const u = uni(m), t = u.dim.value as THREE.DataTexture; u.dimK.value = light ? 1 : 0; if (!light) return;
  (t.image.data as Uint8Array).set(light.subarray(0, 128 * 48)); t.needsUpdate = true;
}
/* hairs side by side, seen from close by: 6.4 cm across and 25.6 cm along, and it goes on without a seam. Soft streaks of 7 and 2.5 mm, and very faint single hairs.
   r = lighter or darker, g = which way the hair slopes (.5 = flat), b = which hairs catch the light first, a = the dark grooves between strands (0 = deepest) */
let strands: THREE.DataTexture | null = null;
function strandPicture() {
  if (strands) return strands;
  const W = 512, H = 64, out = new Uint8Array(W * H * 4); let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const soft = (t: number) => t * t * (3 - 2 * t), wave = (n: number, m: number) => { const g = Array.from({length: n * m}, rnd); return (x: number, y: number) => { const u = ((x % 1) + 1) % 1 * n, v = ((y % 1) + 1) % 1 * m, i = Math.floor(u), j = Math.floor(v), a = soft(u - i), b = soft(v - j), at = (p: number, q: number) => g[(q % m) * n + p % n]; return ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b) - .5; }; };
  const size = [9, 25, 70, 190], sway = [wave(4, 3), wave(12, 4)], tone = size.map(n => wave(n, 3)), first = size.map(n => wave(n, 2)), high = (x: number, y: number) => tone[0](x, y) * 1.1 + tone[1](x, y) * .9 + tone[2](x, y) * .34 + tone[3](x, y) * .16;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const y = j / H, x = i / W + sway[0](i / W, y) * .035 + sway[1](i / W, y) * .010, t = high(x, y), g = (high(x + .004, y) - high(x - .004, y)) / .008 * .0125, b = first[0](x, y) * .5 + first[1](x, y) * .6 + first[2](x, y) * .4, o = (j * W + i) * 4;
    [.5 + t * .62, .5 + g, .5 + b, 1 - Math.max(0, -t - .28) * 2.2].forEach((q, c) => { out[o + c] = Math.max(0, Math.min(255, Math.round(q * 255))); });
  }
  strands = new THREE.DataTexture(out, W, H, THREE.RGBAFormat); strands.wrapS = strands.wrapT = THREE.RepeatWrapping; strands.magFilter = THREE.LinearFilter; strands.minFilter = THREE.LinearMipmapLinearFilter; strands.generateMipmaps = true; strands.anisotropy = 8; strands.needsUpdate = true; return strands;
}
export function material(kind: Kind, seam?: number[], made?: Stuff): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({roughness: .8});
  const u: U = {colB: {value: new THREE.Color("#fff")}, colC: {value: new THREE.Color("#222")}, face: {value: null}, surf: {value: null}, buzz: {value: 0}, beard: {value: new THREE.Vector3()}, burn: {value: new THREE.Vector2()}, grow: {value: new THREE.Vector4(0, .2, 0, 0)}, stub: {value: null}, dim: {value: null as THREE.DataTexture | null}, dimK: {value: 0}, line: {value: null as THREE.DataTexture | null}, seam: {value: new THREE.Vector3(...(seam || [0, 0, 0]))}, gloss: {value: 1}, edge: {value: new Array(24).fill(0)}, edgeK: {value: new THREE.Vector2()}, air: {value: new THREE.Vector2()}};
  if (kind === "skin") { u.line.value = new THREE.DataTexture(new Uint8Array(128), 128, 1, THREE.RedFormat); u.dim.value = new THREE.DataTexture(new Uint8Array(128 * 48), 128, 48, THREE.RedFormat); u.dim.value.wrapS = THREE.RepeatWrapping; for (const t of [u.line.value, u.dim.value]) { t.magFilter = t.minFilter = THREE.LinearFilter; m.addEventListener("dispose", () => t.dispose()); } m.roughness = .52; m.sheen = .35; m.sheenRoughness = .5; m.sheenColor.set("#ff9d7a"); }
  if (kind === "hair") { m.roughness = .85; m.specularIntensity = .5; m.side = THREE.DoubleSide; u.strand = {value: strandPicture()}; }
  const cloth = CLOTHS.includes(kind), stuff = stuffOf(kind, made), fab = FABRICS[stuff], sz = seam?.[2] || 0, skirt = sz === (kind === "cloth" ? 4 : 2) && ["cloth", "denim", "print", "cord"].includes(kind), more = kind === "denim" ? JEANS_MORE[sz] || "" : "";
  if (cloth) { m.roughness = fab.rough; m.specularIntensity = fab.gloss; m.sheen = fab.sheen; m.sheenRoughness = fab.nap; m.sheenColor.set("#ffffff").multiplyScalar(fab.fuzz); m.side = THREE.DoubleSide; }
  if (kind === "shoe") { m.roughness = .5; m.side = THREE.DoubleSide; }
  if (kind === "plain") m.roughness = .38;
  if (kind === "frame") m.roughness = .26;
  if (kind === "bag") m.side = THREE.DoubleSide;
  if (kind === "lens") { m.roughness = .14; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; }
  if (kind === "lash") { m.color.set("#24130d"); m.roughness = .7; m.envMapIntensity = .4; }
  if (kind === "hat") { m.roughness = .85; m.sheen = .45; m.sheenRoughness = .6; m.sheenColor.set("#ffffff").multiplyScalar(.22); m.side = THREE.DoubleSide; }
  if (kind === "scarf") { m.roughness = .88; m.sheen = .5; m.sheenRoughness = .55; m.sheenColor.set("#ffffff").multiplyScalar(.2); m.side = THREE.DoubleSide; }
  if (kind === "logo") { m.transparent = true; m.alphaTest = .04; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -4; m.polygonOffsetUnits = -4; m.roughness = .55; }
  if (kind === "leather") { m.side = THREE.DoubleSide; u.kpal = {value: Array.from({length: 8}, () => new THREE.Color("#fff"))}; }
  mats.set(m, u);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 tint; attribute vec3 rest; attribute vec2 huv; varying vec3 vRest; varying vec4 vTint; varying vec2 vUvH; varying vec3 vPlace;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPlace = position; vRest = rest; vTint = tint; vUvH = huv;");
    if (kind === "skin") s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float buzz; uniform vec4 grow; uniform sampler2D line;").replace("vUvH = huv;", `vUvH = huv;
      if (buzz * grow.w > 0. && rest.y > 1.34) { vec3 q = rest - vec3(0., 1.520, -.012); float az = abs(atan(q.x, q.z)) / 3.14159, hg = (texture2D(line, vec2(az, .5)).r * 180. - degrees(acos(clamp(q.y / length(q), -1., 1.)))) / 30.; transformed += normal * grow.w * tint.b * smoothstep(0., mix(mix(.12, grow.y, smoothstep(.22, .33, az)), min(grow.y, .62), smoothstep(.55, .74, az)), hg); }   // hair cut to a few millimetres has a thickness`);
    if (kind === "hair") s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 along; varying vec4 vAlong;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAlong = vec4(mat3(modelViewMatrix) * along.xyz, along.w);");
    /* the stored light is dark under the arm, where the arm hangs beside the body. When the arm is lifted (air: how far the left and the right one are) that dark goes away, or it would be a patch between the arm and the body */
    if (cloth) s.vertexShader = s.vertexShader.replace("attribute vec3 rest;", "attribute vec3 cut; uniform vec2 air;").replace("vRest = rest;", "vRest = cut;")
      .replace("vUvH = huv;", `vUvH = huv; float up = cut.x > 0. ? air.x : air.y;
      if (up > 0.) { vec3 q = vec3(abs(cut.x), cut.yz) - vec3(.150, 1.12, -.037), d = vec3(.055, -.28, 0.); vTint.r = mix(vTint.r, 1., up * .8 * smoothstep(.12, .045, length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)))); }`)
      .replace("#include <shadowmap_vertex>", THREE.ShaderChunk.shadowmap_vertex.replace(/shadowNormalBias/g, "shadowNormalBias * .35"));      // so that a fold throws its shadow on the cloth beside it
    /* what lies above the hem of the piece worn over it is never seen: it is drawn a little further back than it is, so that a pocket or a fold that stands out can't show through a coat, whatever the build and the move */
    if (cloth) s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + HEM).replace("#include <project_vertex>", `#include <project_vertex>
      if (edgeK.x > 0.) { float far = mvPosition.z - .07 * smoothstep(.000, -.008, below(position)); gl_Position.z = (projectionMatrix[2][2] * far + projectionMatrix[3][2]) / -far * gl_Position.w; }`);
    let head = "uniform vec3 colB; uniform vec3 colC;\n" + NOISE + UNDER, col = "", nrm = "", f = s.fragmentShader.replace("#include <shadowmap_pars_fragment>", SHADOWS);
    if (kind === "skin") {
      head += "uniform sampler2D face; uniform sampler2D surf; uniform float buzz; uniform vec3 beard; uniform vec2 burn; uniform vec4 grow; uniform sampler2D line; uniform sampler2D stub; uniform sampler2D dim; uniform float dimK; vec4 sf; float bz; float bh; float bl;\n" + BRISTLES;
      col = `sf = mix(vec4(.5, 0., 0., 1.), texture2D(surf, vUvH), vTint.g);
        diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(face, vUvH).rgb, vTint.g);
        /* short hair on the skin itself: single dark hairs that get denser higher up */
        bz = 0.; bh = 0.; bl = 0.; if ((buzz > .5 || beard.z > .01 || burn.x > .001) && vRest.y > 1.30) { vec3 q = vRest - vec3(0., 1.520, -.012); float R = length(q), ad = degrees(atan(q.x, q.z)), aa = abs(ad), az = aa / 180., th = degrees(acos(clamp(q.y / R, -1., 1.))), hg = (texture2D(line, vec2(az, .5)).r * 180. - th) / 30.;
          float k = n3(vRest * vec3(330., 210., 330.)) * .45 + n3(vRest * vec3(760., 480., 760.)) * .55; if (buzz > .5 && grow.w < .0001 && grow.y < 1.5) { vec2 w = vec2(ad, th) * .0174533; w.x += .22 * w.y * sign(q.x) + .05 * n2(w * 9.); k = mix(k, n2(w * vec2(95., 7.) + 40.) * .4 + n2(w * vec2(230., 13.) + 80.) * .35 + n2(w * vec2(520., 23.)) * .25, .85); }   /* roots of longer hair: combed away from the hairline */
          float nk = smoothstep(.55, .74, az), soft = nk * smoothstep(1., .3, grow.y);   /* the nape: faded over 5 cm at most, and below longer hair a row of short, fine hairs of uneven length */
          bz = smoothstep(grow.x - .05 * soft, mix(grow.y > 1.5 ? grow.y : mix(min(grow.y, .05), grow.y, smoothstep(.22, .33, az)), min(grow.y, .62), nk), hg + (k - .5) * (.10 + .12 * nk + .06 * soft)) * vTint.b * buzz; if (grow.z > 0.) bz *= smoothstep(grow.z * .5, grow.z * 1.5, abs(q.x) + (k - .5) * .0010); bz = clamp(bz * 1.5 - k * .5 * step(bz, .98), 0., 1.);
          /* with a beard the hair in front of the ear is a narrow sideburn: its front edge curves back from the temple (above it the hairline is left alone), and forwards again into the beard. On a shaved head it runs out in a point instead (bareEdge in beard.ts) */
          float hr = n3(vRest * vec3(1500., 700., 1500.)), sn = n3(vRest * vec3(1100., 110., 1100.)), side = aa + (k - .5) * 2.5 - (burn.y > .5 ? 75.5 + max(0., 104. - th) * .5 : mix(60., 75.5, smoothstep(72., 93., th)) - 70. * smoothstep(67., 55., th)) + max(0., th - 100.) * .35;
          float low = th + (sn - .5) * (burn.x < .01 ? 1.8 : 6.), own = smoothstep(-.8, .8, side) * (burn.x < .01 ? smoothstep(101.5, 100., low) : 1.), worn = step(.001, burn.x) * (burn.x < .01 ? step(104., texture2D(line, vec2(76. / 180., .5)).r * 180.) : 1.); bz *= mix(1., max(own, smoothstep(90., 92., aa)), worn);
          /* burn = how dense the hair is where it goes on down into the beard, also where the hairstyle is faded there, and 1 on a shaved head. Below .01 the beard stays apart from the hair, and the sideburn ends halfway down the ear (hair that is drawn back or long has none, and stays as it is) */
          float jn = own * smoothstep(90.5, 88.8, aa + (k - .5) * 1.5 + max(0., th - 103.) * .45 - 2.8 * smoothstep(110., 102., th)) * mix(1., vTint.b, smoothstep(112., 106., th)) * (burn.y > .5 ? smoothstep(82., 86., th + (sn - .5) * 14.) : smoothstep(64., 79., th));
          jn *= burn.x < .01 ? worn * (1. - burn.y) : beard.z > .01 ? (1. - burn.y) * smoothstep(106., 90., low + (hr - .5) * 14.) : smoothstep(124., 114., th + (k - .5) * 8.) * min(1., mix(1., burn.x * mix(.95, 1.25, hr), smoothstep(94., 114., th))); bz = max(bz, jn); bl = bz;   // bl = hair that is lifted before the tone mapper (LIFT). The single hairs of stubble are not: they would turn grey and faint against the skin
          float bc = smoothstep(84., 106., th) * smoothstep(93., 88., aa) * step(.01, burn.x); diffuseColor.rgb = mix(diffuseColor.rgb, mix(colB * mix(1., .74, step(.5, buzz)), colC, bc) * mix(.50, 1.45, mix(k, sn, .65 * smoothstep(76., 92., th) * smoothstep(93., 88., aa) * worn)), bz * mix(.95, .99, bc));
          if (beard.z > .01 && aa < 93.) { float mm = R * 17.4533, px = length(fwidth(vRest)) * 707., d = inside(vec2(ad, th)); vec3 b = bristles(vec2(ad, th), mm, px), lum = vec3(.3, .6, .1), hue = colC * min(1., .42 * dot(diffuseColor.rgb, lum) / max(.001, dot(colC, lum)));   // always clearly darker than the skin, whatever the hair colour
            float grown = (1. - sf.b) * (1. - smoothstep(0., .2, vTint.a)) * upto(th), under = smoothstep(-1., 2., d) * mix(.75, 1.1, max(smoothstep(0., 6., d), smoothstep(30., 22., aa))) * grown * mix(1., .25, bz); diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * .70, hue, .40), under * mix(.55, .95, smoothstep(112., 94., th)));
            float thin = smoothstep(.56, .80, hr) * smoothstep(-.8, .8, d) * grown; diffuseColor.rgb = mix(diffuseColor.rgb, hue * 1.2, thin * .42);
            b.x *= grown; diffuseColor.rgb = mix(diffuseColor.rgb, hue * mix(.60, 1.35, b.y), b.x * .88); bz = max(bz, b.x); bh = b.z * grown; } }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .035, .035), vTint.a);
        float ao = vTint.r * under(); if (dimK > 0. && vRest.y > 1.28) { vec3 q = vRest - vec3(0., 1.520, -.012); ao *= mix(1., texture2D(dim, vec2(atan(q.x, q.z) / 6.28319 + .5, (degrees(acos(clamp(q.y / length(q), -1., 1.))) - 30.) / 135.)).r, smoothstep(1.28, 1.34, vRest.y)); } diffuseColor.rgb *= mix(vec3(.56, .33, .28), vec3(1.), smoothstep(.08, .90, ao));`;
      nrm = `float fd = clamp(1.2 - length(fwidth(vRest)) * 900., 0., 1.); float pore = (n3(vRest * 1700.) * .6 + n3(vRest * 800.) * .4) * .00006 * fd; normal = bumped(normal, -vViewPosition, pore + (sf.r - .5) * .0045 + (bh > 0. ? bh * .0006 : bz * n3(vRest * 620.) * .0009) * fd, 1.);`;
      f = f.replace("#include <lights_physical_pars_fragment>", lights(c => c.replace(DIRECT, `vec3 wr = vec3(.38, .24, .18); vec3 irradiance = pow(saturate((dot(geometryNormal, directLight.direction) + wr) / (1. + wr)), vec3(1.15)) * directLight.color;`).replace(SPEC, SPEC.replace("irradiance", "dotNL * directLight.color"))))
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(roughness - sf.g * .30 + bz * .35, .08, 1.);");
    }
    if (cloth) {
      /* patterns are worked out per pixel from the place on the cloth, so they stay sharp. extra: 0 body, .15 a button or another hard thing, .5 sleeve, 1 ribbing; on hems uv = how far (6 cm = 1) the edge and the neck are */
      head += "uniform vec3 seam; float hb, hard;\n" + (skirt ? PLACE_SKIRT : PLACE) + FABRIC_HEAD + (sz === 5 && more ? EMB : "");
      col = `place(); px = length(fwidth(vRest)); hc = 0.; float rib = step(.8, vTint.a), ink = 0.; hb = 0.; hard = step(.1, vTint.a) * step(vTint.a, .2) * step(fwidth(vTint.a), .0004); diffuseColor.rgb = mix(mix(diffuseColor.rgb, colB, ${kind === "jacket" || kind === "sewn" ? "smoothstep(.5 - fwidth(vTint.g), .5 + fwidth(vTint.g), vTint.g)" : "vTint.g"}), colC, ${kind === "sewn" ? "smoothstep(.4999 - fwidth(vTint.b), .5 + fwidth(vTint.b), vTint.b)" : "vTint.b"}); vec3 bare = diffuseColor.rgb;`;
      if (kind === "stripe") col += `{ float ea = fwidth(sA), eb = fwidth(vRest.y), e = (arm ? ea : eb) / .066 * 2., p = abs(fract((arm ? sA + .030 : 1.21 - vRest.y) / .066) - .5) * 2.; diffuseColor.rgb = mix(diffuseColor.rgb, colB, smoothstep(.52 - e, .52 + e, p) * (1. - rib)); }`;
      if (kind === "denim") col += `{ /* jeans: twill, faded thighs and knees, and everything that is sewn: side seams, inseams, pockets, yoke. Worked out from the place on the body; tint.a = .5 is the lighter inside of the cloth (turned-up legs) */
          float X = abs(vRest.x), H = vRest.y, F = vRest.z, rev = step(.4, vTint.a) * step(vTint.a, .75), on = 1. - rev, st = 0., tw = n3(vec3(wuv * vec2(520., 90.), 1.)) * .5 + n3(vec3(wuv * vec2(1100., 260.), 4.)) * .5;
          float tk = (wuv.x + wuv.y * .62) / .0026, line_ = sin(tk * 6.2832) * clamp(1.4 - fwidth(tk) * 2.5, 0., 1.); diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.30, .55, .15))), diffuseColor.rgb, .84) * mix(.88, 1.12, tw) * (1. + .06 * line_);
          float worn = exp(-pow((X - .092) / .036, 2.) - pow((H - .56) / .12, 2.)) * smoothstep(-.03, .02, F) + .6 * exp(-pow((X - .096) / .032, 2.) - pow((H - .42) / .05, 2.)) * smoothstep(-.03, .02, F) + .5 * exp(-pow((X - .085) / .035, 2.) - pow((H - .60) / .12, 2.)) * smoothstep(-.05, -.08, F);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.24 + .06, worn * .7 * on); hb = tw * .00022 + line_ * .00006;
          float da = (H + X * .8) / .0044, dash = mix(.7, smoothstep(.14, .26, abs(fract(da) - .5)), clamp(1.5 - fwidth(da) * 2., 0., 1.));
          float skirt = step(1.5, seam.z) * step(seam.z, 2.5), side = F + .026 + .056 * smoothstep(.78, .05, H), outer = step(.098, X), legs = on * max(outer, step(H, .700)) * (1. - skirt); LINE(ink, side, .0008, legs); LINE(st, side - .0036, .0006, legs * dash); LINE(st, side - .0082, .0006, legs * (1. - outer) * dash);
          float near = exp(-pow(side / .007, 2.)) * legs, puck = sin(H * 700. + n3(vec3(H * 60., X * 20., 0.)) * 9.); diffuseColor.rgb *= 1. + near * .07 * puck; hb += near * puck * .00025;
          float rnd = atan(X, F + .025) * .135, dq = (length(vec2((.212 - rnd) / .112, (.845 - H) / .092)) - 1.) * .098, fp = on * step(rnd, .212) * step(.715, H); LINE(ink, dq, .0008, fp); LINE(st, dq - .0034, .0006, fp * dash); LINE(st, dq - .0084, .0006, fp * dash); hb -= fp * smoothstep(.0009, -.0009, dq) * .0007;
          float bx = abs(X - .071), dp = max(max(bx - mix(.034, .040, clamp((H - .71) / .07, 0., 1.)), (.703 + bx * .50 - H) * .894), H - .784), bk = on * step(F, -.045); LINE(ink, dp, .0009, bk); LINE(st, dp + .0034, .0006, bk * step(dp, 0.) * dash); LINE(st, dp + .0084, .0006, bk * step(dp, 0.) * dash); hb += bk * smoothstep(.0010, -.0010, dp) * .0010;
          LINE(st, H - .742 - .011 * exp(-pow(bx / .013, 2.)), .0006, bk * step(dp, -.0084) * dash); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.2 + .03, bk * smoothstep(.0035, 0., abs(dp + .0012)) * .6);
          float yk = H - .7885 - .16 * X; LINE(ink, yk, .0008, bk); LINE(st, yk - .0034, .0006, bk * dash); LINE(ink, vRest.x, .0008, on * step(.703 - skirt, H));
          if (seam.x > .5) { /* the hem of a leg (uv.x = metres from its edge / .06): two rows of copper stitches, and the slanting light and dark ridges a washed hem twists into, with a worn edge */
            float hm = vUvH.x * .06, near_ = on * smoothstep(.0118, .0100, hm); LINE(st, hm - .0108, .0006, on * dash); LINE(ink, hm - .0128, .0006, on); LINE(st, hm - .0068, .0006, on * dash);
            float rp = sin((wuv.x + hm * .9) / .0115 * 6.2832 + n3(vRest * 60.) * 5.) * near_; diffuseColor.rgb *= 1. + rp * .10; hb += rp * .00035; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + .05, on * smoothstep(.0022, .0004, hm) * .7); }
          if (skirt > .5) { /* a denim skirt (seam.z = 2): a seam down the middle in front and behind with a row of copper stitches beside it, and a double row along the hem (uv.x = metres from it / .06) */
            LINE(st, vRest.x - .0036, .0006, on * step(H, .703) * dash); float hm = vUvH.x * .06; LINE(st, hm - .0060, .0006, on * dash); LINE(st, hm - .0105, .0006, on * dash); LINE(ink, hm - .0135, .0007, on); }
          if (seam.z > .5 && seam.z < 1.5) { /* worn through at the knees (seam.z = 1): a slit across the knee where the skin shows (colC), a few white threads that still hold, frayed edges, and a rubbed spot above it. Only knee and shin */
            float px = atan(X - .098, F + .045) * .058 + .002, py = H - .452 + .0025 * sin(px * 60. + sign(vRest.x)), kw = .036, wdt = length(fwidth(vRest)), fr_ = on * step(-.01, F + .03);
            float open_ = .0098 * sqrt(max(0., 1. - pow(px / kw, 2.))) + (n2(vec2(px * 420., 3.)) - .5) * .0032 - .0006, e = abs(py) - open_, hole = smoothstep(wdt * .8, -wdt * .8, e) * fr_ * step(abs(px), kw);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.30 + .07, smoothstep(.017, .0, e) * smoothstep(kw * 1.35, kw * .8, abs(px)) * .7 * fr_);
            float row = floor(py / .0029), hr = h21(vec2(row + 40., 2.)), ty = abs(fract(py / .0029 + (n2(vec2(px * 90., row)) - .5) * .5) - .5) * .0029, thr = step(.34, hr) * smoothstep(.00062 + wdt * .5, .00062 - wdt * .3, ty) * smoothstep(1., .75, abs(px / kw) + (hr - .6) * .5);
            vec3 in_ = colC * mix(.42, .92, smoothstep(.0, .0060, -e - max(py, 0.) * .5)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(in_, vec3(.80, .80, .77), thr), hole); hb = mix(hb, thr * .0007 - .0012, hole);
            float fz = n2(vec2(px * 900., py * 60.)), ln = .0030 + .0060 * n2(vec2(px * 260., sign(py) * 7.)), fringe = smoothstep(ln, ln * .3, abs(e + .0012)) * smoothstep(.40, .62, fz) * smoothstep(kw * 1.1, kw * .9, abs(px)) * fr_; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .79, .78), fringe * .85); hb += fringe * .0004;
            vec2 q = vec2(px - .010, H - .530); q = vec2(q.x * .94 + q.y * .34, q.y * .94 - q.x * .34); float sc = length(q / vec2(.016, .0050)) + (n2(vec2(q.x * 200., q.y * 500.)) - .5) * .7, sp = smoothstep(1.05, .65, sc) * fr_; diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 1.25 + .06, vec3(.78, .79, .78), smoothstep(.35, .6, n2(vec2(q.x * 60., q.y * 1500.)))), sp * .85); hb += sp * .0003; }
          ${more && `{ float sx = vRest.x < 0. ? -1. : 1.; vec2 L = vec2(wuv.x / .058 * .096, H); ${more} }`}
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(dot(diffuseColor.rgb, vec3(.34))), diffuseColor.rgb, .85) * .85 + vec3(.21, .23, .26), rev); if (rev > .5) { LINE(st, vUvH.x * .06 - .0045, .0006, mix(.7, smoothstep(.14, .26, abs(fract(vUvH.y * 130.) - .5)), clamp(1.5 - fwidth(vUvH.y * 130.) * 2., 0., 1.))); }
          diffuseColor.rgb = mix(diffuseColor.rgb, colB, st * .85); diffuseColor.rgb *= 1. - .30 * ink; hb -= ink * .0005 - st * .00018; ink = 0.; }`;
      if (kind === "print") col += `{ /* printed trousers and skirts (trousers.py): seam.y says which print, seam.z = 2 on a skirt (round the body instead of round each leg).
            1 thin stripes down the legs, 2 tartan, 3 leopard, 4 a winter pattern of stars and diamonds, 5 small checks, 6 light to dark, 7 a red school tartan, 8 tweed, 9 large checks in grey. Base colour, colB (darker) and colC (ink) */
          float pt = floor(seam.y + .5), sk = step(1.5, seam.z), U = sk > .5 ? wuv.x : legU(), V = vRest.y, fu = fwidth(U), fv = fwidth(V), lite = 0., dark = 0.;
          vec3 cream = vec3(.95, .93, .87);
          if (pt == 1.) { float p = abs(fract(U / .011) - .5) * .011; lite = smoothstep(.0011 + fu, .0011 - fu * .5, p) * .9; diffuseColor.rgb = mix(diffuseColor.rgb, cream, lite); }
          else if (pt == 2. || pt == 5.) { float S = pt == 2. ? .052 : .018, a = fract(U / S), b = fract(V / S), ea = fu / S * 1.5, eb = fv / S * 1.5;
            float A = smoothstep(.30 - ea, .30 + ea, a) * smoothstep(.62 + ea, .62 - ea, a), B = smoothstep(.30 - eb, .30 + eb, b) * smoothstep(.62 + eb, .62 - eb, b), tw = step(.5, fract((U + V) / .0016));
            float band = max(A, B) * mix(1., .55 + .45 * tw, A * B < .5 ? 0. : 1.); diffuseColor.rgb = mix(diffuseColor.rgb, pt == 2. ? mix(colB, colC, .55) : colB, band * .75 + A * B * .25);
            if (pt == 2.) { float la = abs(a - .80) * S, lb = abs(b - .80) * S, ka = abs(a - .46) * S, kb = abs(b - .46) * S; lite = max(smoothstep(.0009 + fu, .0009 - fu * .3, la), smoothstep(.0009 + fv, .0009 - fv * .3, lb)); dark = max(smoothstep(.0006 + fu, .0006 - fu * .3, ka), smoothstep(.0006 + fv, .0006 - fv * .3, kb));
              diffuseColor.rgb = mix(diffuseColor.rgb, cream * .9, lite * .45); diffuseColor.rgb = mix(diffuseColor.rgb, colC, dark * .8); } }
          else if (pt == 3.) { vec2 q = vec2(U, V) / vec2(.0200, .0225), ci = floor(q); float d1 = 9., d2 = 9., hs = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 c = ci + vec2(x, y); float dd = length(q - c - .5 - (vec2(h31(vec3(c, 1.)), h31(vec3(c, 5.))) - .5) * .80); if (dd < d1) { d2 = d1; d1 = dd; hs = h31(vec3(c, 9.)); } else d2 = min(d2, dd); }      /* dark rosettes close together, each with a browner middle, and the ground between them as a pale net */
            float w = fwidth(d1) * .9 + .015, wob = (n2(q * 2.9) - .5) * .20 + (n2(q * 7.) - .5) * .12, r = .62 + .10 * hs, e = min((d2 - d1) * .75 - .07, r - d1) + wob * .6, spot = smoothstep(-w, w, e), core = smoothstep(-w, w * 2., r - .29 - d1 + wob * .7) * step(.12, hs), open_ = smoothstep(.62, .70, n2(q * 1.9 + 31.)) * (1. - core);
            vec3 ground = diffuseColor.rgb, ink_ = mix(colC * .55, ground * ground * .30, .45); diffuseColor.rgb = mix(ground, mix(ink_, ground * vec3(.50, .43, .37), core), spot * (1. - .9 * open_)); }
          else if (pt == 4.) { float g = .0046, cx = U / g, cy = V / g, ix = floor(cx), iy = floor(cy), row = mod(iy, 32.), fade = clamp(1.6 - max(fu, fv) / g * 2., 0., 1.), on_ = 0., my = abs(row - 16.);  /* knitted in: a row of eight-petalled stars between rows of small diamonds */
            if (my < 7.5) { float mx = abs(mod(ix, 18.) - 8.), a = max(mx, my), b = min(mx, my); on_ = step(1., b) * step(b, a - .5) * step(b, a < 4.5 ? 9. : 8.5 - a) * step(a, 7.5) + step(8.5, mx) * step(my, 1.5) * step(.5, mod(mx + my, 2.)); }
            else if (my > 9.5 && my < 12.5) on_ = step(abs(mod(ix, 6.) - 2.) + abs(my - 11.), 1.5);
            else if (my > 13.5) on_ = step(.5, mod(ix + iy, 2.));
            vec2 f = fract(vec2(cx, cy)) - .5; float st = smoothstep(.5, .36, max(abs(f.x), abs(f.y) * .8)); on_ = mix(on_ * .8, on_ * st, fade); diffuseColor.rgb = mix(diffuseColor.rgb, cream, on_ * .92); hb = st * .0003 * fade; }
          else if (pt == 9.) { float S = .058, a = fract(U / S), b = fract(V / S), ea = fu / S * 1.2, eb = fv / S * 1.2, A = smoothstep(.08 - ea, .08 + ea, a) * smoothstep(.52 + ea, .52 - ea, a), B = smoothstep(.08 - eb, .08 + eb, b) * smoothstep(.52 + eb, .52 - eb, b), fd = clamp(1.6 - max(fu, fv) / .0016 * 1.6, 0., 1.), tw = mix(.5, step(.5, fract((U + V) / .0016)), fd);
            vec3 c = diffuseColor.rgb; diffuseColor.rgb = mix(c * 1.25 + .006, c * .34, clamp(A * mix(.45, .80, tw) + B * mix(.80, .45, tw), 0., 1.)); float w1 = max(smoothstep(.0007 + fu, .0007 - fu * .3, abs(a - .30) * S), smoothstep(.0007 + fv, .0007 - fv * .3, abs(b - .30) * S)), w2 = max(smoothstep(.0006 + fu, .0006 - fu * .3, abs(a - .76) * S), smoothstep(.0006 + fv, .0006 - fv * .3, abs(b - .76) * S)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .43, .45), w1 * .55); diffuseColor.rgb = mix(diffuseColor.rgb, c * .30, w2 * .6); }
          else if (pt == 7.) { float S = .074, a = fract(U / S), b = fract(V / S), ea = fu / S * 1.2, eb = fv / S * 1.2, A = smoothstep(.10 - ea, .10 + ea, a) * smoothstep(.56 + ea, .56 - ea, a), B = smoothstep(.10 - eb, .10 + eb, b) * smoothstep(.56 + eb, .56 - eb, b), fd = clamp(1.6 - max(fu, fv) / .0016 * 1.6, 0., 1.), tw = mix(.5, step(.5, fract((U + V) / .0016)), fd);      /* a red school tartan: broad navy bands both ways that cross to a darker square, with thin white and light blue lines */
            vec3 navy = vec3(.016, .026, .070); diffuseColor.rgb *= .80; diffuseColor.rgb = mix(diffuseColor.rgb, navy, A * mix(.80, .97, tw)); diffuseColor.rgb = mix(diffuseColor.rgb, navy, B * mix(.97, .80, tw) * (1. - A * .35));
            float w1 = max(smoothstep(.0008 + fu, .0008 - fu * .3, abs(abs(a - .33) * S - .0036)), smoothstep(.0008 + fv, .0008 - fv * .3, abs(abs(b - .33) * S - .0036))), w2 = max(smoothstep(.0007 + fu, .0007 - fu * .3, abs(a - .78) * S), smoothstep(.0007 + fv, .0007 - fv * .3, abs(b - .78) * S)); diffuseColor.rgb = mix(diffuseColor.rgb, cream * .82, w1 * .72); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .05, .13), w2 * .8); }
          else if (pt == 8.) { float g = .00145, x = U / g, y = V / g, ix = floor(x), iy = floor(y), wa = step(mod(ix, 8.), 3.5), we = step(mod(iy, 8.), 3.5), top = step(mod(ix + iy, 4.), 1.5), k = mix(we, wa, top), fd = clamp(1.7 - max(fwidth(x), fwidth(y)) * .55, 0., 1.), th = mix(.92, 1.06, smoothstep(.5, .15, abs((top > .5 ? fract(x) : fract(y)) - .5)));      /* tweed: a small houndstooth of light and dark wool */
            float broad = mix(.5, (wa + we) * .5, clamp(1.7 - max(fwidth(x), fwidth(y)) * .28, 0., 1.)); k = mix(broad, k, fd); diffuseColor.rgb = mix(diffuseColor.rgb * .34, diffuseColor.rgb * 1.32 + .03, k) * mix(1., th, fd) * (1. + (h21(vec2(ix, floor(iy / 9.)) + 3.) - .5) * .22 * fd); hb += (top - .5) * .00012 * fd; }
          else if (pt == 6.) { float d = clamp((.790 - V) / .655, 0., 1.); vec3 c = diffuseColor.rgb; diffuseColor.rgb = mix(mix(c, vec3(1.), .62), mix(c, c * c * .55, smoothstep(.45, 1., d)), smoothstep(0., .62, d)); }      /* one colour, from light at the waist to dark at the hem */
          diffuseColor.rgb *= 1. - .06 * n3(vec3(U * 400., V * 400., 2.)); if (hard < .5 && (vTint.b > .5 || vTint.g > .5)) { diffuseColor.rgb = vTint.g > .5 ? vec3(.62, .60, .56) : vec3(.10, .055, .035); } }`;      /* straps of leather and metal buckles on a kilt */
      if (kind === "knit") col += `if (vTint.b < .5 && hard < .5) { float gx = wuv.x / .0125, cx = fract(gx) - .5, rw = wuv.y / .0095 + abs(cx) * 1.25, yy = fract(rw) - .5, y = smoothstep(.5, .12, abs(yy)) * smoothstep(.5, .30, abs(cx)) * smoothstep(.0, .10, abs(cx)); float fade = clamp(1.5 - fwidth(gx) * 3.2, 0., 1.); y = mix(.75, y, fade); y = mix(y, 1., rib); diffuseColor.rgb *= mix(.66, 1.08, y) * mix(.95, 1.05, h31(floor(vec3(gx, rw, 2.)))); hb = y * .0011; }`;
      if (kind === "jacket") col += `diffuseColor.rgb = mix(diffuseColor.rgb, colB, rib * (1. - vTint.b) * (smoothstep(.24, .27, vUvH.y) * smoothstep(.38, .35, vUvH.y) + smoothstep(.50, .53, vUvH.y) * smoothstep(.64, .61, vUvH.y)));`;
      if (kind === "track") col += `{ /* sport sets (tools/avatar/sets.py). seam.z picks the trim: below 2.5 two light stripes (a tint of the second colour) down the outside of each sleeve and each leg, 3 three stripes, 4 none,
             6 three stripes a little further forward, on straight trousers, 5 a football shirt: no stripes, a big 10 on the back and a small one on the chest. Where the third colour is .5 the zip's teeth are drawn */
          float X = abs(vRest.x), H = vRest.y, F = vRest.z, fw = step(5.5, seam.z), d = arm ? abs(wuv.x - .0754) : abs(F + .026 + .056 * smoothstep(.78, .05, H) - .046 * fw), on = (1. - rib) * (arm ? step(d, .03) : step(H, .86) * step(.070 + .025 * fw, X)) * max(step(seam.z, 3.5), fw), s_ = 0.;
          if (seam.z > 2.5) { LINE(s_, d, .0021, on); LINE(s_, d - .0085, .0021, on); } else LINE(s_, d - .0052, .0024, on);
          if (seam.z > 4.5 && seam.z < 5.5 && !arm && vTint.b < .25) { /* the number 10: a bar and an oval ring, 12 cm high on the back, 4 cm on the left of the chest */
            float bk = step(F, -.02), sc = bk > .5 ? 1. : .34; vec2 o = vec2(vRest.x * (bk > .5 ? -1. : 1.) - (bk > .5 ? 0. : .062), H - (bk > .5 ? 1.035 : 1.115)) / sc; float one = max(abs(o.x + .032) - .0075, abs(o.y) - .060), ring = abs(length(o / vec2(.034, .060) - vec2(.030 / .034, 0.)) - .76) - .20;
            float num = min(one, ring * .034), e = min(fwidth(num), .02) + .0003; s_ = max(s_, smoothstep(e, -e, num) * step(bk > .5 ? -1. : .0, F)); }
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(colB, vec3(.96), .7), s_);
          if (seam.x < .0005 && !arm && rib < .5) { float ink = 0., rnd = atan(X, F + .025) * .135, dq = dot(vec2(rnd - .150, H - .775), vec2(.82, .572)), on2 = step(rnd, .205) * step(.700, H) * step(H, .835); LINE(ink, dq, .0007, on2); LINE(ink, dq + .0045, .0004, on2 * mix(.7, smoothstep(.14, .26, abs(fract(H / .0042) - .5)), .8));   /* trousers: slanted side pockets with a row of stitches */
            float bx = abs(X - .068), bp = max(max(bx - .030, H - .770), .700 - H) * step(F, -.04); LINE(ink, bp, .0007, step(F, -.04) * step(H, .775) * step(.695, H)); diffuseColor.rgb *= 1. - .25 * ink; hb -= ink * .0004; }   /* and a patch pocket on the back */
          if (abs(vTint.b - .5) < .1) { float k = vRest.y / .0021, t = abs(fract(k) - .5) * 2., fade = clamp(1.4 - fwidth(k) * 2., 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb * .45, vec3(.78, .78, .80), mix(.45, smoothstep(.55, .35, t), fade)); hb = t * .0003; } }`;
      if (kind === "check" || kind === "cord" || kind === "flora") col += `if (vTint.b > .5 && vRest.y < .70) diffuseColor.rgb = vec3(.085, .090, .115);`; /* the tights under a short dress */
      if (kind === "check") col += `{ /* gingham (tools/avatar/dresses.py): stripes of the cloth's colour across and along, on a light tint of the second colour; where they cross the colour is full */
          float a = (arm ? wuv.x : atan(vRest.x, vRest.z + .025) * .14) / .0115, b = (arm ? wuv.y : vRest.y) / .0115, ea = fwidth(a), eb = fwidth(b), sa = smoothstep(.25 - ea, .25 + ea, abs(fract(a) - .5)), sb = smoothstep(.25 - eb, .25 + eb, abs(fract(b) - .5)), fade = clamp(1.5 - max(ea, eb) * 2.7, 0., 1.), k = mix(.5, (sa + sb) * .5, fade);
          if (vTint.b < .5 && rib < .5) diffuseColor.rgb = mix(mix(colB, vec3(1.), .5), diffuseColor.rgb, mix(.25, 1., k * k * .6 + k * .4)); }`;
      if (kind === "cord") col += `{ /* corduroy: soft ribs that run down the cloth; the white T-shirt under it (third colour) is plain */
          bool leg = seam.z > .5; float r = (leg && seam.z < 1.5 ? legU() : arm || leg ? wuv.x : atan(vRest.x, vRest.z + .025) * .14) / (leg ? .0044 : .0026), w = abs(fract(r) - .5) * 2., fade = clamp(1.2 - fwidth(r) * 2.5, 0., 1.); if (vTint.b < .5 && hard < .5) { diffuseColor.rgb *= mix(1., mix(leg ? .66 : .86, leg ? 1.12 : 1.06, smoothstep(.9, .2, w)), fade); hb = smoothstep(.9, .2, w) * (leg ? .0010 : .0005) * fade; } }`;      /* on trousers (seam.z = 1) round each leg, and wider */
      if (kind === "flora") col += `{ /* small flowers scattered on the cloth: five light petals round a yellow middle, one in every cell of 3.4 cm, turned and moved at random */
          vec2 g = (arm ? wuv : vec2(atan(vRest.x, vRest.z + .025) * .14, vRest.y)) / .034, id = floor(g), f = fract(g) - .5; float r0 = h21(id), r1 = h21(id + 7.3); f += (vec2(r0, r1) - .5) * .4; float an = atan(f.y, f.x) + r0 * 6.28, d = length(f), pet = .17 + .06 * abs(cos(an * 2.5)), e = min(fwidth(d), .04) + .002;
          float fl = smoothstep(pet + e, pet - e, d) * step(vTint.b, .5) * (1. - rib), mid = smoothstep(.055 + e, .045 - e, d); diffuseColor.rgb = mix(diffuseColor.rgb, mix(dot(diffuseColor.rgb, vec3(.3, .59, .11)) > .6 ? mix(colB, vec3(.86, .36, .48), .75) : mix(colB, vec3(1.), .7), vec3(.98, .80, .30), mid), fl); }`;
      if (kind !== "knit" && kind !== "cord") col += "bare = diffuseColor.rgb;";      /* what is printed goes on over the seam */
      col += `if (hard > .5) hb = 0.; else if (vTint.b > .5 && rib < .5) ${COTTON} else { ${fab.code}${stuff === "denim" && kind !== "denim" ? TWILL : ""} ${skirt && kind !== "denim" ? (["crinkle", "linen"].includes(stuff) ? GATHERED + SEWN.replace("GATHER", "0.") : SEWN.replace("GATHER", stuff === "taffeta" ? "1." : ".25")) : ""} }`;
      if (kind === "sewn") col += JACKETS;      /* jackets: seams, stitches, quilting, curly fleece (sewn.ts) */
      col += `{ float join = smoothstep(.04, .22, vTint.a) * smoothstep(.46, .28, vTint.a) * (1. - hard); diffuseColor.rgb = mix(diffuseColor.rgb, bare, join); hb *= 1. - join; }`;      /* the threads of body and sleeve run different ways: where they are sewn together they fade out, or the seam gets a dotted line */
      if (kind === "cloth") col += `if (seam.z > .5 && abs(seam.z - 4.) > .5 && !(vTint.a > .8)) { float X = abs(vRest.x), H = vRest.y, F = vRest.z, side = F + .026 + .056 * smoothstep(.78, .05, H), rnd = atan(X, F + .025) * .135, dq = dot(vec2(rnd - .158, H - .775), vec2(.82, .572)), own = step(seam.z, 8.5);   /* trousers and shorts: side seams and slanted pockets */
          LINE(ink, side, .0007, own * max(step(.098, X), step(H, .700))); LINE(ink, dq, .0008, own * step(rnd, .212) * step(.715, H)); LINE(ink, dq + .0050, .0004, own * step(rnd, .212) * step(.715, H)); hb -= own * step(rnd, .212) * step(.715, H) * smoothstep(-.0009, .0009, dq) * .0006; LINE(ink, vRest.x, .0007, step(.703, H) * (seam.z < 1.5 || seam.z > 4.5 && seam.z < 5.5 || seam.z > 6.5 && seam.z < 8.5 ? 1. : 0.));
          if (seam.z > 8.5) { float an = wuv.x / .058, up = step(H, .690), c1 = 1.05 - .55 * smoothstep(.62, .36, H) + 1.35 * smoothstep(.40, .24, H), d1 = (an - c1) * .058, d2 = (an + .95 + .9 * smoothstep(.46, .26, H)) * .058; LINE(ink, d1, .0007, up); LINE(ink, d2, .0007, up); hb += up * (smoothstep(.0030, .0004, abs(d1)) + smoothstep(.0030, .0004, abs(d2))) * .0004; }      /* leggings: two flat seams that wind round each leg */
          else if (seam.z > 6.5 && seam.z < 7.5) { float lo = step(H, .66), kn = H - .470 - .012 * cos(wuv.x / .058); LINE(ink, kn, .0008, lo * step(abs(wuv.x), .075)); LINE(ink, side - .0045, .0004, lo); hb += lo * smoothstep(.0050, .0008, abs(side)) * .0005; }      /* leather trousers: a seam over the knee */
          else if (seam.z > 5.5 && seam.z < 6.5) { float an = wuv.x / .058, lo = step(H, .66), k1 = H - .545 + .006 * cos(an), k2 = H - .345 - .006 * cos(an), up_ = -.0036 + .0072 * step(0., k1); LINE(ink, k1, .0009, lo); LINE(ink, k1 + .0052, .0004, lo); LINE(ink, k2, .0009, lo); LINE(ink, k2 - .0052, .0004, lo); hb += lo * (smoothstep(.0055, .0010, abs(k1)) + smoothstep(.0055, .0010, abs(k2))) * .0006; }      /* cargo and parachute trousers: a seam over and one under the knee */
          else if (seam.z > 4.5) { if (seam.z > 7.5) { float pz = smoothstep(.655, .700, H) * step(0., F + .02), p1 = rnd - .070, p2 = rnd - .100; diffuseColor.rgb *= 1. - pz * (.34 * smoothstep(.0016 + px, .0, abs(p1)) + .34 * smoothstep(.0016 + px, .0, abs(p2)) + .16 * smoothstep(.0085, .0, abs(p1 - .004)) + .16 * smoothstep(.0085, .0, abs(p2 - .004))); hc -= pz * .0020 * (smoothstep(.0060, .0, abs(p1)) + smoothstep(.0060, .0, abs(p2))); }
            float cr = wuv.x, on_ = step(H, .69) * smoothstep(.69, .62, H); hc += on_ * .0030 * smoothstep(.0085, 0., abs(cr)); diffuseColor.rgb *= 1. + on_ * (.20 * smoothstep(.0016 + px * .4, .0002, abs(cr)) - .14 * smoothstep(.0090, .0014, abs(cr - .0040))); }      /* a crease pressed down the front of each leg */
          else if (seam.z > 2.5) { float an = wuv.x / .058, lo = step(H, .66), k1 = H - .500 + .020 * cos(an), k2 = H - .392 - .020 * cos(an), zp = dot(vec2((an - 1.15) * .096, H - .575), vec2(.90, .44)), zq = dot(vec2((an - 1.15) * .096, H - .575), vec2(-.44, .90)), zz = lo * step(abs(zq), .062);      /* parachute trousers: two curved seams round the knee and a slanting zip on the thigh */
            LINE(ink, k1, .0009, lo); LINE(ink, k1 + .0055, .0005, lo); LINE(ink, k2, .0009, lo); LINE(ink, k2 - .0055, .0005, lo); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .45, zz * smoothstep(.0052, .0046, abs(zp))); float tt = abs(fract(zq / .0024) - .5) * 2.; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.60, .60, .62), zz * smoothstep(.0020, .0016, abs(zp)) * mix(.5, smoothstep(.7, .4, tt), clamp(1.4 - fwidth(zq / .0024) * 2., 0., 1.))); LINE(ink, abs(zp) - .0062, .0006, zz); }
          diffuseColor.rgb *= 1. - .22 * ink; hb -= ink * .0004; ink = 0.; }`;
      if (kind === "cloth" && skirt && seam![1] < -2.5) col += `{ /* what is sewn on a skirt of one cloth (seam.y): -3 a seam down the middle with two rows of stitches, side seams and slanted pockets (chino, cargo); -4 leather in panels; -5 one plain seam in front, side seams; -6 a sweat skirt: pockets in the side seams and a double row round the hem */
          float R = length(vRest.xz + vec2(0., .026)), aw = abs(wuv.x), fr = step(0., vRest.z + .026), sd = aw - 1.5708 * R, k = floor(-seam.y + .5), st = 0., pk = dot(vec2(aw - .196, vRest.y - .755), vec2(.90, .436)), hm = vUvH.x * .06, da = vRest.y / .0040, dash = mix(.7, smoothstep(.14, .26, abs(fract(da) - .5)), clamp(1.5 - fwidth(da) * 2., 0., 1.));
          LINE(ink, sd, .0008, 1.); if (k < 5.5) LINE(ink, wuv.x, .0008, k == 5. || k == 3. ? fr : 0.);
          if (k == 3.) { LINE(st, wuv.x - .0034, .0005, fr * dash); LINE(st, wuv.x - .0090, .0005, fr * dash); LINE(st, sd + .0036, .0005, dash); LINE(st, hm - seam.x - .0062, .0004, .8); }
          if (k == 4.) { float p1 = aw - .62 * R; LINE(ink, p1, .0008, 1.); LINE(st, p1 - .0042, .0005, dash); LINE(st, p1 + .0042, .0005, dash); hb += (smoothstep(.0060, .0010, abs(p1)) + smoothstep(.0060, .0010, abs(sd))) * .0007; }
          if (k == 3. || k == 6.) { float on = fr * step(.690, vRest.y); LINE(ink, pk, .0010, on); LINE(st, pk + .0052, .0005, on * dash); hb -= on * smoothstep(-.0009, .0009, pk) * .0008; }
          if (k == 6.) LINE(st, hm - seam.x - .0050, .0005, .9);
          diffuseColor.rgb *= 1. - .30 * ink; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.22 + .02, st * .75); hb -= ink * .0005; ink = 0.; }`;
      if (kind === "cord" && skirt) col += `{ float fr = step(0., vRest.z + .026), st = 0., ax = abs(vRest.x), sd = abs(wuv.x) - 1.5708 * length(vRest.xz + vec2(0., .026)), da = vRest.y / .0042, dash = mix(.7, smoothstep(.14, .26, abs(fract(da) - .5)), clamp(1.5 - fwidth(da) * 2., 0., 1.)); LINE(ink, vRest.x - .0165, .0009, fr); LINE(st, ax - .0130, .0006, fr * dash); LINE(ink, sd, .0008, 1.); diffuseColor.rgb *= 1. - .34 * ink; diffuseColor.rgb = mix(diffuseColor.rgb, colB, st * .55); hb -= ink * .0006; ink = 0.; }`;      /* a button band down the front of a corduroy skirt */
      col += `if (seam.x > 0.) { float d = vUvH.x * .06 - seam.x; LINE(ink, d, .0006, 1. - rib); if (seam.y > 0.) LINE(ink, vUvH.y * .06 - seam.y, .0006, 1. - rib); diffuseColor.rgb *= 1. - .20 * ink; hb -= ink * .0005; }
        if (rib > .5) { float r = cos(vUvH.x * 1608.495), fade = clamp(1.5 - fwidth(vUvH.x) * 256. * 3.2, 0., 1.); r = mix(.3, r, fade); diffuseColor.rgb *= mix(.78, 1.04, smoothstep(-1., .5, r)); hb = r * .0009; }
        /* the inside of a sleeve, a leg or a hood lies in the shade, but not where the cloth only just turns away: there a fold would get a dotted outline */
        float inside = gl_FrontFacing ? 0. : smoothstep(.1, .5, -dot(normalize(vNormal), normalize(vViewPosition)));
        diffuseColor.rgb *= mix(vec3(.34, .32, .38), vec3(1.), smoothstep(.0, .92, vTint.r * under() * (1. - .60 * inside)));` + (fab.own ? "" : MATT);
      nrm = `{ float fd = clamp(1.25 - px * 330., 0., 1.); normal = bumped(normal, -vViewPosition, hb * fd + hc * (1. - rib) * (1. - hard) * F(.012), 1.); }`;
      f = f.replace("#include <roughnessmap_fragment>", `float roughnessFactor = mix(roughness, ${["worsted", "suitcheck"].includes(stuff) ? ".80" : ".42"}, hard);`);      /* buttons shine a little; on a blazer they are of old, matt brass */
    }
    if (kind === "shoe") {
      /* tint.g = how far from the opening (3 cm = 1), tint.b = 1 on the high canvas shoe and .25 on the padded edge of the low one, tint.a: 0 upper, .25 tongue, .5 laces, .75 sock, 1 sole (tools/avatar/shoes.py).
         On the upper uv = along the foot from the toes (0) to the heel (1), 27 cm, and across it, 20 cm; every panel, stitch and hole is a line worked out from that and from the height */
      head += "float hb;\n#define LINE(o, d, w, on) { float e_ = fwidth(d) * .8 + .0002; o = max(o, (on) * smoothstep(w + e_, w - e_ * .3, abs(d))); }\n#define STRIPE(d, w) (smoothstep(w + fwidth(d) * .75 + .0001, max(w - fwidth(d) * .75 - .0001, 0.), abs(d)) * min(1., 2. * w / max(fwidth(d), 1e-6)))\n#define EDGE(d) smoothstep(fwidth(d) * .7 + .0001, -fwidth(d) * .7 - .0001, d)\n";
      col = `float ex = vTint.a, sole = step(.9, ex), sock = step(.7, ex) * step(ex, .8), lace = step(.4, ex) * step(ex, .6), tong = step(.2, ex) * step(ex, .3), upr = step(ex, .1), high = step(.5, vTint.b), pad = step(.1, vTint.b) * step(vTint.b, .4) * upr, ink = 0., st = 0.; hb = 0.; vec2 w = vUvH; vec3 main = diffuseColor.rgb, acc = colB;
        float dark = step(dot(main, vec3(.3, .55, .15)), .30); vec3 pan = mix(main * vec3(.90, .90, .92), main * 1.25 + .035, dark), thr = mix(main * .80, main * 1.35 + .05, dark);
        if (pad > .5) { diffuseColor.rgb = pan; hb += (n3(vRest * 700.) * .6 + n3(vRest * 1500.) * .4) * .00012; }
        else if (upr > .5) { float L = w.x * .27, S = (w.y - .5) * .2, A = abs(S), h = vRest.y, dd = (L + h * .8 + A * .6) / .0038, dash = mix(.7, smoothstep(.12, .24, abs(fract(dd) - .5)), clamp(1.5 - fwidth(dd) * 2., 0., 1.));
          float row = clamp(floor((L - .064) / .0165 + .5), 0., 4.), hole = length(vec2(L - .064 - row * .0165 - .002, (A - .0205 + row * .0006) * 1.15));
          if (high < .5) {
            /* leather: a toe guard, a lace panel with the tongue in its middle, a heel piece and two slanted stripes */
            float ey = max(length(max(vec2(A - .0195, .066 - L), 0.)) - .0125, L - .180), th = max(length(max(vec2(A - .0085, .066 - L), 0.)) - .0050, L - .170), gd = h - .0475 + .26 * max(0., L - .030), hc = .2090 + .55 * (h - .030) - L, q = (L - .1260) + (h - .055) * .80;
            float side = step(0., ey) * step(0., gd) * step(0., hc), s1 = max(abs(q) - .0044, -min(ey - .002, hc - .002)), s2 = max(abs(q - .0150) - .0044, -min(ey - .002, hc - .002));
            diffuseColor.rgb = mix(diffuseColor.rgb, pan, max(EDGE(ey), EDGE(gd) * step(L, .13))); diffuseColor.rgb = mix(diffuseColor.rgb, acc, max(EDGE(hc), max(EDGE(s1), EDGE(s2)) * step(.031, A))); diffuseColor.rgb = mix(diffuseColor.rgb, thr, EDGE(th));
            LINE(ink, ey, .0007, 1.); LINE(ink, gd, .0007, step(L, .13) * step(0., ey)); LINE(ink, hc, .0007, step(0., ey)); LINE(ink, th, .0009, 1.); LINE(st, ey + .0026, .0005, step(0., th) * dash); LINE(st, gd + .0026, .0005, step(L, .125) * step(0., ey) * dash); LINE(st, hc + .0028, .0005, step(0., ey) * dash);
            hb += .0009 * (smoothstep(.0008, -.0008, ey) + smoothstep(.0008, -.0008, gd) * step(L, .13) * step(0., ey) + smoothstep(.0008, -.0008, hc) * step(0., ey) + .6 * step(.031, A) * max(smoothstep(.0006, -.0006, s1), smoothstep(.0006, -.0006, s2))) - .0016 * smoothstep(.0010, -.0010, th);
            vec2 g = vec2(S / .0062, (L - .0285) / .0056); g.x += .5 * mod(floor(g.y), 2.); float pt = length((fract(g) - .5) * vec2(.0062, .0056)); ink = max(ink, 2.2 * smoothstep(.0012, .0008, pt) * step(A, .0165 - .10 * abs(L - .040)) * step(.0, g.y) * step(g.y, 4.) * clamp(1.5 - fwidth(S) * 700., 0., 1.));
            hb += (n3(vRest * 700.) * .6 + n3(vRest * 1500.) * .4) * .00012;
          } else {
            /* canvas: a woven cloth, a rubber toe cap with a ribbed guard, a lace panel, a strip up the heel and a round badge on the outer side */
            float ey = max(length(max(vec2(A - .0215, .064 - L), 0.)) - .0100, L - .190), th = max(length(max(vec2(A - .0080, .064 - L), 0.)) - .0050, L - .180), tc = L - .0460 + 7.5 * S * S, bs = max(A - .0085, .19 - L), up = vTint.g * .03, bd = length(vec2(L - .194, h - .110)) - .0150; float on = step(.012, S) * step(.14, L);
            float wv = sin(L * 5200.) * sin((S + h) * 5200.) * clamp(1.4 - fwidth(L) * 1700., 0., 1.); diffuseColor.rgb *= 1. + .05 * wv; hb += wv * .00005;
            diffuseColor.rgb = mix(diffuseColor.rgb, thr, EDGE(th)); diffuseColor.rgb = mix(diffuseColor.rgb, colC, max(EDGE(tc), on * EDGE(bd))); LINE(ink, th, .0009, 1.); LINE(ink, tc, .0009, 1.); LINE(ink, bs, .0007, 1.); LINE(ink, bd, .0006, on);
            float mk = step(tc, 0.) * smoothstep(.0470, .0455, h); diffuseColor.rgb *= 1. - .10 * mk * step(.5, fract(atan(S, .09 - L) * 26.)); hb += mk * .0004 * sin(atan(S, .09 - L) * 163.) + .0011 * smoothstep(.0010, -.0010, tc) + .0006 * smoothstep(.0008, -.0008, bs);
            vec3 inkc = mix(main, vec3(.02, .03, .08), .35); float sun = max(length(vec2(L - .194, h - .1075)) - .0062, .1075 - h), rim_ = abs(bd + .0026); diffuseColor.rgb = mix(diffuseColor.rgb, inkc, on * max(max(EDGE(sun), smoothstep(.0011, .0006, rim_)), max(EDGE(max(abs(h - .1052) - .0006, abs(L - .194) - .0092)), EDGE(max(abs(h - .1022) - .0006, abs(L - .194) - .0068)))));
            LINE(st, ey, .0005, step(0., th) * step(0., tc) * dash); LINE(st, ey + .0030, .0005, step(0., th) * step(0., tc) * dash); LINE(st, bs + .0022, .0005, dash); float dr = atan(abs(vRest.x) - .110, vRest.z + .068) * 12., dash2 = mix(.7, smoothstep(.12, .24, abs(fract(dr) - .5)), clamp(1.5 - fwidth(dr) * 2., 0., 1.)); LINE(st, up - .0035, .0005, step(.13, L) * step(0., th) * dash2); LINE(st, up - .0065, .0005, step(.13, L) * step(0., th) * dash2); st *= 1. - on * EDGE(bd - .0010);
          }
          float hx = smoothstep(.0021, .0016, hole), hr = smoothstep(.0034, .0029, hole) * (1. - hx) * step(L, .140); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .63, .66), hr * high); ink = max(ink, hx * 2.6 * step(L, .140)); hb += hr * .0005;
          diffuseColor.rgb = mix(diffuseColor.rgb, high > .5 ? colC * .95 : mix(main * .72, main * 1.9 + .10, dark), st * .8); diffuseColor.rgb *= 1. - .28 * min(ink, 3.); hb -= min(ink, 1.) * .0005; }
        if (tong > .5) { float e1 = (1. - w.x) * .060 - .0045, e2 = (.5 - abs(w.y - .5)) * .042 - .0040, lb = max(abs(w.y - .5) * .042 - .0105, abs(w.x - .86) * .060 - .0062); diffuseColor.rgb = mix(thr, main, .5); LINE(ink, min(e1, e2), .0006, 1.); diffuseColor.rgb = mix(diffuseColor.rgb, high > .5 ? colC : acc, EDGE(lb)); LINE(ink, lb, .0005, 1.); LINE(st, lb + .0018, .0004, 1.); diffuseColor.rgb = mix(diffuseColor.rgb, colC, st * .7); diffuseColor.rgb *= 1. - .25 * ink; hb -= ink * .0005; }
        diffuseColor.rgb = mix(mix(diffuseColor.rgb, colC, max(sole, sock)), mix(acc, colC, high), lace);
        if (lace > .5) { float br = n2(vec2((vRest.x + vRest.z) * 900., vRest.y * 900.)); diffuseColor.rgb *= mix(.90, 1.06, br); hb += br * .00012; }
        if (sole > .5) { float m = w.x * .7, H = w.y, rb = sin(m * 1150.) * clamp(1.4 - fwidth(m) * 500., 0., 1.), low = smoothstep(.27, .25, H) * step(.02, H), dm = m / .0044, dash = mix(.7, smoothstep(.12, .24, abs(fract(dm) - .5)), clamp(1.5 - fwidth(dm) * 2., 0., 1.)), g1 = (H - .30) * .031, top = (H - .845) * .031;
          if (high < .5) { diffuseColor.rgb = mix(diffuseColor.rgb, acc, STRIPE((H - .52) * .031, .0012)); diffuseColor.rgb *= 1. - low * (.05 - .05 * rb); hb += low * rb * .0004; LINE(ink, g1, .0007, 1.); LINE(ink, top, .0008, 1.); LINE(st, top, .0005, dash); diffuseColor.rgb *= 1. - .22 * ink; diffuseColor.rgb = mix(diffuseColor.rgb, colC * 1.02, st * .8); }
          else { diffuseColor.rgb = mix(diffuseColor.rgb, main, max(STRIPE((H - .80) * .035, .0010), STRIPE((H - .68) * .035, .0006))); diffuseColor.rgb *= 1. - low * (.05 - .05 * rb); hb += low * rb * .0004; LINE(ink, g1, .0007, 1.); diffuseColor.rgb *= 1. - .20 * ink; } hb -= ink * .0005; }
        if (sock > .5) diffuseColor.rgb *= .92 + .08 * cos(atan(abs(vRest.x) - .110, vRest.z + .06) * 60.);
        diffuseColor.rgb *= mix(vec3(.40), vec3(1.), smoothstep(.0, .92, vTint.r * under()));`;
      nrm = `{ float fd = clamp(1.25 - length(fwidth(vRest)) * 330., 0., 1.); normal = bumped(normal, -vViewPosition, hb * fd, 1.); }`;
      f = f.replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(roughness, .82, max(step(.1, vTint.a) * step(vTint.a, .8), step(vTint.a, .1) * step(.5, vTint.b)));");
    }
    if (kind === "hat") {
      /* tint.a = the stuff (tools/avatar/hats.py STUFF): 0 cotton twill, .2 mesh, .4 felt, .6 straw, .8 tweed, 1 leather; uv = metres round the head and along the rows.
         seam.x = how many panels a cap has (stitched lines from the top), seam.y = metres between stitched rings on a brim (only where uv.y < seam.z, if that is set);
         with seam.y = 0, seam.z = metres between the rows of stitches along the edge of a peak (tint.g = PEAK in hats.py, uv.y = 1 at the edge). uv.y starts again at 2 at the hem of a crown and at 3 on a flat top */
      head += "uniform vec3 seam; float hb;\n#define LINE(o, d, w, on) { float e_ = fwidth(d) * .8 + .0002; o = max(o, (on) * smoothstep(w + e_, w - e_ * .3, abs(d))); }\n";
      col = `float st = floor(vTint.a * 5. + .5), ink = 0.; hb = 0.; vec2 w = vUvH; diffuseColor.rgb = mix(mix(diffuseColor.rgb, colB, vTint.g), colC, vTint.b);
        vec3 q = vRest - vec3(0., 1.520, -.012); float az = atan(q.x, q.z), up = q.y / length(q);
        float peak = step(.036, vTint.g) * step(vTint.g, .08);
        if (st < .5) { vec2 p = vec2(az * .136738, w.y); if (peak > .5 || w.y >= 3.) p = vRest.xz; else if (vTint.g > .1) p = vRest.xz + vRest.y; else if (seam.x > .5) p.x = sin(az - (floor(az / 6.2832 * seam.x) + .5) * 6.2832 / seam.x) * length(q.xz);
          float edge = peak > .5 ? w.y - 1. : seam.z > 2. ? w.y : 1., fine = clamp(1.5 - length(fwidth(vRest)) * 2400., 0., 1.);
          float m = n3(vRest * 48.), t = n3(vec3(p.x * 1060. + p.y * 900., p.y * 300., 1.)) * .6 + n3(vRest * 1300.) * .4, k = p.x / .00222 + p.y / .0026, tw = sin(k * 6.2832) * clamp(1.5 - fwidth(k) * 2.5, 0., 1.) * smoothstep(.001, .004, edge);   /* cotton: slanting twill lines, fine threads and soft, slightly worn patches. Every panel, the peak and a flat top are cut from flat cloth (p), so the lines are straight on each */
          diffuseColor.rgb *= mix(.93, 1.05, m) * mix(.93, 1.05, t) * (1. + .05 * tw); hb = t * .00016 * fine + m * .0008 + tw * .00008; }
        else if (st < 1.5) { vec2 g = fract(w * 260.) - .5; float h = smoothstep(.30, .18, length(g)); diffuseColor.rgb *= 1. - .25 * h; hb = -h * .0002; }
        else if (st < 2.5) { float m = n3(vRest * 34.) * .6 + n3(vRest * 80.) * .4, g = n3(vRest * 210.) * .5 + n3(vRest * 460.) * .5, t = n3(vRest * 1200.) * .55 + n3(vRest * 2800.) * .45;      /* felt: soft, fuzzy wool. The nap lies a little differently from patch to patch (m), and is speckled (g) and fine (t) */
          diffuseColor.rgb *= mix(vec3(.87, .85, .88), vec3(1.16, 1.11, 1.10), m) * mix(.80, 1.17, g) * mix(.90, 1.08, t); hb = m * .0014 + g * .00034 + t * .00012; }
        else if (st < 3.5) { float r = w.y / .0075, k = fract(r), row = floor(r), d = fract(w.x / .009 + (mod(row, 2.) < 1. ? k : -k) * .9), fade = clamp(1.4 - fwidth(r) * 2., 0., 1.);
          float y = mix(.7, smoothstep(.0, .25, k) * smoothstep(1., .75, k) * (.75 + .25 * smoothstep(.0, .5, abs(d - .5) * 2.)), fade); diffuseColor.rgb *= mix(.72, 1.08, y) * mix(.94, 1.06, h21(vec2(row, floor(w.x / .03)))); hb = y * .0004; }
        else if (st < 4.5) { float on = step(vTint.g, .02), x = mix(vRest.x, (.5 - abs(fract(az * 1.2732395) - .5)) * .7853982 * length(q.xz), on), k = (mix(vRest.z, w.y, on) - abs(fract(x / .06) - .5) * .06) / .0038, fade = clamp(1.5 - fwidth(k) * 2., 0., 1.);      /* tweed: slanting threads that meet in a point at every seam, cut to the eight panels (straight across on the peak), with flecks of lighter wool */
          float y = mix(.55, smoothstep(.0, .35, fract(k)) * smoothstep(1., .65, fract(k)), fade), f = n3(vRest * 700.) * .5 + n3(vRest * 1700.) * .5, fl = smoothstep(.46, .74, n3(vRest * 620.) * .6 + n3(vRest * 1500.) * .4) * (.35 + .65 * y); diffuseColor.rgb *= mix(.78, 1.05, y) * mix(.82, 1.12, f); diffuseColor.rgb += (diffuseColor.rgb * .8 + .02) * vec3(1.10, 1., .86) * fl * .62; hb = y * .00024 + f * .00016; }
        else { float t = n3(vRest * 900.); diffuseColor.rgb *= mix(.94, 1.05, t); hb = t * .00006; }
        if (seam.x > .5 && vTint.g < .02) { float p = az / 6.2832 * seam.x + .5, d = abs(fract(p) - .5) * 6.2832 / seam.x * length(q.xz), thick = seam.x > 7. ? 1.8 : 1.2;      /* the sewn panels: a groove with a row of stitches on each side; on a cap all the way down to the edge */
          LINE(ink, d - .0035 * thick, .0004 * thick, seam.x > 7. ? 1. : .5 + .5 * smoothstep(.25, .35, abs(fract(w.y / .0034) - .5))); LINE(ink, d, .0009 * thick, seam.x > 7. ? 1. : .8); hb -= smoothstep(.006 * thick, 0., d) * .0006 * thick; }
        if (st < .5 && w.y >= 2. && w.y < 2.02) LINE(ink, w.y - 2.0068, .0005, .45 + .55 * smoothstep(.25, .35, abs(fract(w.x / .0034) - .5)));      /* a crown that starts at uv.y = 2 has a stitched hem */
        if (seam.y > .0 && (seam.z < .001 || w.y < min(seam.z, 1.))) { float d = abs(fract(w.y / seam.y) - .5) * seam.y; LINE(ink, d, .0005, (1. - vTint.g) * (.55 + .45 * smoothstep(.25, .35, abs(fract(w.x / .0034) - .5)))); }
        if (seam.z > 2.) { LINE(ink, w.y - seam.z, .0005, .45 + .55 * smoothstep(.25, .35, abs(fract(w.x / .0034) - .5)));      /* the plain bucket hat: a row under the seam of its top, and a seam over each ear (tint.g = .02 on it and 0 one column away) */
          if (vTint.g > .0005 && vTint.g < .03 && w.y < 3.) { float d = (1. - vTint.g / .0196) * .06545 * length(q.xz); LINE(ink, d, .0008, .8); LINE(ink, d - .0036, .00045, .5 + .5 * smoothstep(.25, .35, abs(fract(w.y / .0034) - .5))); hb -= smoothstep(.006, 0., d) * .0006; } }
        if (seam.y < .0001 && seam.z > .0) { float d = w.y - 1., k = d / seam.z, pk = peak * step(.0, d), row = abs(fract(k) - .5) * seam.z, on = pk * step(k, 5.) * step(.5, k) * (1. - smoothstep(.0014, .0032, fwidth(d)));   /* a peak: five rows of stitches along its edge, faded out where they would be thinner than the pixels */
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
        /* the beanie: broad ribs with deep grooves between them, on the turned-up edge (uv.y > 0) as wide as the ribs, on the crown narrower; two rows of stitches on every rib, small loops in the grooves, and a light line along the fold of the edge */
        float groove = 1.;
        if (st > 3.5) { float e = fwidth(w.x) + .0001, fade = clamp(1.5 - e * 2.6, 0., 1.), q = abs(fract(w.x) - .5) * 2., wide = mix(.30, .47, smoothstep(-.012, .002, w.y)), r = smoothstep(wide - .13 - e, wide + .13 + e, q);
          float row = w.y / .0040 + abs(fract(w.x * 2. + .5) - .5) * 2.6 * r, fy = clamp(1.4 - fwidth(row) * 2.2, 0., 1.), y = mix(.6, smoothstep(.5, .12, abs(fract(row) - .5)), fy), mid = smoothstep(.13 + e * 2., .0, 1. - q) * fade;
          groove = mix(.62, mix(.34, 1., r), fade); diffuseColor.rgb *= mix(mix(.86, .92, r), 1.03, y) * (1. - .20 * mid * r); hb = r * .0009 * fade + y * .00022 - mid * .0004;
          float ed = fwidth(w.y) + .0002; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25 + .035, .8 * smoothstep(.0011 + ed, .0011 - ed, abs(w.y))); }
        /* the inside of the cloth is darker, but not where it only just turns away: there a fold would get a dotted outline */
        float inside = gl_FrontFacing ? 0. : smoothstep(.1, .5, -dot(normalize(vNormal), normalize(vViewPosition)));
        /* deep in a fold the light has been thrown back from the cloth itself, so the shade there takes the cloth's own colour */
        { float ao = mix(.16, 1., smoothstep(.0, .95, vTint.r * groove * (1. - .55 * inside))); vec3 al = diffuseColor.rgb; diffuseColor.rgb *= max(vec3(ao), ((ao * (2.0404 * al - .3324) + (-4.7951 * al + .6417)) * ao + (2.7552 * al + .6903)) * ao); }`;
      nrm = `if (!gl_FrontFacing) { vec3 n = normalize(vNormal), v = normalize(vViewPosition); normal = normalize(mix(n - 2. * min(dot(n, v), 0.) * v, -n, inside)); }
      { float fd = clamp(1.25 - length(fwidth(vRest)) * 330., 0., 1.); normal = bumped(normal, -vViewPosition, hb * fd, 1.); }`;
      f = f.replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness - (abs(vTint.a - .25) < .1 ? .16 : abs(vTint.a - .75) < .1 ? .30 : 0.);");
    }
    if (kind === "plain") { col = "diffuseColor.rgb = mix(mix(diffuseColor.rgb, colB, vTint.g), colC, vTint.b); diffuseColor.rgb *= mix(.3, 1., vTint.r);"; f = f.replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(roughness, .16, vTint.g);"); }
    if (kind === "bag") { col = BAG_COL; nrm = BAG_NRM; head += BAG_HEAD; f = f.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + BAG_LIGHT).replace("#include <roughnessmap_fragment>", BAG_ROUGH).replace("#include <metalnessmap_fragment>", BAG_METAL); }
    if (kind === "leather") { col = LEATHER_COL; nrm = LEATHER_NRM; head += LEATHER_HEAD; f = f.replace("#include <roughnessmap_fragment>", LEATHER_ROUGH).replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + LEATHER_LIGHT).replace("#include <opaque_fragment>", LIFT("1.")); }
    if (kind === "frame") {
      /* tint on glasses, headphones and earrings: light, second colour, soft and dark (cushions, pads), metal. gloss > 1 = tortoiseshell with spots of colC */
      col = `if (gloss > 1.5) { float t = n3(vRest * vec3(150., 95., 150.)) * .65 + n3(vRest * vec3(330., 210., 330.)) * .35; diffuseColor.rgb = mix(diffuseColor.rgb, colC, smoothstep(.50, .72, t) * .85); }
        diffuseColor.rgb = mix(diffuseColor.rgb, colB, vTint.g); diffuseColor.rgb *= mix(1., .55, vTint.b) * mix(.35, 1., smoothstep(.0, .9, vTint.r));`; head += "uniform float gloss;\n";
      f = f.replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(mix(roughness, .24, vTint.a), .75, vTint.b);").replace("#include <metalnessmap_fragment>", "float metalnessFactor = vTint.a * .72;");
    }
    /* a lens is as clear as it is tinted, but what it mirrors is always seen; sunglasses are a little lighter at the bottom */
    if (kind === "lens") f = f.replace("#include <opaque_fragment>", "diffuseColor.a *= mix(.90, 1., vUvH.y); { float m_ = max(totalSpecular.r, max(totalSpecular.g, totalSpecular.b)); outgoingLight = totalDiffuse * diffuseColor.a + totalSpecular; diffuseColor.a = clamp(diffuseColor.a + m_, 0., 1.); outgoingLight /= max(diffuseColor.a, .001); }\n#include <opaque_fragment>");
    if (kind === "hair") {
      /* single hairs come from one small picture (strandPicture): lighter and darker hairs, the grooves between them, and which hairs catch the light first. So a lock looks combed and not moulded.
         uv = metres across the lock and along it, along.w = how near the edge of the lock (-1..1): there it is a little darker, most on the side (1) that lies under the next lock, so locks part from each other */
      head += "uniform float gloss; uniform sampler2D strand; varying vec4 vAlong; vec4 hs; vec3 hT; vec3 hTip; vec3 hDeep; float hAo;\n";
      col = `float hid = floor(vTint.a * 255. + .5); hs = texture2D(strand, vec2(vUvH.x / .064 + hid * .137, vUvH.y / .256 + hid * .311));
        float edge = vAlong.w > 0. ? vAlong.w * vAlong.w * vAlong.w * .46 : vAlong.w * vAlong.w * vAlong.w * vAlong.w * .20; hAo = vTint.r;
        { float k = .30 + (hs.r - .5) * .40 + (vTint.b - .5) * .30 + vTint.g * .20; vec3 deep = diffuseColor.rgb * .62; diffuseColor.rgb = k < .5 ? mix(deep, diffuseColor.rgb, clamp(k * 2., 0., 1.)) : mix(diffuseColor.rgb, colB, clamp(k * 2. - 1., 0., 1.)); }
        hTip = mix(diffuseColor.rgb, colB, .5); hDeep = diffuseColor.rgb * .30;   // it never gets darker than this, so the inside of long hair is a deep brown and not a black hole
        hAo *= mix(.45, 1., smoothstep(-.004, .034, vUvH.y)); diffuseColor.rgb *= mix(.66, 1., hs.a) * (1. - edge) * mix(vec3(.24, .22, .22), vec3(1.), smoothstep(.02, .95, hAo)); if (!gl_FrontFacing) diffuseColor.rgb *= .85;`;
      nrm = `hT = normalize(vAlong.xyz); hT = normalize(hT - normal * dot(hT, normal) + 1e-5); { vec3 hB = cross(hT, normal); normal = normalize(normal - hB * (hs.g - .5) * .30); }`;
      f = f.replace("#include <opaque_fragment>", "outgoingLight = max(outgoingLight, hDeep);\n" + LIFT("1.")).replace("#include <lights_physical_pars_fragment>", lights(c => c.replace(DIRECT, `vec3 irradiance = pow(saturate((dot(geometryNormal, directLight.direction) + .26) / 1.26), 1.35) * directLight.color;`).replace(SPEC, `
          float sh = (hs.b - .5) * .30; vec3 hH = normalize(directLight.direction + geometryViewDir), t1 = normalize(hT + geometryNormal * (sh - .07)), t2 = normalize(hT + geometryNormal * (sh + .15)); float a1 = dot(t1, hH), a2 = dot(t2, hH);
          float k1 = pow(sqrt(max(0., 1. - a1 * a1)), 26.), k2 = pow(sqrt(max(0., 1. - a2 * a2)), 7.), lit = smoothstep(-.12, .60, dot(geometryNormal, directLight.direction)) * smoothstep(.15, .95, hAo) * hs.a;
          reflectedLight.directSpecular += gloss * lit * directLight.color * (k1 * .085 * (.1 + 1.6 * hs.r) * (vec3(.36, .335, .32) + hTip) + k2 * .14 * (.4 + 1.2 * hs.r) * hTip);`)));
    }
    s.fragmentShader = f.replace("#include <common>", "#include <common>\n" + head).replace("#include <color_fragment>", "#include <color_fragment>\n" + col).replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + nrm);
    if (cloth) s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + SIDELIGHT).replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nif (hard > .5) { material.specularColor = vec3(.045); material.specularF90 = 1.; }\n#ifdef USE_SHEEN\n" + NAP + "\n#endif");
    const beside: Record<string, number> = {hat: .6, scarf: .6, shoe: .7};
    if (beside[kind]) s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + sidelight(beside[kind]));
    /* felt (fedora, cowboy hat, fez, beret) gets a velvety nap: a soft sheen in its own colour at the edges and no shine */
    if (kind === "hat") s.fragmentShader = s.fragmentShader.replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nif (vTint.a < .1) material.sheenColor *= .45; if (abs(vTint.a - .4) < .1) { material.sheenColor = (mix(vec3(dot(diffuseColor.rgb, vec3(.34))), diffuseColor.rgb, .35) * 1.1 + .06) * smoothstep(.05, .85, vTint.r); material.sheenRoughness = .32; material.roughness = 1.; material.specularColor *= .8; }")
      .replace("#include <opaque_fragment>", "if (abs(vTint.a - .4) < .1) { float rim = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.5); outgoingLight *= .94 + .06 * rim; outgoingLight += mix(vec3(dot(diffuseColor.rgb, vec3(.34))), diffuseColor.rgb, .6) * rim * .42 * smoothstep(.1, .9, vTint.r); }\n#include <opaque_fragment>");      /* the fuzz catches the light along the outline */
    if (kind === "hair") s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= .55 * vTint.r * gloss;");
    if (kind === "scarf") s.fragmentShader = s.fragmentShader.replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.sheenColor *= smoothstep(.15, .9, vTint.r);").replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= smoothstep(.1, .9, vTint.r);");
    if (kind === "skin") s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", LIFT("bl")).replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= smoothstep(.1, .9, vTint.r) * (1. - vTint.a);")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nfloat drk = smoothstep(.0, .22, dot(diffuseColor.rgb, vec3(.34))); material.sheenColor *= drk * (1. - .85 * bz); material.specularColor *= mix(.25, 1., drk);");
  };
  m.customProgramCacheKey = () => "av3-" + kind + (cloth ? "-" + stuff : "") + (skirt ? "-skirt" : more ? "-" + sz : "");
  return m;
}
