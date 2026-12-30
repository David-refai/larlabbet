/* How the figure's surfaces look: skin that lets a little light through, hair with strands and a silky shine, and soft cloth.
   They are three.js' own physical materials with a few lines of the shader changed. */
import * as THREE from "three";
import {BAG_HEAD, BAG_COL, BAG_NRM, BAG_ROUGH, BAG_METAL, BAG_LIGHT} from "./bagshade";
import {SEWN as JACKETS} from "./sewn";
import {LEATHER_HEAD, LEATHER_COL, LEATHER_NRM, LEATHER_ROUGH, LEATHER_LIGHT} from "./leather";
import {LINING, VEIL, noVeil, through} from "./veil";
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
/* the same on the baggy trousers (trousers.py, slouch): their legs are wider and part lower, so the threads and the spots keep their size all the way down */
const PLACE_BAGGY = PLACE.replace("* .135, t = atan(X - .098", "* .165, t = atan(X - .098").replace(".098 + t * .080, b, smoothstep(.655, .735", ".141 + t * .108, b, smoothstep(.54, .68").replace(/wuv = vec2\(vRest\.y < \.72 .*?, vRest\.y\);/, "wuv = vec2(legU(), vRest.y);");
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
/* a coarse, dry weave that can be seen on the whole figure too: thick uneven yarns down and across, and the white threads from the inside that show between them */
const COARSE = `{ float a_ = n2(vec2(wuv.x / .0030, wuv.y / .0170)), b_ = n2(vec2(wuv.x / .0130, wuv.y / .0032) + 9.), w_ = clamp((a_ * .62 + b_ * .38 - .5) * 1.7 + .5, 0., 1.), k_ = (wuv.x + wuv.y * .62) / .0050, d_ = sin(k_ * 6.2832 + n2(wuv * 70.) * 1.4) * clamp(1.6 - fwidth(k_) * 3., 0., 1.), s_ = smoothstep(.60, .86, n2(wuv / vec2(.0021, .0030) + 31.)) * clamp(1.6 - px / .0032 * 1.1, 0., 1.);
  diffuseColor.rgb *= 1. + (w_ - .5) * .50 * clamp(1.6 - px / .0060 * 1.1, 0., 1.) + .085 * d_; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.45 + .045, s_ * .42); hb += w_ * .00042 + d_ * .00010 + s_ * .00012; }`;
/* a worn hem: the edge that lies over the shoe is rubbed pale, with its threads laid bare */
const RUBBED = `{ float hm = vUvH.x * .06, at_ = on * smoothstep(-.045, .02, F), n_ = n2(vec2(wuv.x * 55., hm * 90.)) * .6 + n2(vec2(wuv.x * 160., hm * 420.) + 3.) * .4, k = at_ * smoothstep(.052 * (.45 + .9 * n2(vec2(wuv.x * 26., 5.))), .002, hm) * smoothstep(.22, .62, n_) * step(H, .3); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25 + vec3(.150, .148, .140) * (1. - diffuseColor.rgb), k * .85); hb += k * .0002; }`;
/* what is sewn on the front of the baggy ones, low enough to be seen under a top, where trousers.py has its raised edges: dq = metres from the mouth of the pocket (more than 0 on the front of the trousers), fq = where the pocket is, fl = where the fly is. The fly lies flat, cloth on cloth, with a stitched curve at its foot, and one seam goes on down to where the legs part */
const FRONT = (mouth: string, crotch: string) => `float dq_ = ${mouth}, fq = on * step(rnd, .2075) * step(.655, H) * step(-.03, F), fx = vRest.x, fl = on * step(0., F) * step(.622, H);
      { float in_ = fq * step(dq_, .0008); diffuseColor.rgb *= 1. - in_ * mix(.30, .78, smoothstep(-.013, -.0008, dq_)); hb -= in_ * smoothstep(-.004, -.0005, dq_) * .0010; LINE(st, dq_ - .0042, .0006, fq * dash); LINE(st, dq_ - .0092, .0006, fq * dash); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + .055, fq * step(.0008, dq_) * smoothstep(.0036, .0010, dq_) * (.5 + .5 * n2(vec2(rnd * 260., H * 260.))));
        float dj = H > .655 ? fx - .030 : (length(vec2(fx / .030, (H - .655) / .033)) - 1.) * .030, r_ = fl * step(0., fx); LINE(st, dj, .0006, r_ * dash); LINE(st, dj + .0048, .0006, r_ * dash); LINE(st, fx - .0040, .0006, r_ * step(.640, H) * dash); LINE(ink, dj - .0016, .0006, r_ * .6);
        LINE(ink, fx + .0008, .0012, fl); LINE(ink, fx, .0008, on * step(${crotch}, H) * step(H, .703)); LINE(st, fx - .0036, .0006, on * step(${crotch}, H) * step(H, .622) * step(0., F) * dash); diffuseColor.rgb *= 1. - .30 * fl * smoothstep(-.012, -.001, fx) * step(fx, 0.); }`;
/* the leopard ones have only the two slanting pockets and a seam down the middle */
const LOWPOCKET = `{ float X = abs(vRest.x), H = vRest.y, F = vRest.z, rnd = atan(X, F + .025) * .135, dq_ = -((rnd - .082) * .6101 + (H - .755) * .7923), fq = step(rnd, .2075) * step(.655, H) * step(-.03, F), ink = 0., in_ = fq * step(dq_, .0008); diffuseColor.rgb *= 1. - in_ * mix(.42, .88, smoothstep(-.020, -.0008, dq_)); LINE(ink, dq_ - .0066, .0008, fq); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25 + .035, fq * step(.0008, dq_) * smoothstep(.0050, .0015, dq_)); LINE(ink, vRest.x, .0009, step(.507, H)); diffuseColor.rgb *= 1. - .45 * ink; hb -= ink * .0006; }`;
JEANS_MORE[8] = /* worn out, after David's photo of the grey baggy ones: the cloth over the knee is rubbed pale, its white threads lie bare, and it has given way in a few ragged places, each leg in its own way. Only knee and shin, and no skin: it is dark under the threads. The pocket's lining shows as a pale lip under its mouth, and the fly is closed with bars of stitches */
  COARSE + FRONT("-((rnd - .082) * .6101 + (H - .755) * .7923)", ".552") + `{ float lip = fq * smoothstep(.0145, .0120, dq_) * step(.0010, dq_) * smoothstep(.098, .118, rnd) * smoothstep(.2070, .1930, rnd); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .27, .265) * (.80 + .4 * n2(vec2(rnd * 300., H * 300.))), lip * .75);
      float w1 = fl * smoothstep(.0034, .0010, abs(fx - .0018)) * (.45 + .55 * n2(vec2(H * 160., 3.))), bar = fl * step(.004, fx) * step(fx, .025) * step(.640, H) * smoothstep(.0012, .0004, abs(fract(H / .021) - .5) * .021); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .36, .35), max(w1 * .8, bar * .45)); }
    { float hip = smoothstep(-.06, .01, F) * on, soft_ = n2(vec2(X * 26., H * 15.) + sx * 7.) * .6 + n2(vec2(X * 70., H * 44.) + sx * 3.) * .4, pan = hip * exp(-pow((X - .112) / .062, 2.)) * smoothstep(.700, .640, H) * smoothstep(.16, .30, H) * smoothstep(.22, .66, soft_); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.42, 1.38, 1.30) + .020, pan * .50); float sh_ = smoothstep(-.02, .05, F) * on * exp(-pow((H - .125) / .040, 2.)) * smoothstep(.10, .60, soft_) * exp(-pow((X - .140) / .060, 2.)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.45 + .030, sh_ * .60);
      float cx_ = sx < 0. ? .128 - (.700 - H) * .10 : .100 + (.700 - H) * .16, cr = hip * exp(-pow((X - cx_ - .004 * sin(H * 70.)) / .0042, 2.)) * smoothstep(.505, .54, H) * smoothstep(.675, .63, H); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.4 + .06, cr * .55); }
    { float px = atan(X - .115, F + .045) * .105, wd = length(fwidth(vRest)), fr_ = on * step(-.02, F + .03), far_ = clamp(1.5 - wd * 500., .35, 1.);
      float big = length(vec2((px - .004 * sx) / .056, (H - .470 - .006 * sx) / .092)) + (n2(vec2(px * 60., H * 42.) + sx * 5.) - .5) * .9, low_ = length(vec2((px + .014 * sx) / .034, (H - .335) / .034)) + (n2(vec2(px * 80., H * 60.) + sx * 8.) - .5) * 1., rub = max(smoothstep(1.2, .30, big), .6 * smoothstep(1.1, .4, low_)) * fr_;
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(dot(diffuseColor.rgb, vec3(.33, .45, .22))), diffuseColor.rgb, .60) * 1.45 + .095, rub * (.50 + .45 * n2(vec2(px * 120., H * 70.))));
      float th_ = smoothstep(.52, .72, n2(vec2(px * 75. + sx * 9., H * 1350.))) * smoothstep(.42, .66, n2(vec2(px * 55., H * 80.) + 11. * sx)) * smoothstep(.15, .6, rub); diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(.60, .61, .60), .72), th_ * .75 * far_); hb += th_ * .0003;
      for (int i = 0; i < 4; i++) { float n = float(i); vec4 h = i == 0 ? vec4(.002, .455, .036, .0105) : i == 1 ? vec4(-.009, .488, .024, .0058) : i == 2 ? vec4(.013, .427, .019, .0046) : vec4(.006, .512, .013, .0030); h.x *= sx; h.y += sx > 0. ? 0. : i == 1 ? -.004 : .007;
        float x = px - h.x, y = H - h.y + .0030 * sin(x * 70. + n * 2. + sx), op = h.w * sqrt(max(0., 1. - pow(x / h.z, 2.))) * (.45 + 1.1 * n2(vec2(x * 130., n * 7. + sx))) - .0006, e = abs(y) - op, hole = smoothstep(wd * .8, -wd * .8, e) * fr_ * step(abs(x), h.z);
        float row = floor(y / .0025), hr = h21(vec2(row + 40., n * 3. + sx + 5.)), ty = abs(fract(y / .0025 + (n2(vec2(x * 70., row + n * 9.)) - .5) * .9) - .5) * .0025, thr = step(.20, hr) * smoothstep(.00066 + wd * .5, .00066 - wd * .3, ty) * smoothstep(1., .8, abs(x / h.z) * .7 + (hr - .5) * .5);
        vec3 in_ = bare * mix(.16, .34, smoothstep(.0, .0060, -e - max(y, 0.) * .5)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(in_, vec3(.40, .40, .39), thr), hole); hb = mix(hb, thr * .0007 - .0012, hole);
        float ln = .0030 + .0110 * n2(vec2(x * 240., sign(y) * 7. + n)), fz = n2(vec2(x * 800., y * 70. + n)), fringe = smoothstep(ln, ln * .2, abs(e + .0010)) * smoothstep(.46, .66, fz) * smoothstep(h.z * 1.15, h.z * .85, abs(x)) * fr_ * (1. - .5 * hole); diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(.62, .63, .62), .75), fringe * .70); hb += fringe * .0004; } }` + RUBBED;
JEANS_MORE[9] = /* washed for the look, after David's photo of the dark ones: a dark petrol cloth, each thigh faded in one long pale patch down past the knee, and small worn slits on the outside of the thighs. They are scuffs in the cloth, never through it: threads lie over a darker ground, and no skin shows. Down the front runs a metal zip beside the worn edge of the fly, and the pocket bags have gone pale */ COARSE + FRONT("(length(vec2((.215 - rnd) / .135, (.790 - H) / .122)) - 1.) * .126", ".577") +
  `{ float zk = H / .0052, zf = clamp(1.6 - fwidth(zk) * 1.6, 0., 1.), zt = mix(.45, smoothstep(.32, .20, abs(fract(zk) - .5)), zf), zw = fl * step(.630, H), ta = zw * smoothstep(.0074, .0066, abs(fx + .0046)) , te = zw * smoothstep(.0030, .0022, abs(fx + .0044)); diffuseColor.rgb = mix(diffuseColor.rgb, bare * .30, ta * .8); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .42, .40), te * zt); hb += te * zt * .0010;
      float we = fl * smoothstep(.0075, .0010, fx) * step(0., fx) * smoothstep(.30, .62, n2(vec2(fx * 500., H * 120.)) * .5 + n2(vec2(H * 45., 2.)) * .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .35, .34), we * .75);
      float bag = fq * step(.0045, dq_ * -1.) * (.62 + .38 * n2(vec2(rnd * 120. + H * 60., H * 26.) + sx * 4.)) * (sx < 0. ? 1. : .35); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .22, .225) * (.75 + .5 * n2(vec2(rnd * 190., H * 90.))), bag * .75); }
    { float px = atan(X - .115, F + .045) * .105, wd = length(fwidth(vRest)), fr_ = on * smoothstep(-.115, .0, F), n_ = n2(vec2(px * 34., H * 7.) + sx * 5.) - .5, m_ = n2(vec2(px * 95., H * 9.) + sx * 11.) - .5;
      float fade = exp(-pow((px - .008 + n_ * .034) / .047, 2.)) * smoothstep(.165 + n_ * .07, .38, H) * smoothstep(.650, .50, H + n_ * .05) * fr_, streak = exp(-pow((px - .058) / .015, 2.)) * smoothstep(.19, .34, H) * smoothstep(.58, .44, H) * fr_; fade = clamp(fade * (1. + m_ * .5) + streak * .55, 0., 1.);
      diffuseColor.rgb *= 1. - .22 * on * (1. - fade) * smoothstep(.045, .085, abs(px)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25 + vec3(.092, .110, .098) * (1. - diffuseColor.rgb), fade * .85);
      for (int i = 0; i < 5; i++) { float n = float(i); vec4 h = i == 0 ? vec4(.056, .529, .021, -1.) : i == 1 ? vec4(.053, .515, .018, -1.) : i == 2 ? vec4(.038, .514, .030, 1.) : i == 3 ? vec4(.041, .501, .026, 1.) : vec4(.047, .355, .018, 1.); if (h.w * sx < 0.) continue;
        float x = px - h.x, y = H - h.y + .0022 * sin(x * 90. + n * 3.), op = .0046 * sqrt(max(0., 1. - pow(x / h.z, 2.))) * (.5 + n2(vec2(x * 160., n * 7.))), e = abs(y) - op, slit = smoothstep(wd * .8, -wd * .8, e) * step(abs(x), h.z) * fr_;
        float pale = smoothstep(.0105, .0, e) * smoothstep(h.z * 1.5, h.z * .7, abs(x)) * fr_; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.2 + .10 * (1. - diffuseColor.rgb), pale * .6); diffuseColor.rgb = mix(diffuseColor.rgb, bare * .26, slit); hb -= slit * .0008;
        float thr = smoothstep(.40, .70, n2(vec2(x * 45. + n * 9., H * 1250.))) * smoothstep(.0085, .0015, abs(y)) * smoothstep(h.z * 1.35, h.z * .8, abs(x)) * fr_; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.46, .47, .45), thr * .75); hb += thr * .0004; } }` + RUBBED;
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
export type Uniforms = Record<string, THREE.IUniform>; type U = Uniforms;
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
const HANDS = `
/* the lines of the hands (tools/avatar/hands.py, joints in rig.py JOINTS, here as the figure stands at rest: x, height, forwards): soft, shallow folds on the palm side of each
   joint and where the fingers grow out of the palm, fading out before the sides, and the thumb's (David's reference: they hardly show; form and shade do the work).
   Returns the height (m, for the bump) and how dark the line is */
const vec3 HJ[16] = vec3[16](vec3(0.3580, 0.7651, 0.0493), vec3(0.3561, 0.7276, 0.0510), vec3(0.3475, 0.7061, 0.0494), vec3(0.3419, 0.6876, 0.0481), vec3(0.3619, 0.7656, 0.0286), vec3(0.3602, 0.7253, 0.0258), vec3(0.3513, 0.7002, 0.0226), vec3(0.3448, 0.6803, 0.0191), vec3(0.3591, 0.7716, 0.0085), vec3(0.3605, 0.7344, -0.0011), vec3(0.3544, 0.7112, -0.0071), vec3(0.3505, 0.6928, -0.0128), vec3(0.3606, 0.7813, -0.0099), vec3(0.3544, 0.7506, -0.0214), vec3(0.3493, 0.7332, -0.0266), vec3(0.3469, 0.7193, -0.0308));
const vec3 TJ[3] = vec3[3](vec3(0.3341, 0.7894, 0.0668), vec3(0.3286, 0.7677, 0.0793), vec3(0.3239, 0.7466, 0.0930));
/* the nails of the hand, drawn per pixel so they are sharp from close up too (David 2026-12-27 13:10, his reference: natural, short, a pale edge at the tip). half the width and half the length (m) of each,
   index to little finger, then the thumb. The thumb's looks away from the back of the hand (ROLL in tools/avatar/hands.py) */
const vec2 NAILS[5] = vec2[5](vec2(.0074, .0068), vec2(.0076, .0071), vec2(.0073, .0068), vec2(.0062, .0056), vec2(.0100, .0103));
const float RN[5] = float[5](.0094, .0097, .0092, .0078, .0104);                                        /* half the finger's width at the nail: across a nail is measured by angle, so that its sides don't run together over the round end */
/* x = how far inside the nail's edge (m, below 0 outside), y = how far from its free edge (m), z = across it, -1 to 1 */
vec3 nailAt(vec3 p, float k) {   // k = how far the thumb is folded over the fingers: its nail then turns up a little, to the upper edge of the thumb (his red lines of 2026-12-27 14:07)
 
  p.x = abs(p.x); vec3 o = vec3(-1., 1., 0.); if (p.x < .29 || p.y > .80) return o;
  for (int f = 0; f < 5; f++) { vec3 a = f < 4 ? HJ[f * 4 + 2] : TJ[1], b = f < 4 ? HJ[f * 4 + 3] : TJ[2], d = normalize(b - a), r = p - b; float t = dot(r, d); if (t < -.030 || t > .004) continue;
    vec3 rp = r - t * d; if (dot(rp, rp) > .00025) continue; vec3 bk = normalize(vec3(1., 0., 0.) - d * d.x), sd = cross(d, bk); if (f == 4) { float s = sign(sd.z), ro = .7854 - .26 * k; vec3 k = bk * cos(ro) + sd * s * sin(ro); sd = sd * cos(ro) - bk * s * sin(ro); bk = k; }
    if (dot(rp, bk) < .001) continue; vec2 h = NAILS[f], q = vec2(atan(dot(rp, sd), dot(rp, bk)) * RN[f], t + h.y + (f < 4 ? .0009 : .0010)); float x = q.x / h.x; q.y += .0011 * x * x * sign(q.y);
    float c = q.y > 0. ? h.x * .42 : h.x * .66; vec2 e = abs(q) - h + c; float g = c - length(max(e, 0.)) - min(max(e.x, e.y), 0.); if (g > o.x) o = vec3(g, h.y - q.y, x); }
  return o;
}
float hln(float t, float w) { return exp(-t * t / (w * w)); }
/* which fingers are folded, index to little, 0 to 1. F.x = the thumb folded, F.y = how closed the fist is (the weights of the corrective shapes): ring and little are in every sign with a folded thumb, the middle one from pointing on, the index finger only in the fist */
uniform float bend[10]; vec4 curl_ = vec4(0.);                         // how far each finger is bent at its middle joint and the thumb before its nail, 0 to 1: index to little, thumb, of the left and then the right hand (figure.ts fistOn). curl_ = the four of the hand this point is on
vec4 foldedOf(vec2 F) { float in_ = max(F.x, F.y); return vec4(smoothstep(.85, 1., F.y), in_ * smoothstep(.55, .90, curl_.y), vec2(in_)); }
/* the lines of a thumb folded over the fingers (k = how far, from the corrective shape thumbL/thumbR; shut = how closed the fist is: the fingertips then lie over the palm, and the second line shows less): the fold under its joint before the nail, and the one round the muscle at its root, which runs from
   where the thumb leaves the palm down into it (David's red lines of 2026-12-27 14:07). A narrow line in a wide, soft shade: x = how dark, y = the line for the bump */
const vec3 ROOT[8] = vec3[8](vec3(.7908, .0772, .5), vec3(.7919, .0500, .9), vec3(.7960, .0403, 1.), vec3(.8035, .0360, 1.), vec3(.8090, .0347, .85), vec3(.8130, .0368, .45), vec3(.8163, .0450, .15), vec3(.8215, .0584, 0.));   // height, forwards, how strong
vec2 foldLines(vec3 p, float k, float shut) {
  p.x = abs(p.x); if (k < .01 || p.x < .29 || p.y > .83 || p.y < .74) return vec2(0.);
  vec3 d = normalize(TJ[2] - TJ[0]), r = p - TJ[1]; float t = dot(r, d); r -= t * d; vec3 bk = normalize(vec3(1., 0., 0.) - d * d.x), sd = cross(d, bk), pad = -normalize(bk + sd * sign(sd.z)); float on = smoothstep(.15, .75, dot(r, pad) / max(length(r), 1e-5)) * step(length(r), .017);
  float a = hln(t, .0016) * on, b = hln(t, .0038) * on, near = 1., s = 0.;
  for (int i = 0; i < 7; i++) { vec2 e = ROOT[i + 1].xy - ROOT[i].xy, q = p.yz - ROOT[i].xy; float u = clamp(dot(q, e) / dot(e, e), 0., 1.), l = length(q - u * e); if (l < near) { near = l; s = mix(ROOT[i].z, ROOT[i + 1].z, u); } }
  s *= (1. - .75 * smoothstep(.75, 1., shut)) * smoothstep(.350, .340, p.x); a = max(a, hln(near, .0016) * s); b = max(b, hln(near, .0046) * s); return vec2(a * .30 + b * .50, a * .8) * k;
}
/* the shade a thumb throws on the fingers and the palm it lies over, in every pose: the nearer, the darker. thumbs = where its three joints are in the world, left and right (figure.ts fistOn), P and N = the place and the normal, seen from the camera */
uniform vec3 thumbs[6];
float overlaid(vec3 p, vec3 P, vec3 N) {
  int s = p.x > 0. ? 0 : 3; p.x = abs(p.x); if (p.x < .29 || p.y > .86 || dot(thumbs[s], thumbs[s]) < 1e-6) return 0.; float own = 1., o = 0.;
  for (int k = 0; k < 2; k++) { vec3 a = TJ[k], e = TJ[k + 1] - a, r = p - a; own = min(own, length(r - e * clamp(dot(r, e) / dot(e, e), 0., 1.)));
    vec3 A = (viewMatrix * vec4(thumbs[s + k], 1.)).xyz, E = (viewMatrix * vec4(thumbs[s + k + 1], 1.)).xyz - A, R = P - A, v = E * clamp(dot(R, E) / dot(E, E), 0., 1.) - R; float d = length(v); o = max(o, smoothstep(-.5, .9, dot(N, v) / d) * exp(-max(d - .0090, 0.) * 130.)); }
  return o * smoothstep(.019, .030, own);
}
/* and the shade the fingers throw into the palm as they close over it, so that its depth is there halfway too and not only in the fist (David 2026-12-27 21:17). ends = the middle joint and the tip of each finger in the world,
   index to little, left and then right (figure.ts fistOn). The light comes from above, so the shade lies a little below the finger */
uniform vec3 ends[16];
float closing(vec3 p, vec3 P, vec3 N) {
  int s = p.x > 0. ? 0 : 8; p.x = abs(p.x); if (p.x < .29 || p.y > .87 || p.y < .76 || dot(ends[s], ends[s]) < 1e-6) return 0.; float o = 1.; vec3 at = P + (viewMatrix * vec4(0., .0060, 0., 0.)).xyz;
  for (int f = 0; f < 4; f++) { vec3 A = (viewMatrix * vec4(ends[s + f * 2], 1.)).xyz, E = (viewMatrix * vec4(ends[s + f * 2 + 1], 1.)).xyz - A, R = at - A, v = E * clamp(dot(R, E) / dot(E, E), 0., 1.) - R; float d = length(v);
    o *= 1. - .70 * smoothstep(.10, .55, curl_[f]) * smoothstep(-.55, .85, dot(N, v) / max(d, .016) + smoothstep(.016, 0., d)) * exp(-max(d - .0100, 0.) * 40.); }
  return (1. - o) * smoothstep(.762, .776, p.y) * smoothstep(.358, .350, p.x);
}
/* the depth between two folded fingers that lie against each other (David 2026-12-27 14:24: close together, but keep the depth between them): the side of each that faces the next one is darker.
   F tells which fingers are folded (foldedOf): a pair counts when both are */
float between(vec3 p, vec2 F) {
  p.x = abs(p.x); if (p.x < .29 || p.y > .778) return 0.; float near = .013, o = 0.; vec3 on = foldedOf(F).xyw;
  for (int f = 0; f < 4; f++) for (int k = 0; k < 3; k++) { vec3 a = HJ[f * 4 + k], e = HJ[f * 4 + k + 1] - a, r = p - a; r -= e * clamp(dot(r, e) / dot(e, e), 0., 1.); float l = length(r); if (l > near) continue; near = l;
    vec3 d = normalize(e); float s = dot(r, normalize(vec3(0., 0., 1.) - d * d.z)) / max(l, 1e-5); o = smoothstep(.80, .99, abs(s)) * (s < 0. ? (f < 3 ? on[f] : 0.) : (f > 0 ? on[f - 1] : 0.)); }
  /* and the skin between two knuckles, at the bottom of the fold, or it lies there as a light spot */
  const vec3 WEB[3] = vec3[3](vec3(.3650, .7560, .0390), vec3(.3650, .7592, .0172), vec3(.3622, .7645, -.0027)); for (int f = 0; f < 3; f++) { vec3 r = p - WEB[f]; o = max(o, on[f] * .85 * exp(-dot(r, r) / .000014)); }
  return o;
}
/* the palm where the ends of the folded fingers press into it is darker, so that they lie in the hand and not on it (David 2026-12-27 14:36 and 16:14: the depth of the palm and the pressing). REST = the palm just below
   each nail, height and forwards, index to little finger: beside a pointing finger and in the peace sign (the first four), and in the fist. x = a wide, soft shade, y = the narrow one right at the fingertips */
const vec2 REST[8] = vec2[8](vec2(.7955, .0455), vec2(.7975, .0280), vec2(.7985, .0085), vec2(.8015, -.0105), vec2(.8008, .0462), vec2(.7992, .0275), vec2(.7990, .0080), vec2(.8030, -.0105));
vec2 under(vec3 p, vec2 F) {
  p.x = abs(p.x); if (p.x < .29 || p.x > .356 || p.y < .755 || p.y > .835) return vec2(0.); vec4 on = foldedOf(F); vec2 o = vec2(1.); float fist = smoothstep(.6, 1., F.y);
  vec2 a = mix(REST[0], REST[4], fist), z = mix(REST[3], REST[7], fist); float h = p.z > a.y ? a.x : z.x, k = p.z > a.y ? on.x * exp(-(p.z - a.y) * (p.z - a.y) / mix(.000200, .000050, smoothstep(-.010, 0., p.y - a.x))) : on.w * exp(-(p.z - z.y) * (p.z - z.y) / .000050);
  for (int f = 0; f < 3; f++) { vec2 u = mix(REST[f], REST[f + 4], fist), v = mix(REST[f + 1], REST[f + 5], fist); if (p.z <= u.y && p.z > v.y) { float t = (u.y - p.z) / (u.y - v.y); h = mix(u.x, v.x, t); k = mix(on[f], on[f + 1], t) * (.85 + .15 * cos(t * 6.28319)); } }      // one shade along all the fingertips, a little lighter between two
  float d = max(p.y - h, 0.); o = 1. - k * vec2(exp(-d * d / .000110), exp(-d * d / .000026)) * smoothstep(-.045, -.035, p.y - h);
  return (1. - o) * smoothstep(.356, .347, p.x) * smoothstep(.755, .762, p.y);                  // and all of the palm that lies inside the closed fingers
}
/* the ends of the fingers that go into the palm: x = darker and darker from the last joint to the tip, and on the side of the fingers that is turned into the hand; y = the light on the back of the two joints that stand up (David 2026-12-27 16:14) */
vec2 tucked(vec3 p, vec2 F) {
  p.x = abs(p.x); if (p.x < .29 || p.y > .785) return vec2(0.); vec4 on = foldedOf(F); on *= mix(.55, 1., smoothstep(.6, 1., F.y)); vec2 o = vec2(0.); float near = .014;
  for (int f = 0; f < 4; f++) for (int k = 0; k < 3; k++) { vec3 a = HJ[f * 4 + k], e = HJ[f * 4 + k + 1] - a, r = p - a; float t = dot(r, e) / dot(e, e), l = length(r - e * clamp(t, 0., 1.)); if (l > near) continue; near = l;
    vec3 d = normalize(e), q = r - d * dot(r, d); float s = t * length(e), z = length(e) - s, back = dot(q, normalize(vec3(1., 0., 0.) - d * d.x)) / max(length(q), 1e-5), in_ = smoothstep(.25, .85, -back) * (k == 0 ? smoothstep(-.1, .3, t) : 1.); back = smoothstep(.45, .95, back);
    float up = k == 0 ? exp(-z * z / .000030) : k == 1 ? max(exp(-s * s / .000030), exp(-z * z / .000012)) : exp(-s * s / .000012); o = on[f] * vec2(max(k == 2 ? smoothstep(.05, .95, t) : 0., in_ * 1.3), back * up); }
  return o;
}
/* the open palm (David's lines and words of 2026-12-27 14:53: bends that show its depth, in different shades): the line under the fingers, the two that run from beside the thumb down round its muscle, and the one at the wrist,
   each thin in a soft shade. The pads are lighter and the valley between them darker, at the same places as PADS and VALLEY in tools/avatar/hands.py. x = how dark a line is, y = the shade round it and in the valley, z = the light on the pads */
const vec3 PALM[24] = vec3[24](vec3(.7890, -.0170, 0.), vec3(.7886, -.0114, .8), vec3(.7877, .0003, 1.), vec3(.7835, .0133, 1.), vec3(.7765, .0286, .6), vec3(.7710, .0350, 0.),
  vec3(.7735, .0610, .5), vec3(.7762, .0514, 1.), vec3(.7820, .0421, 1.), vec3(.7923, .0326, .9), vec3(.7997, .0229, .6), vec3(.8045, .0150, 0.),
  vec3(.7775, .0505, .3), vec3(.7819, .0470, .7), vec3(.7882, .0425, .9), vec3(.7997, .0350, .9), vec3(.8110, .0322, .7), vec3(.8235, .0325, 0.),
  vec3(.8205, .0000, 0.), vec3(.8222, .0070, .5), vec3(.8222, .0125, .7), vec3(.8228, .0237, .7), vec3(.8275, .0340, .6), vec3(.8377, .0452, 0.));   // height, forwards, how strong
float pad(vec2 q, float a, float b, float w) { q -= vec2(a, b); return exp(-dot(q, q) / (w * w)); }
vec3 palmOf(vec3 p, vec2 F) {
  p.x = abs(p.x); if (p.x < .29 || p.x > .354 || p.y < .755 || p.y > .845) return vec3(0.); vec2 q = p.yz; float a = 0., b = 0.;
  for (int l = 0; l < 4; l++) { float near = 1., s = 0.; for (int i = 0; i < 5; i++) { vec3 u = PALM[l * 6 + i], v = PALM[l * 6 + i + 1]; vec2 e = v.xy - u.xy, r = q - u.xy; float t = clamp(dot(r, e) / dot(e, e), 0., 1.), d = length(r - t * e); if (d < near) { near = d; s = mix(u.z, v.z, t); } }
    a = max(a, hln(near, .0013) * s * mix(.55, 1.1, n3(p * 240.))); b = max(b, hln(near, .0050) * s); }
  vec2 e = vec2(.018, -.0058), r = q - vec2(.788, .034); float t = clamp(dot(r, e) / dot(e, e), 0., 1.), valley = hln(length(r - t * e), .0095);
  float up = max(max(pad(q, .803, .053, .0130), pad(q, .806, -.002, .0125)), max(max(pad(q, .771, .046, .0070), pad(q, .769, .027, .0065)), max(pad(q, .7705, .008, .0065), pad(q, .776, -.006, .0060))));
  /* the hollow in the middle (BOWL in hands.py), which deepens as the fingers close and the hand cups */
  vec2 bo = (q - vec2(.7950, .0300)) / vec2(.0175, .0165); float cup = dot(curl_, vec4(.25)), bowl = exp(-dot(bo, bo));
  float shut = max(F.x, F.y), fade = 1. - .75 * shut;                       // the lines go away in a closed hand, the pads and the valley stay: they show how deep the palm is
  return vec3(a * .72 * fade, b * .60 * fade + valley * mix(.50, 1.05, max(shut, cup)) + bowl * mix(.44, .76, cup), up * mix(1., 1.6, max(shut, cup))) * smoothstep(.354, .347, p.x);
}
/* THE SKIN OF THE HAND (David 2026-12-27 19:45: look again at the lines of the joints, the light and the shade, and give the parts different colours, so that one feels skin and joints). What his reference has: on the back of each joint a few fine,
   bent folds in a redder patch, on the palm side one or two thin lines in a soft shade, redder fingertips and knuckles, lighter skin between the joints, and a fine grain. Each point goes with the finger nearest to it.
   dark = how dark the skin is, 0 to 1. Returns the colour to multiply with, and the height (m) for the bump */
float open_ = 1.;                         // how much of the sheen is left: hardly any inside a fold, or a light spot lies there
vec4 skinOf(vec3 p, vec2 F, float px, float dark) {
  int h = p.x > 0. ? 0 : 1; p.x = abs(p.x); if (p.x < .28 || p.y > .885) return vec4(1., 1., 1., 0.); float all_ = smoothstep(.885, .840, p.y), near = 1., red = 0., light = 0., shade = 0., side = 0., soft_ = 0., light2 = 0., pale = 0., lift = 0.; int n = 4;
  for (int f = 0; f < 5; f++) for (int k = 0; k < (f < 4 ? 3 : 2); k++) { vec3 a = f < 4 ? HJ[f * 4 + k] : TJ[k], e = (f < 4 ? HJ[f * 4 + k + 1] : TJ[k + 1]) - a, r = p - a; r -= e * clamp(dot(r, e) / dot(e, e), 0., 1.); float l = length(r); if (l < near) { near = l; n = f; vec3 d = normalize(e), bk = normalize(vec3(1., 0., 0.) - d * d.x), sd = cross(d, bk); if (f == 4) bk = normalize(bk + sd * sign(sd.z)); side = dot(r, bk) / max(l, 1e-5); } }
  float bent = bend[h * 5 + n], big = n == 4 ? 1.25 : n == 3 ? .85 : 1., finger = smoothstep(.0175, .0125, near), mid = 1.;
  for (int k = 0; k < 3; k++) { if (n == 4 && k == 2) break; vec3 a = n < 4 ? HJ[n * 4 + max(k - 1, 0)] : TJ[max(k - 1, 0)], j = n < 4 ? HJ[n * 4 + k] : TJ[k], b = n < 4 ? HJ[n * 4 + k + 1] : TJ[k + 1], d = normalize(b - a), r = p - j; float t = dot(r, d); r -= t * d; float rl = max(length(r), 1e-5);
    vec3 bk = normalize(vec3(1., 0., 0.) - d * d.x), sd = cross(d, bk); if (n == 4) { bk = normalize(bk + sd * sign(sd.z)); sd = cross(d, bk); }
    float cs = dot(r, bk) / rl, s = dot(r, sd) / rl, back = smoothstep(.05, .60, cs), palm = smoothstep(.10, -.45, cs), size = big * (k == 2 ? .74 : 1.), w = .0062 * size;
    if (k == 0) { if (n < 4) red += .85 * exp(-(t * t + rl * rl * s * s) / .000070) * smoothstep(.0, .5, cs); continue; }                  /* the knuckles; no line where a finger leaves the hand: it read as a step (David 21:37) */
    float up = 1. - bent, m = t + .0012 * size * s * s + (n3(p * 260. + float(n)) - .5) * .0012, g = exp(-t * t / (w * w));
    /* on the palm side the two folds of a straight finger lie nearer the hand than the joints and part it in three nearly equal pieces (measured in David's two sheets of 2026-12-27; CREASE in hands.py). As it bends they go to the joints */
    float to = n == 4 ? 0. : (k == 1 ? vec4(0., .0015, .0015, .0010) : vec4(.0035, .0045, .0045, .0045))[n] * up, tp = t + to; float mt = mix(t, tp, palm); mid *= 1. - exp(-mt * mt / (w * w * 2.2));
    /* stretched, the skin over a joint is loose: soft, uneven puckers, dark and light side by side. As the finger bends they are pulled smooth: the bone presses the blood away, so it is pale on top and red round it */
    vec3 dk = vec3(hln(m + .0027 * size, .00085 * size), hln(m + .0002, .0010 * size), hln(m - .0026 * size, .00080 * size)) * vec3(.65, 1., .55) * mix(.55, 1.1, n3(p * 190. + 5.)), v = vec3(hln(m + .0014 * size, .0009 * size), hln(m - .0013 * size, .0009 * size), 0.);
    float loose = finger * back * up * smoothstep(1., .35, abs(s)); soft_ += loose * (dk.x + dk.y + dk.z) * .62; light2 += loose * (v.x + v.y) * .55; lift += loose * (v.x + v.y - dk.x - dk.y - dk.z);
    float top = finger * back * bent, bone = exp(-pow(t + .0004, 2.) / (.0000190 * size)); pale += top * bone * (n == 4 ? .50 : k == 1 ? .95 : .80); red += top * .75 * exp(-pow(abs(t) - .0078 * size, 2.) / .0000120) + finger * (g * back * up * .70 + exp(-tp * tp / (w * w)) * palm * mix(.38, .9, bent));
    /* the palm side: a soft valley between two pads. The more the finger bends, the deeper the valley and the fuller the pads that are squeezed out beside it */
    float vale = finger * palm * hln(m + to, .0015 * size) * mix(.55, 1.1, n3(p * 230. + 11.)), pads = finger * palm * exp(-pow(abs(tp) - .0046 * size, 2.) / .0000085); soft_ += vale * mix(.78, 1.5, bent); light2 += pads * mix(.50, .9, bent); lift += pads * .5 - vale;
    /* and on the side of a bent finger the skin gathers: soft folds that run out from the inner corner of the joint like a fan, wider and weaker toward the back (David 2026-12-27 21:03: the folds inside the bent index finger) */
    if (n < 4 && bent > .01) { float deep = dot(r, bk) + .0098 * size, far = length(vec2(t, deep)), an = atan(t, max(deep, .0002)) + (n3(p * 240. + 2.) - .5) * .22, flank = finger * bent * smoothstep(.30, .75, abs(s)) * smoothstep(.0175, .0060, far) * (k == 1 ? 1.15 : .45); vec3 fa = vec3(hln(an + .70, .13), hln(an, .17), hln(an - .66, .13)); float fan = fa.x * .8 + fa.y + fa.z * .75;
      soft_ += flank * (1.25 * fan + .9 * hln(far, .0042)); light2 += flank * .8 * (hln(an + .36, .16) + hln(an - .34, .16)); red += flank * .6; lift += flank * (hln(an + .36, .16) + hln(an - .34, .16) - 1.4 * fan); }
    /* from joint to joint: the part of a bent finger that looks out of the fist is light just under its joint and grows darker and redder toward the next */
    if (k == 1 && n < 4) { float len = length(b - j), u = t / len; if (u > -.1 && u < 1.15) { light2 += top * .55 * exp(-pow(u - .30, 2.) / .040); shade += top * .85 * smoothstep(.38, 1.05, u); red += top * .45 * smoothstep(.45, 1.05, u) + finger * bent * .40 * smoothstep(.35, .85, abs(s)); } }
    if (k == 2) { shade += top * .60 * smoothstep(.0015, .0080, t); red += top * .22 * smoothstep(.0015, .0080, t); }
    if (k == 2 || n == 4) red += finger * .70 * smoothstep(.001, .024, t); }
  /* the same where the bent index finger leaves the hand, on the side of the thumb: the skin is squeezed into three folds that open like a fan from the inner corner up toward the knuckle (David's strokes of 2026-12-27 21:03) */
  float root = bend[h * 5] * smoothstep(.049, .055, p.z) * smoothstep(.0665, .0632, p.z); if (root > .01 && p.y > .755 && p.y < .80) { vec2 u = p.xy - vec2(.3385, .7815); float far = length(u), an = atan(u.y, u.x) + .10 * sin(far * 420.) + (n3(p * 230.) - .5) * .12, at = root * smoothstep(.0025, .0065, far) * smoothstep(.0235, .0140, far);
    float dk = hln(an + .80, .085) + hln(an + .40, .10) + .8 * hln(an - .02, .085), li = hln(an + .60, .10) + hln(an + .19, .10); soft_ += at * dk * 1.15 + root * .8 * hln(far, .0065); light2 += at * li * .9; red += at * .55; lift += at * (li - 1.5 * dk); }
  float tuck = n < 4 ? bent * finger * smoothstep(.15, -.25, side) : 0.; open_ -= .92 * tuck; shade += .35 * tuck;
  light = finger * mid;
  /* the palm: its pads are redder than the middle. The back of the hand: from each knuckle a soft ridge runs towards the wrist, lighter than the skin on both sides of it */
  float flat_ = 1. - finger, in_ = smoothstep(.351, .343, p.x), out_ = smoothstep(.350, .357, p.x), ridge = 0.; vec2 q = p.yz; red += flat_ * in_ * (.55 * pad(q, .806, .056, .0165) + .50 * pad(q, .809, -.006, .0150) + .45 * pad(q, .772, .036, .0120) + .45 * pad(q, .774, .002, .0120));
  for (int f = 0; f < 4; f++) { vec2 a = HJ[f * 4].yz + vec2(.004, 0.), e = vec2(.866, .014) - a, u = q - a; float t = dot(u, e) / dot(e, e); ridge = max(ridge, hln(length(u - e * clamp(t, 0., 1.)), .0034) * smoothstep(1., .25, t)); } ridge *= out_ * (1. - .4 * F.y); light += .75 * ridge; red += .28 * flat_ * out_ * (1. - ridge) * smoothstep(.835, .790, p.y);
  /* patches: no skin has one colour. Wide ones and small ones, and a fine grain close up */
  float close = clamp(1.25 - px * 2600., 0., 1.), patch_ = (n3(p * 74. + 7.) - .5) * .9 + (n3(p * 210.) - .5) * .6, grain = (n3(p * vec3(1500., 1100., 1500.)) - .5) * close, cell = close * pow(1. - abs(2. * n3(p * vec3(900., 1250., 900.) + 3.) - 1.), 3.);
  vec3 c = mix(vec3(1.), vec3(1.0, .760, .690), min(red, 1.)) * (1. + light * vec3(.045, .055, .050)) * (1. - min(shade, 1.) * vec3(.13, .24, .27)) * (1. - min(soft_, 1.6) * vec3(.12, .215, .235)) * (1. + min(light2, 1.) * vec3(.055, .080, .085)) * (1. + min(pale, 1.) * vec3(.045, .125, .150)) * (1. + patch_ * vec3(.045, .110, .120)) * (1. + grain * vec3(.07, .09, .09) - cell * vec3(.022, .032, .034));
  /* the darker the skin, the lighter and the rosier the palm side is beside the back */
  c *= mix(vec3(1.), vec3(1.42, 1.72, 1.90) + dark * dark * vec3(.50, .85, 1.00), dark * mix(in_, smoothstep(.25, -.50, side) * (1. - .85 * bent), finger));
  return vec4(mix(vec3(1.), c, all_), all_ * (clamp(lift, -1.4, 1.2) * .00016 - cell * .000035 + ridge * .00030));
}
`;
/* THE ARM. The upper arm and the forearm are two straight tubes, each with its own joint (`low` and `fore`, moves/twist.ts), and here they are fitted together at the elbow like the two sides of a picture frame: they meet in
   the plane between them. On the inside every point is pushed along its own tube as far as the other tube needs, less and less up to REACH metres from the elbow, and on the outside they are drawn out to the corner. So nothing
   goes through anything, whatever the bend, and the fold on the inside is only the line where the two round tubes meet: sharp at the inner corner, and gone by itself in the middle of the arm. (Before, the skin was only
   turned by the joints and then cut, and the fold ended in a dent. David 2026-12-24: "the inside of the elbow and the muscles need to be tidied")
   `bent` = how far the left and the right elbow are bent, radians, and the numbers of the joints armL and armR (fore and hand are the next two); `first` = the number of the first joint of twist.ts (turn, low, roll); `joint` =
   where the left elbow is; `stout` = how thick the arm is there, 1 on the first body; `past` = 1 when the piece goes on past the elbow (a short sleeve only stops at the plane, and nearer to it in a strongly bent elbow, or the skin inside the elbow would lie outside the cloth), 2 when it ends just below it: there the corner of the bare elbow is under it and needs more room. elbow() = metres along the arm from there (+ = the forearm), metres to the front, metres from the middle of the arm, at rest.
   vFold = metres from the plane between the halves (+ = the forearm's side), how much the surface looks at the other half, and how much of the point is arm */
/* the folds of a bent sleeve. The cloth on the inside of the elbow has nowhere to go, so it stands up in a few rounded folds that go out from the inner corner over the side of the arm, wider and lower the further they get, and end before
   the back. No two are alike. at = metres along the arm from the elbow, to the front of its middle and to the side -> how high the cloth lies, 0 in the crease between two folds to 1 on the highest */
const GATHERS = `float gathers(vec3 at) {
  float w = clamp(at.y / .045, -1., 1.), up = step(at.x, 0.), n = abs(at.x) / (mix(.031, .027, up) * (1. + .26 * (1. - w) + .10 * sin(at.z * 62. + up * 2.4))), i = floor(n), s = sin(3.14159 * n);
  float tall = i < .5 ? 1. : i < 1.5 ? mix(.55, .80, up) : i < 2.5 ? .40 * up : 0., end = (i < .5 ? -.42 : i < 1.5 ? -.06 : .30) + .22 * sin(at.z * 48. + i * 2.1 + up);
  return tall * (sqrt(s * s + .03) - .1732) / .8417 * smoothstep(end, end + .75, w); }
`;
const ELBOW = `const vec3 ALONG = vec3(.479, -.864, .157), FRONT = vec3(-.038, .158, .987); vec3 elbow(vec3 p) { vec3 e = vec3(abs(p.x), p.yz) - vec3(.249, 1., -.036); float a = dot(e, ALONG), f = dot(e, FRONT); return vec3(a, f, length(e - a * ALONG - .15 * abs(a) * FRONT)); }
vec3 round_(vec3 p) { vec3 e = vec3(abs(p.x), p.yz) - vec3(.249, 1., -.036); float a = dot(e, ALONG); return vec3(a, dot(e, FRONT) - .15 * abs(a), dot(e, cross(ALONG, FRONT))); }
uniform vec4 bent; varying vec3 vFold;
`, SWELL = `uniform vec3 joint; uniform float first, past, stout, girth;
/* the shape of the arm, for the skin and for what is worn over it: a soft swell on the upper arm and on the forearm, narrower at the elbow and at the wrist. More of the first when the arm is bent */
vec3 swell(vec3 p) { vec3 e = elbow(p); if (e.z > .11 || e.x < -.17 || e.x > .19) return vec3(0.); vec3 q = vec3(abs(p.x), p.yz) - vec3(.249, 1., -.036) - e.x * ALONG - .15 * abs(e.x) * FRONT; float on = smoothstep(.45, 1.9, p.x > 0. ? bent.x : bent.y), front = smoothstep(-.03, .03, dot(q, FRONT)); q.x *= sign(p.x);
  float up = (e.x + .092) / .040, fo = (e.x - .050) / .034, el = e.x / .022, wr = (e.x - .158) / .020;
  return normalize(q) * (exp(-up * up) * mix(.0012, .0026 + .0024 * on, front) + exp(-fo * fo) * (.0008 + .0008 * on) - .0022 * exp(-el * el) - .0022 * exp(-wr * wr)); }
/* which half of the arm a joint belongs to: -1 the upper arm, 1 the forearm and the hand, 0 neither */
float half_(float i, float arm, float more) { return abs(i - arm) < .5 || abs(i - more) < .5 || abs(i - more - 1.) < .5 || i > first + 5.5 ? -1. : i > arm && i < arm + 2.5 || abs(i - more - 2.) < .5 ? 1. : 0.; }
/* how much of a point is arm, and which half it goes with */
#ifdef USE_SKINNING
vec2 limb() { float arm = rest.x > 0. ? bent.z : bent.w, more = rest.x > 0. ? first : first + 3.; vec4 to = vec4(half_(skinIndex.x, arm, more), half_(skinIndex.y, arm, more), half_(skinIndex.z, arm, more), half_(skinIndex.w, arm, more)); return vec2(dot(abs(to), skinWeight), dot(to, skinWeight) > 0. ? 1. : -1.); }
/* the bare upper arm as a round tube: the skin of a bent arm stays inside it (WITHIN) and a short sleeve outside it (HELD). upper() = how the upper arm is turned. tube(a) = metres from the middle of the tube to its side, a metres from the elbow towards the shoulder; girth =
   the same at the elbow, which figure.ts measures on each build. spoke(p, M) = the way to p from the middle of the tube, and a: that middle lies a little behind the line between the two joints, more so towards the shoulder */
mat4 upper() { return bindMatrixInverse * getBoneMatrix(rest.x > 0. ? first : first + 3.) * bindMatrix; }
float tube(float a) { return girth - .15 * max(0., a - .08); }
vec4 spoke(vec3 p, mat4 M) { vec3 k = vec3(rest.x > 0. ? 1. : -1., 1., 1.), X = normalize(mat3(M) * (k * vec3(-.479, .878, -.009))), F = mat3(M) * vec3(0., 0., 1.); F = normalize(F - X * dot(F, X));
  vec3 d = p - (M * vec4(k * joint, 1.)).xyz; float a = dot(d, X), up = max(0., a - .08); return vec4(d - X * a + F * (.003 + .09 * up) - cross(X, F) * k.x * (.001 + .07 * up), a); }
#else
vec2 limb() { return vec2(0.); }
#endif
/* no point goes through the plane between the halves: on a thick, short upper arm those near the shoulder did, and stood out of the sleeve like a tongue. A = metres from the elbow along its half */
float near_(float D, float A) { float w = .012 * min(A / .06, 1.); return A <= 0. ? D : .5 * (D + sqrt(D * D + w * w)); }
/* a sleeve that ends just below the elbow (past = 2): in a strongly bent one its short piece on the forearm is pressed flat between the two halves, only as far to the front (h) as the plane between them is there. Slid along that plane, as a long sleeve is, the hem came up to the armpit
   and stood open like a funnel */
float pressed(float h, float A, float cs, float sn, float s) { float b = h * sign(sn), m = max(A, 0.) * cs / max(abs(sn), 1e-4) + .004 + .09 * smoothstep(.85, .45, abs(sn)); return past > 1.5 && s > 0. ? sign(sn) * .5 * (b + m - sqrt((b - m) * (b - m) + .00001)) : h; }
/* A metres from the elbow along a half (a = the same, but near the shoulder as it is at rest, because a lifted arm pushes the cloth together there) and h metres to the front of its middle, when the halves are bent by twice the angle of cs and sn -> metres from the plane between them, metres to the front. in_ = how round the inside is. */
vec2 mitre(float A, float h, float a, float cs, float sn, float in_) { float as_ = max(abs(sn), 1e-4), k = max(h * sign(sn), 0.) * as_ / cs / .045, x = 1. - pow(1. - min(abs(a) / .15, 1.), 1.2 + 1.8 * exp(-k * k)), D = near_(A * cs - h * sn * (A < 0. ? -x : x), A), d = abs(D), o = -h * sign(sn), R = in_ + (past > 1.5 ? .40 : POINT) * .5 * (o + sqrt(o * o + .00004));
  return vec2(D, (h + sign(sn) * (d < R * as_ ? R - cs * sqrt(max(0., R * R - d * d)) : d * as_)) / cs); }
`, CALM = `attribute vec3 loose, even; uniform vec2 air; uniform float wide;
/* how wide a tight sleeve is, metres: on a thick arm wider than on a thin one, but far from as much as the arm, or the sleeves of a stout figure look huge (David 2026-12-27). There it also gets slimmer again from the muscle to the armpit, a metres from
   the elbow, or it hangs under the arm like a belly. lower() = which way is down from the middle of a lifted arm */
float full() { return wide * min(stout, .75 + .25 * stout); }
float slim(float a) { return .42 * max(0., stout - 1.) * max(0., a - .12); }
vec3 lower(vec3 X, float side) { vec3 D = vec3(.5 * side, -1., 0.); return normalize(D - X * dot(D, X)); }
/* how much of its folds a sleeve has lost (calm in moves/sleeve.ts): round the elbow as it is bent, and from there up to the shoulder as the arm is lifted */
float calm(vec3 p) { float a = elbow(p).x; bool left = p.x > 0.; return .92 * max((1. - smoothstep(.07, .14, abs(a))) * smoothstep(.35, 1.1, left ? bent.x : bent.y), (1. - smoothstep(-.11, -.05, a)) * smoothstep(.25, .8, left ? air.x : air.y)); }
`, FOLD = `
#ifdef USE_SKINNING
  { vec3 e = elbow(rest); vFold = vec3(e.x, 0., 0.); if (e.z < .11 && abs(e.x) < .17) {
    bool left = rest.x > 0.; vec2 part = limb(); float on = part.x * smoothstep(-.17, -.145, e.x), s = part.y; vFold.z = on; vec3 k = vec3(left ? 1. : -1., 1., 1.);
    mat4 F = bindMatrixInverse * getBoneMatrix((left ? bent.z : bent.w) + 1.) * bindMatrix, U = bindMatrixInverse * getBoneMatrix(left ? first + 1. : first + 4.) * bindMatrix; vec3 J = (F * vec4(k * joint, 1.)).xyz, u = normalize(mat3(U) * (k * ALONG)), v = normalize(mat3(F) * (k * ALONG)), fu = normalize(mat3(U) * (k * FRONT)), fv = normalize(mat3(F) * (k * FRONT));
    vec3 n = normalize(u + v), f = fu + fv; f = normalize(f - n * dot(f, n)); vec3 b = cross(n, f), p = transformed - J, X = s > 0. ? v : -u, Y = s > 0. ? fv : fu; float cs = dot(v, n), sn = dot(v, f);
    if (on > .01 && abs(sn) > .001) { TAUT float A = dot(p, X), h = pressed(dot(p, Y), A, cs, sn, s), in_ = mix(.045, INNER, smoothstep(.34, .78, sn)); float a = mix(A, abs(e.x), smoothstep(.07, .13, abs(e.x))); vec2 at = mitre(A, h, a, cs, sn, in_); if (past < .5) { float D = A * cs - h * sn, o = -h * sign(sn), far = smoothstep(.25, .5, abs(sn)), up = .5 * (D + sqrt(D * D + mix(.0002, .00003, far))) + far * (.12 * (clamp(D, -.015, 0.) + .015 * smoothstep(.03, 0., D)) + .0025 * smoothstep(0., .5, s * dot(normalize(objectNormal), n)) * smoothstep(.002, -.010, D)); transformed += on * (n * (s * (up - D)) - f * (sign(sn) * .020 * stout * sn * sn * smoothstep(.030 * stout * stout, -.005, A) * smoothstep(-.02, .03, o))); vFold.x = s * up; } else { vec2 dA = (mitre(A + .0004, h, a + .0004, cs, sn, in_) - at) / .0004, dh = (mitre(A, h + .0004, a, cs, sn, in_) - at) / .0004;
      transformed += on * (n * (s * at.x - dot(p, n)) + f * (at.y - dot(p, f)));
      vec3 N = normalize(objectNormal); float nA = dot(N, X), nh = dot(N, Y); vec2 to_ = vec2(dh.y * nA - dA.y * nh, dA.x * nh - dh.x * nA) / max(.12, dA.x * dh.y - dh.x * dA.y); vec3 N1 = normalize(n * s * to_.x + f * to_.y + b * dot(N, b));
      objectNormal = normalize(mix(N, N1, on)); transformedNormal = normalMatrix * objectNormal; vNormal = normalize(transformedNormal); vFold = vec3(s * at.x, -s * dot(N1, n), on); } } } }
#endif
`;
/* A sleeve is drawn tight when the arm is lifted and the elbow bent (David 2026-12-27: "the clothes are pulled tight when it bends back", and then: it is to run straight from under the armpit, be wider at the muscle than on the
   forearm, and not end in a round ball at the elbow). Each half of it becomes a smooth tube round the arm, before the two are fitted together: widest at the shoulder, narrower at the elbow and narrowest above the cuff. `wide` = how wide
   the garment's own sleeve hangs there, metres (calm), so a thick coat stays thicker than a shirt; 0 = no long sleeve */
const TAUT = `{ float t = step(1e-4, wide) * on * smoothstep(.25, .8, left ? air.x : air.y) * smoothstep(.42, 1.5, left ? bent.x : bent.y) * smoothstep(-.17, -.13, e.x) * smoothstep(.17, .13, e.x), a = max(dot(p, X), 0.), h = dot(p, Y) - .15 * a, k = dot(p, b), r = max(1e-4, length(vec2(h, k)));
  vec3 o = (Y * h + b * k) / r; p += o * .9 * t * clamp(full() * mix(.86, s < 0. ? mix(1.0, .80, smoothstep(-.3, .7, h / r)) : .72, smoothstep(0., .14, a)) - (s < 0. ? slim(a) * smoothstep(-.1, .5, dot(o, lower(X, left ? 1. : -1.))) : 0.) - r, -.05, .03); transformed = J + p; objectNormal = normalize(mix(objectNormal, o * (dot(objectNormal, o) < -.3 ? -1. : 1.), .8 * t)); }`;
/* The cloth in the armpit of a lifted arm hangs between the sleeve and the side, and came out there like a small pouch (David 2026-12-27, on the knitted sweater: "it still needs a slight pull at the armpit"; then: "a bit more, and what
   is behind it looks like a black line"). So it is drawn in to the body, across the line from the arm to the side, most where a point goes half with the arm and near the armpit, until the back of the armpit lies behind the front and
   the outline runs on from the sleeve into the side. A short sleeve (wide = 0) is drawn in less, or the bare arm in it would come out. Then the upper half of a long sleeve is held in to `full`: under the arm on everybody, and on a stout
   arm (stout > 1) above it too, where the cloth stood up like a step before the shoulder. Never the forearm: folded back it lies as near the line of the upper arm */
const PIT = `
#ifdef USE_SKINNING
  { bool left = rest.x > 0.; vec2 part = limb(); float w = part.x, side = left ? 1. : -1., on = smoothstep(.25, .8, left ? air.x : air.y) * step(part.y, 0.), own = step(1e-4, wide); vec3 k = vec3(side, 1., 1.);
    if (on > 0. && w > 0.) { mat4 M = bindMatrixInverse * getBoneMatrix(left ? bent.z : bent.w) * bindMatrix; float t = on * smoothstep(0., .5, w) * mix(own * .6, 1., smoothstep(1., .92, w)) * smoothstep(mix(.08, .11, own), .02, length(vec3(abs(rest.x), rest.yz) - vec3(.140, 1.106, -.045)));
      transformed += normalize(mat3(M) * vec3(-.2 * side, 1., 0.) + vec3(-.9 * side, .5, 0.)) * mix(.022, .050 * max(1., stout), own) * t;
      vec3 X = -normalize(mat3(M) * (k * ALONG)), D = lower(X, side), d = transformed - (M * vec4(k * joint, 1.)).xyz, q = d - X * dot(d, X); float a = dot(d, X), r = max(1e-4, length(q)), R = mix(.86, .97, smoothstep(-.1, .5, dot(q / r, D))) * full() - slim(a) + 2. * wide * max(0., a - .12) * smoothstep(1.2, 1., stout);
      transformed -= q / r * max(0., r - R) * .85 * own * on * smoothstep(.4, .95, w) * smoothstep(.07, .12, a) * mix(smoothstep(1., 1.15, stout) * smoothstep(-.205, -.165, elbow(rest).x), 1., smoothstep(-.1, .5, dot(q / r, D))); } }
#endif
`;
/* The bare arm does not come out through a short sleeve (found 2026-12-27: a hole as wide as two fingers in the T-shirt of a figure that points). Two things made it. The front of the sleeve near the armpit goes partly with the body, so it stayed behind when the arm swung
   forwards or outwards: HELD keeps it outside the tube, 1 to 12 mm, and what lay further out at rest stays further out, or the cloth and the inside of its hem would lie in each other. An arm that hangs with its elbow nearly straight has nothing of it, so a figure that stands looks as it did.
   It grows as the arm swings or turns, and as the elbow bends: with the hands in front of the chest the skin came out beside the armpit of an arm that hung. Where the elbow presses the sleeve flat (up, in FOLD), the layer that faces away from the other half lies 2.5 mm
   behind, or the inside of the hem came through it in small dark teeth. And a strongly
   bent arm pushes its skin up towards the shoulder, where it stood out like a ridge: WITHIN keeps it in the tube, only where every garment has a sleeve, and 6 mm further in on the thinnest build, whose sleeves lie closest. Long sleeves have TAUT and PIT instead (wide > 0). tools/avatar/sleeves.mjs looks for such holes */
const WITHIN = `
#ifdef USE_SKINNING
  { vec2 part = limb(); if (part.x > .5 && part.y < 0.) { vec4 q = spoke(transformed, upper()); float r = max(1e-4, length(q.xyz)); transformed -= q.xyz / r * max(0., r - tube(q.w) + .006 * smoothstep(.88, .80, stout) - length(swell(rest))) * smoothstep(.055, .085, q.w) * smoothstep(.19, .16, q.w); } }
#endif
`, HELD = `
#ifdef USE_SKINNING
  { vec2 part = limb(); if (wide < 1e-4 && part.x > .02 && part.y < 0.) { mat4 M = upper(); vec4 q = spoke(transformed, M), was = spoke(position, mat4(1.)); mat3 T = mat3(M); float fold = rest.x > 0. ? bent.x : bent.y, on = max(smoothstep(.03, .12, 1.5 - .5 * (T[0][0] / length(T[0]) + T[1][1] / length(T[1]) + T[2][2] / length(T[2]))), smoothstep(.8, 1.5, fold)), up = (q.w - .092) / .040, r = max(1e-4, length(q.xyz)), R = tube(q.w) + .006 + .005 * exp(-up * up) * smoothstep(.45, 1.9, fold);
    float t = max(0., R + .25 * clamp(length(was.xyz) - R, -.020, .024 * part.x * part.x) - r) * on * smoothstep(.08, .50, part.x) * smoothstep(-.03, 0., q.w) * smoothstep(.185, .15, q.w);
    transformed += q.xyz / r * t; objectNormal = normalize(mix(objectNormal, q.xyz / r * (dot(objectNormal, q.xyz) < 0. ? -1. : 1.), .7 * smoothstep(.3, .9, part.x) * smoothstep(0., .010, t))); transformedNormal = normalMatrix * objectNormal; vNormal = normalize(transformedNormal); } }
#endif
`, SLEEVE = PIT + HELD + FOLD.replace("TAUT", TAUT);
/* a sleeve throws the shadow of what is drawn: smooth on a lifted shoulder and with its elbow. The folds of the hanging arm, which lie in a heap there and are not seen (`calm`), threw a grey patch beside the neck. u = the uniforms of the piece */
export function shadowOf(u: U): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking}); m.customProgramCacheKey = () => "sleeve";
  m.onBeforeCompile = s => {
    for (const k of ["air", "bent", "first", "past", "joint", "stout", "girth", "wide"]) s.uniforms[k] = u[k];
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 rest; const float INNER = .008, POINT = .28;\n" + ELBOW).replace("#include <skinning_pars_vertex>", "#include <skinning_pars_vertex>\n" + SWELL + CALM)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvec3 objectNormal = vec3(0., 0., 1.), transformedNormal, vNormal; transformed += limb().x * swell(rest) + calm(rest) * loose;").replace("#include <skinning_vertex>", "#include <skinning_vertex>" + SLEEVE);
  }; return m;
}
export function material(kind: Kind, seam?: number[], made?: Stuff): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({roughness: .8});
  const u: U = {colB: {value: new THREE.Color("#fff")}, colC: {value: new THREE.Color("#222")}, face: {value: null}, surf: {value: null}, buzz: {value: 0}, beard: {value: new THREE.Vector3()}, burn: {value: new THREE.Vector2()}, grow: {value: new THREE.Vector4(0, .2, 0, 0)}, stub: {value: null}, dim: {value: null as THREE.DataTexture | null}, dimK: {value: 0}, thumbs: {value: Array.from({length: 6}, () => new THREE.Vector3())}, bend: {value: new Array(10).fill(0)}, ends: {value: Array.from({length: 16}, () => new THREE.Vector3())}, line: {value: null as THREE.DataTexture | null}, seam: {value: new THREE.Vector3(...(seam || [0, 0, 0]))}, gloss: {value: 1}, edge: {value: new Array(24).fill(0)}, edgeK: {value: new THREE.Vector2()}, air: {value: new THREE.Vector2()}, bent: {value: new THREE.Vector4()}, first: {value: 0}, past: {value: 1}, wide: {value: 0}, joint: {value: new THREE.Vector3()}, stout: {value: 1}, girth: {value: .0436}, ...noVeil()};
  if (kind === "skin") { u.line.value = new THREE.DataTexture(new Uint8Array(128), 128, 1, THREE.RedFormat); u.dim.value = new THREE.DataTexture(new Uint8Array(128 * 48), 128, 48, THREE.RedFormat); u.dim.value.wrapS = THREE.RepeatWrapping; for (const t of [u.line.value, u.dim.value]) { t.magFilter = t.minFilter = THREE.LinearFilter; m.addEventListener("dispose", () => t.dispose()); } m.roughness = .52; m.sheen = .35; m.sheenRoughness = .5; m.sheenColor.set("#ff9d7a"); }
  if (kind === "hair") { m.roughness = .85; m.specularIntensity = .5; m.side = THREE.DoubleSide; u.strand = {value: strandPicture()}; }
  const cloth = CLOTHS.includes(kind), stuff = stuffOf(kind, made), fab = FABRICS[stuff], sz = seam?.[2] || 0, skirt = sz === (kind === "cloth" ? 4 : 2) && ["cloth", "denim", "print", "cord"].includes(kind), more = kind === "denim" ? JEANS_MORE[sz] || "" : "", baggy = kind === "denim" && sz > 7 || kind === "print" && seam?.[1] === 3;
  if (cloth) { m.roughness = fab.rough; m.specularIntensity = fab.gloss; m.sheen = fab.sheen; m.sheenRoughness = fab.nap; m.sheenColor.set("#ffffff").multiplyScalar(fab.fuzz); m.side = THREE.DoubleSide; }
  if (kind === "shoe") { m.roughness = .5; m.side = THREE.DoubleSide; }
  if (kind === "plain") m.roughness = .38;
  if (kind === "frame") m.roughness = .26;
  if (kind === "bag") m.side = THREE.DoubleSide;
  if (kind === "lens") { m.roughness = .14; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; }
  if (kind === "lash") { m.side = THREE.DoubleSide; m.color.set("#24130d"); m.roughness = .7; m.envMapIntensity = .4; }
  if (kind === "hat") { m.roughness = .85; m.sheen = .45; m.sheenRoughness = .6; m.sheenColor.set("#ffffff").multiplyScalar(.22); m.side = THREE.DoubleSide; }
  if (kind === "scarf") { m.roughness = .88; m.sheen = .5; m.sheenRoughness = .55; m.sheenColor.set("#ffffff").multiplyScalar(.2); m.side = THREE.DoubleSide; }
  if (kind === "logo") { m.transparent = true; m.alphaTest = .04; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -4; m.polygonOffsetUnits = -4; m.roughness = .55; }
  if (kind === "leather") { m.side = THREE.DoubleSide; u.kpal = {value: Array.from({length: 8}, () => new THREE.Color("#fff"))}; }
  mats.set(m, u);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 tint; attribute vec3 rest; attribute vec2 huv; varying vec3 vRest; varying vec4 vTint; varying vec2 vUvH; varying vec3 vPlace; attribute float lining;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPlace = position; vRest = rest; vTint = tint; vUvH = huv;").replace("#include <project_vertex>", "#include <project_vertex>\n" + LINING);
    if (kind === "skin") s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float buzz; uniform vec4 grow; uniform sampler2D line; varying vec2 vFist; const float INNER = .0010, POINT = .46;\n" + ELBOW).replace("#include <skinning_pars_vertex>", "#include <skinning_pars_vertex>\n" + SWELL).replace("#include <skinning_vertex>", "#include <skinning_vertex>" + FOLD.replace("TAUT", "") + WITHIN).replace("vUvH = huv;", `vUvH = huv; vFist = vec2(0.);
#if defined(USE_MORPHTARGETS) && MORPHTARGETS_COUNT > 3
vFist = rest.x > 0. ? vec2(morphTargetInfluences[2], morphTargetInfluences[0]) : vec2(morphTargetInfluences[3], morphTargetInfluences[1]);   // the thumb folded, and how closed the fist is (figure.ts fistOn)
#endif
 transformed += limb().x * swell(rest);
      if (buzz * grow.w > 0. && rest.y > 1.34) { vec3 q = rest - vec3(0., 1.520, -.012); float az = abs(atan(q.x, q.z)) / 3.14159, hg = (texture2D(line, vec2(az, .5)).r * 180. - degrees(acos(clamp(q.y / length(q), -1., 1.)))) / 30.; transformed += normal * grow.w * tint.b * smoothstep(0., mix(mix(.12, grow.y, smoothstep(.22, .33, az)), min(grow.y, .62), smoothstep(.55, .74, az)), hg); }   // hair cut to a few millimetres has a thickness`);
    if (kind === "hair") s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 along; varying vec4 vAlong;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvec3 hairWay = along.xyz;\n#ifdef USE_SKINNING\nhairWay = mat3(bindMatrixInverse) * mat3(skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW) * hairWay;\n#endif\nvAlong = vec4(mat3(modelViewMatrix) * hairWay, along.w);");
    /* the stored light is dark under the arm, where the arm hangs beside the body. When the arm is lifted (air: how far the left and the right one are) that dark goes away, or it would be a patch between the arm and the body */
    if (cloth) s.vertexShader = s.vertexShader.replace("attribute vec3 rest;", "attribute vec3 rest; attribute vec3 cut; varying vec3 vBow; varying float vGather; const float INNER = .008, POINT = .28;\n" + ELBOW + GATHERS).replace("#include <skinning_pars_vertex>", "#include <skinning_pars_vertex>\n" + SWELL + CALM).replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nfloat still = calm(rest) * min(1., limb().x * 8.); objectNormal = normalize(mix(objectNormal, even, still));").replace("#include <skinning_vertex>", "#include <skinning_vertex>" + SLEEVE).replace("vRest = rest;", "vRest = cut;")
      .replace("vUvH = huv;", `vUvH = huv; float up = cut.x > 0. ? air.x : air.y;
      if (up > 0.) { vec3 q = vec3(abs(rest.x), rest.yz) - vec3(.150, 1.12, -.037), d = vec3(.055, -.28, 0.); vTint.r = mix(vTint.r, 1., up * .8 * smoothstep(.12, .045, length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)))); }
      vBow = round_(rest + loose); vGather = limb().x * min(past, 1.) * smoothstep(.42, 1.6, rest.x > 0. ? bent.x : bent.y) * smoothstep(.10, .085, abs(vBow.x)) * TALL * (1. - .85 * smoothstep(.25, .8, up)) * clamp((length(vBow.yz) - .037) / .014, .3, 1.);
      transformed += limb().x * swell(rest) + still * loose + objectNormal * vGather * gathers(vBow);`.replace("TALL", ["worsted", "suitcheck", "pile"].includes(stuff) ? ".0022" : ".0065"))
      .replace("#include <shadowmap_vertex>", THREE.ShaderChunk.shadowmap_vertex.replace(/shadowNormalBias/g, "shadowNormalBias * .35"));      // so that a fold throws its shadow on the cloth beside it
    /* what lies above the hem of the piece worn over it is never seen: it is drawn a little further back than it is, so that a pocket or a fold that stands out can't show through a coat, whatever the build and the move */
    if (cloth) s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + HEM).replace("#include <project_vertex>", `#include <project_vertex>
      if (edgeK.x > 0.) { float far = mvPosition.z - .07 * smoothstep(.000, -.008, below(position)); gl_Position.z = (projectionMatrix[2][2] * far + projectionMatrix[3][2]) / -far * gl_Position.w; }`);
    let head = "uniform vec3 colB; uniform vec3 colC;\n" + NOISE + UNDER, col = "", nrm = "", f = s.fragmentShader.replace("#include <shadowmap_pars_fragment>", SHADOWS);
    if (kind === "skin") {
      head += HANDS + ELBOW + "varying vec2 vFist; uniform sampler2D face; uniform sampler2D surf; uniform float buzz; uniform vec3 beard; uniform vec2 burn; uniform vec4 grow; uniform sampler2D line; uniform sampler2D stub; uniform sampler2D dim; uniform float dimK; vec4 sf; float bz; float bh; float bl; vec2 hl; vec3 nv;\n" + BRISTLES;
      col = `sf = mix(vec4(.5, 0., 0., 1.), texture2D(surf, vUvH), vTint.g);
        diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(face, vUvH).rgb, vTint.g);
        /* short hair on the skin itself: single dark hairs that get denser higher up */
        bz = 0.; bh = 0.; bl = 0.; if ((buzz > .5 || beard.z > .01 || burn.x > .001) && vRest.y > 1.30) { vec3 q = vRest - vec3(0., 1.520, -.012); float R = length(q), ad = degrees(atan(q.x, q.z)), aa = abs(ad), az = aa / 180., th = degrees(acos(clamp(q.y / R, -1., 1.))), hg = (texture2D(line, vec2(az, .5)).r * 180. - th) / 30.;
          float k = n3(vRest * vec3(330., 210., 330.)) * .45 + n3(vRest * vec3(760., 480., 760.)) * .55; if (buzz > .5 && grow.w < .0001 && grow.y < 1.5) { vec2 w = vec2(ad, th) * .0174533; w.x += .22 * w.y * sign(q.x) + .05 * n2(w * 9.); k = mix(k, n2(w * vec2(95., 7.) + 40.) * .4 + n2(w * vec2(230., 13.) + 80.) * .35 + n2(w * vec2(520., 23.)) * .25, .85); }   /* roots of longer hair: combed away from the hairline */
          float nk = smoothstep(.55, .74, az), soft = nk * smoothstep(1., .3, grow.y);   /* the nape: faded over 5 cm at most, and below longer hair a row of short, fine hairs of uneven length */
          bz = smoothstep(grow.x - .05 * soft, mix(grow.y > 1.5 ? grow.y : mix(min(grow.y, .05), grow.y, smoothstep(.22, .33, az)), min(grow.y, .62), nk), hg + (k - .5) * (.10 + .12 * nk + .06 * soft)) * vTint.b * buzz; if (grow.z != 0.) bz *= max(smoothstep(abs(grow.z) * .5, abs(grow.z) * 1.5, abs(q.x) + (k - .5) * .0010), step(grow.z, 0.) * smoothstep(-.025, -.055, q.z + (k - .5) * .012));   /* the parting; below 0 it closes behind the crown */ bz = clamp(bz * 1.5 - k * .5 * step(bz, .98), 0., 1.);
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
        nv = vec3(0.); hl = vec2(0.); open_ = 1.; if (vRest.y < .885) { int h5 = vRest.x > 0. ? 0 : 5; curl_ = vec4(bend[h5], bend[h5 + 1], bend[h5 + 2], bend[h5 + 3]); vec4 so = skinOf(vRest, vFist, length(fwidth(vRest)) * .7, smoothstep(.42, .08, dot(diffuseColor.rgb, vec3(.3, .6, .1)))); hl.x = so.a; float ed = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition)));
          diffuseColor.rgb *= so.rgb * mix(vec3(1.), vec3(.95, .76, .68), .55 * smoothstep(.885, .840, vRest.y) * smoothstep(.30, .95, ed)); }   // and warmer and darker towards the edges of a finger, as light goes through thin skin
        diffuseColor.rgb *= 1. - overlaid(vRest, -vViewPosition, normalize(vNormal)) * vec3(.34, .54, .60);
        if (vRest.y < .87) { float cl = closing(vRest, -vViewPosition, normalize(vNormal)) * (1. - .6 * smoothstep(.5, 1., vFist.y)); diffuseColor.rgb *= 1. - cl * vec3(.36, .56, .62); open_ = min(open_, 1. - .85 * cl); }
         if (vFist.x > .01 && vRest.y < .9) { vec2 fo = foldLines(vRest, vFist.x, vFist.y); diffuseColor.rgb *= 1. - fo.x * vec3(.16, .27, .30); hl.x -= fo.y * .00022; }
        if (vRest.y < .85) { vec3 pa = palmOf(vRest, vFist); diffuseColor.rgb *= (1. - pa.x * vec3(.13, .22, .24)) * (1. - pa.y * vec3(.19, .33, .36)) * (1. + pa.z * vec3(.105, .080, .065)); hl.x -= pa.x * .00020; }
        if (vFist.x + vFist.y > .02 && vRest.y < .9) { float bt = between(vRest, vFist); diffuseColor.rgb *= 1. - bt * vec3(.34, .50, .55); vec2 un = under(vRest, vFist), tu = tucked(vRest, vFist); diffuseColor.rgb *= (1. - un.x * vec3(.31, .48, .53)) * (1. - un.y * vec3(.52, .70, .74)) * (1. - tu.x * vec3(.22, .35, .39)) * (1. + tu.y * vec3(.14, .105, .09)); open_ = min(open_, 1. - .92 * min(1., max(bt, max(un.x, tu.x)))); }
        if (vRest.y > 1.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .035, .035), vTint.a);
        else if (vRest.y > .5) { /* a finger's nail (nailAt): a little lighter and pinker than the skin round it, whatever the skin's colour, a thin soft shade along its edge, a pale free edge */
          nv = nailAt(vRest, vFist.x); float aa = max(length(fwidth(vRest)) * .6, .00008), nl = smoothstep(-aa, aa, nv.x), rim = smoothstep(-.0011, -.0001, nv.x) * (1. - nl), tipE = nl * (1. - smoothstep(.0009 - aa, .0009 + aa, nv.y - .0003 * nv.z * nv.z));
          vec3 pl = min(diffuseColor.rgb * vec3(1.06, 1.05, 1.12) + vec3(.030, .032, .050), vec3(1.)); pl = mix(pl, min(pl * 1.05 + .035, vec3(1.)), smoothstep(.65, 1., nv.y * 60.) * .5);
          diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .20 * rim), mix(pl, min(pl * 1.08 + vec3(.17, .22, .22), vec3(1.)), tipE), nl); nv.x = nl; hl.x += (nl * .00012 - rim * .00010); }
        else { /* a toe's nail (tools/avatar/feet.py): the fourth value is above .5 inside its edge. Natural, without polish: a little lighter and pinker than the skin round it, whatever the skin's colour, with a faint line along its edge */ float nl = smoothstep(.45, .55, vTint.a), rim = smoothstep(.30, .47, vTint.a) * (1. - smoothstep(.50, .62, vTint.a)); diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .22 * rim), min(diffuseColor.rgb * 1.22 + vec3(.030, .035, .040), vec3(1.)), nl); }
        float ao = vTint.r * under();
        /* the elbow: soft shade where the two halves look at each other, which goes away by itself towards the middle of the arm; and the point of the elbow is a little darker and redder than the rest of the arm */
        { float on = smoothstep(.42, 1.8, vRest.x > 0. ? bent.x : bent.y), d = abs(vFold.x), look = vFold.y * vFold.z; vec3 e = elbow(vRest); ao *= 1. - smoothstep(.12, .85, look) * (.30 * exp(-d / .004) + .22 * exp(-d / .016)) - .50 * on * max(smoothstep(.05, .35, look), vFold.z * step(e.z, .11) * smoothstep(.012, .030, e.y)) * exp(-d * d / .0000030);
          if (e.z < .075) diffuseColor.rgb *= mix(vec3(1.), vec3(.88, .72, .67), (.25 + .65 * on) * exp(-(e.x * e.x + pow(max(0., e.y + .038), 2.) * 1.4) / .00062) * smoothstep(-.008, -.026, e.y)); } if (dimK > 0. && vRest.y > 1.28) { vec3 q = vRest - vec3(0., 1.520, -.012); ao *= mix(1., texture2D(dim, vec2(atan(q.x, q.z) / 6.28319 + .5, (degrees(acos(clamp(q.y / length(q), -1., 1.))) - 30.) / 135.)).r, smoothstep(1.28, 1.34, vRest.y)); } diffuseColor.rgb *= mix(vec3(.56, .33, .28), vec3(1.), smoothstep(.08, .90, ao));`;
      nrm = `float fd = clamp(1.2 - length(fwidth(vRest)) * 900., 0., 1.); float pore = (n3(vRest * 1700.) * .6 + n3(vRest * 800.) * .4) * .00006 * fd; normal = bumped(normal, -vViewPosition, pore + (sf.r - .5) * .0045 + (bh > 0. ? bh * .0006 : bz * n3(vRest * 620.) * .0009) * fd + hl.x * fd, smoothstep(.25, .70, abs(dot(normal, normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)))))));`;   // in a tight fold of the hand a triangle can stand on edge under a soft normal: its pores would show as sharp specks
      f = f.replace("#include <lights_physical_pars_fragment>", lights(c => c.replace(DIRECT, `vec3 wr = vec3(.38, .24, .18); vec3 irradiance = pow(saturate((dot(geometryNormal, directLight.direction) + wr) / (1. + wr)), vec3(1.15)) * directLight.color;`).replace(SPEC, SPEC.replace("irradiance", "dotNL * directLight.color"))))
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(roughness - sf.g * .30 + bz * .35 - max(nv.x, 0.) * .20, .08, 1.);");
    }
    if (cloth) {
      /* patterns are worked out per pixel from the place on the cloth, so they stay sharp. extra: 0 body, .15 a button or another hard thing, .5 sleeve, 1 ribbing; on hems uv = how far (6 cm = 1) the edge and the neck are */
      head += "uniform vec3 seam; float hb, hard, slack, hf, turned; varying vec3 vBow; varying float vGather; uniform vec2 air; uniform float wide;\nfloat pit(){ return smoothstep(.030, .066, length((vec3(abs(vRest.x), vRest.y - .6 * step(1.5265, vRest.y), vRest.z) - vec3(.140, 1.106, -.045)) * vec3(1., 1., .8))); }\n" + ELBOW + GATHERS + (skirt ? PLACE_SKIRT : baggy ? PLACE_BAGGY : PLACE) + FABRIC_HEAD + (sz === 5 && more ? EMB : "");
      col = `place(); px = length(fwidth(vRest)); hc = 0.; hf = 0.; float rib = step(.8, vTint.a), ink = 0.; hb = 0.; hard = step(.1, vTint.a) * step(vTint.a, .2) * step(fwidth(vTint.a), .0004); diffuseColor.rgb = mix(mix(diffuseColor.rgb, colB, ${kind === "jacket" || kind === "sewn" ? "smoothstep(.5 - fwidth(vTint.g), .5 + fwidth(vTint.g), vTint.g)" : "vTint.g"}), colC, ${kind === "sewn" ? "smoothstep(.4999 - fwidth(vTint.b), .5 + fwidth(vTint.b), vTint.b)" : "vTint.b"}); vec3 bare = diffuseColor.rgb;`;
      if (kind === "stripe") col += `{ float ea = fwidth(sA), eb = fwidth(vRest.y), e = (arm ? ea : eb) / .066 * 2., p = abs(fract((arm ? sA + .030 : 1.21 - vRest.y) / .066) - .5) * 2.; diffuseColor.rgb = mix(diffuseColor.rgb, colB, smoothstep(.52 - e, .52 + e, p) * (1. - rib)); }`;
      if (kind === "denim") col += `{ /* jeans: twill, faded thighs and knees, and everything that is sewn: side seams, inseams, pockets, yoke. Worked out from the place on the body; tint.a = .5 is the lighter inside of the cloth (turned-up legs) */
          float X = abs(vRest.x), H = vRest.y, F = vRest.z, rev = step(.4, vTint.a) * step(vTint.a, .75), on = 1. - rev, st = 0., tw = n3(vec3(wuv * vec2(520., 90.), 1.)) * .5 + n3(vec3(wuv * vec2(1100., 260.), 4.)) * .5;
          float tk = (wuv.x + wuv.y * .62) / .0026, line_ = sin(tk * 6.2832) * clamp(1.4 - fwidth(tk) * 2.5, 0., 1.); diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.30, .55, .15))), diffuseColor.rgb, .84) * mix(.88, 1.12, tw) * (1. + .06 * line_);
          float worn = exp(-pow((X - .092) / .036, 2.) - pow((H - .56) / .12, 2.)) * smoothstep(-.03, .02, F) + .6 * exp(-pow((X - .096) / .032, 2.) - pow((H - .42) / .05, 2.)) * smoothstep(-.03, .02, F) + .5 * exp(-pow((X - .085) / .035, 2.) - pow((H - .60) / .12, 2.)) * smoothstep(-.05, -.08, F);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.24 + .06, worn * .7 * on); hb = tw * .00022 + line_ * .00006;
          float da = (H + X * .8) / .0044, dash = mix(.7, smoothstep(.14, .26, abs(fract(da) - .5)), clamp(1.5 - fwidth(da) * 2., 0., 1.));
          float skirt = step(1.5, seam.z) * step(seam.z, 2.5), side = F + .026 + .056 * smoothstep(.78, .05, H), outer = step(.098, X), legs = on * max(outer, step(H, .700)) * (1. - skirt); LINE(ink, side, .0008, legs); LINE(st, side - .0036, .0006, legs * dash); LINE(st, side - .0082, .0006, legs * (1. - outer) * dash);
          float near = exp(-pow(side / .007, 2.)) * legs, puck = sin(H * 700. + n3(vec3(H * 60., X * 20., 0.)) * 9.); diffuseColor.rgb *= 1. + near * .07 * puck; hb += near * puck * .00025;
          float rnd = atan(X, F + .025) * .135, dq = (length(vec2((.212 - rnd) / .112, (.845 - H) / .092)) - 1.) * .098, fp = on * step(rnd, .212) * step(.715, H)${baggy ? " * 0." : ""}; LINE(ink, dq, .0008, fp); LINE(st, dq - .0034, .0006, fp * dash); LINE(st, dq - .0084, .0006, fp * dash); hb -= fp * smoothstep(.0009, -.0009, dq) * .0007;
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
          else if (pt == 3.) { vec2 q = mat2(.86, .51, -.51, .86) * (${baggy ? "vUvH * vec2(1., .92)" : "vec2(U, V * .9)"} + (vRest.x < 0. ? vec2(.0613, .1337) : vec2(0.))) / ${baggy ? ".0148" : ".0165"}, ci = floor(q); float d1 = 9., d2 = 9., hs = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 c = ci + vec2(x, y); float dd = length(q - c - .5 - (vec2(h31(vec3(c, 1.)), h31(vec3(c, 5.))) - .5) * .70); if (dd < d1) { d2 = d1; d1 = dd; hs = h31(vec3(c, 9.)); } else d2 = min(d2, dd); }      /* dark rosettes close together, each with a browner middle, and the ground between them as a pale net */
            float w = fwidth(d1) * .9 + .015, wob = (n2(q * 2.9) - .5) * .20 + (n2(q * 7.) - .5) * .12, r = .60 + .08 * hs, ea_ = (d2 - d1) * .70 - .062, eb_ = r - d1, e = min(ea_, eb_) - .10 * pow(max(0., 1. - abs(ea_ - eb_) / .22), 2.) + wob * .55, spot = smoothstep(-w, w, e), core = smoothstep(-w, w * 2., r - .33 - d1 + wob * .7) * step(.05, hs), open_ = smoothstep(.74, .82, n2(q * 1.9 + 31.)) * (1. - core);
            vec3 ground = mix(vec3(dot(diffuseColor.rgb, vec3(.33, .45, .22))), diffuseColor.rgb, .66) * ${baggy ? "vec3(.475, .420, .428)" : ".50"}, ink_ = mix(colC * .55, ground * .10, .6); ${baggy ? "ground += .034 * smoothstep(.09, .01, dot(ground, vec3(.333)));" : ""} diffuseColor.rgb = mix(ground, mix(ink_, ground * vec3(.50, .41, .36), core), spot * (1. - .6 * open_)); ${baggy ? "wuv = vUvH; " + COARSE + LOWPOCKET : ""} }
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
      /* the line beside a hem and beside the seam of the sleeve. Under a lifted arm the cloth is pulled out many times: there the line stays as thin as it is elsewhere, and fades */
      col += `if (seam.x > 0.) { float out_ = 0.; for (int k = 0; k < 2; k++) if (seam[k] > 0.) { float d = vUvH[k] * .06 - seam[k], thin = min(1., length(vec2(dFdx(d), dFdy(d))) * 1.42 / max(1e-7, length(fwidth(vViewPosition.xy)))), e_ = fwidth(d) * .8 + .0002 * thin, l_ = (1. - rib) * pit() * smoothstep(.04, .34, thin) * smoothstep(.0006 * thin + e_, .0006 * thin - e_ * .3, abs(d)); ink = max(ink, l_); out_ = max(out_, l_ * (1. - thin)); } diffuseColor.rgb *= 1. - .20 * ink; hb -= (ink - out_) * .0005; }
        if (rib > .5) { float r = cos(vUvH.x * 1608.495), fade = clamp(1.5 - fwidth(vUvH.x) * 256. * 3.2, 0., 1.); r = mix(.3, r, fade); diffuseColor.rgb *= mix(.78, 1.04, smoothstep(-1., .5, r)); hb = r * .0009; }
        /* the inside of a sleeve, a leg or a hood lies in the shade, but not where the cloth only just turns away: there a fold would get a dotted outline */
        /* gathers that a lifted arm turns over on the shoulder: they show their other side, but lie in the light as the cloth round them */
        turned = gl_FrontFacing ? 0. : smoothstep(.25, .8, vRest.x > 0. ? air.x : air.y) * step(length(vec3(abs(vRest.x), vRest.yz) - vec3(.172, 1.245, -.045)), .095);
        float inside = gl_FrontFacing ? 0. : smoothstep(.1, .5, -dot(normalize(vNormal), normalize(vViewPosition))) * (1. - turned);
        /* a bent elbow: dark where the two halves of the sleeve lie against each other, and creases that go out from the inner end of the fold over the side of the arm */
        slack = max(1., length(fwidth(vRest)) / max(1e-6, length(fwidth(vViewPosition.xy)))); float press = 1.; { float on = smoothstep(.42, 1.8, vRest.x > 0. ? bent.x : bent.y), look = vFold.y * vFold.z, away = abs(vFold.x), w = smoothstep(.0, .15, on) * smoothstep(.14, .11, abs(vBow.x)) * step(.25, vTint.a), lost = w * smoothstep(2.0, 4.2, slack);
          float tight = max(1., .75 * slack); slack = mix(1., slack * slack, w); diffuseColor.rgb = mix(diffuseColor.rgb, bare, lost);      /* where the cloth is pressed together its threads would stand as many times steeper, and flicker */
          float g = gathers(vBow), k = clamp(vGather / .006, 0., 1.); hf = vGather * g / tight; press = (1. - smoothstep(.12, .85, look) * (.46 * exp(-away / .006) + .30 * exp(-away / .022))) * (1. - .30 * k * pow(1. - g, 3.) * smoothstep(-.9, .4, vBow.y / .045) * smoothstep(.095, .06, abs(vBow.x))) * (1. - .30 * lost);
          /* a sleeve that is drawn tight: a few long, shallow folds run slantwise round the arm from the armpit towards the elbow, and fainter ones on along the forearm */
          float pull = smoothstep(.25, .8, vRest.x > 0. ? air.x : air.y) * smoothstep(.3, .9, on) * step(.001, wide) * smoothstep(.095, .070, length(vBow.yz)), ph = atan(vBow.z, vBow.y), al = vBow.x, rib_ = .5 + .5 * sin(ph * 4. + al * 30. + .8 * sin(al * 38. + ph)), l3 = pull * (smoothstep(-.18, -.13, al) * smoothstep(-.02, -.09, al) + .45 * smoothstep(.02, .06, al) * smoothstep(.15, .10, al)) * ${["worsted", "suitcheck", "pile"].includes(stuff) ? ".35" : "1."};
          hf += l3 * .0030 * rib_ * rib_ / tight; press *= 1. - l3 * .18 * (1. - rib_) * (1. - rib_); }
        diffuseColor.rgb *= mix(vec3(.34, .32, .38), vec3(1.), smoothstep(.0, .92, vTint.r * press * under() * (1. - .60 * inside)));` + (fab.own ? "" : MATT);
            /* deep in the armpit the net is folded while the light goes over it as over smooth cloth: where a triangle lies across its own light, threads and seams would flash white */
            nrm = `{ if (turned > .5) normal = -normal; float fd = clamp(1.25 - px * 330., 0., 1.); vec3 lie = cross(dFdx(vViewPosition), dFdy(vViewPosition)); float true_ = smoothstep(.15, .60, abs(dot(lie, normal)) / max(1e-12, length(lie))); normal = normalize(mix(normal, bumped(normal, -vViewPosition, (hb * fd + hc * (1. - rib) * (1. - hard) * F(.012)) / slack + hf, 1.), true_)); }`;
      f = f.replace("#include <roughnessmap_fragment>", `float roughnessFactor = mix(roughness, ${["worsted", "suitcheck", "pile"].includes(stuff) ? ".80" : ".42"}, hard);`);      /* buttons shine a little; on a blazer they are of old, matt brass */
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
    if (kind === "plain") { col = "diffuseColor.rgb = mix(mix(diffuseColor.rgb, colB, vTint.g), colC, vTint.b); diffuseColor.rgb *= mix(.3, 1., vTint.r);"; head += "uniform float gloss;\n"; f = f.replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(roughness, .50 - .34 * gloss, vTint.g);"); } /* gloss 0 = the tongue in an open mouth: a sharp light on it looks like a tooth */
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
      head += "uniform float gloss; uniform sampler2D strand; varying vec4 vAlong; vec4 hs; vec3 hT; vec3 hTip; vec3 hDeep; float hAo; bool plait; float pSide; float pH;\n";
      col = `float hid = floor(vTint.a * 255. + .5); vec2 hu = vUvH; float groove = 1.; plait = vUvH.x > 5.; pH = 0.;
        /* a thin plait (hairLocks in figure.ts): on each side one grain lies over the next, slanting in towards the middle, where they go over each other by turns. Seen from far off, where a grain is thinner than two pixels, only its mean tone is left */
        if (plait) { float x = vUvH.x - 10., g = vUvH.y, m = .24 * cos(6.2832 * (g - 1.35)), far = 1. - smoothstep(.30, .75, fwidth(g)); pSide = x < m ? 1. : -1.; float q = x < m ? g - .85 * (1. + x) : g + .5 - .85 * (1. - x), f = fract(q), by = smoothstep(0., .22, abs(x - m)); hid += floor(q) * 3. + pSide;
          pH = far * .0030 * pow(sin(3.1416 * f), .6) * mix(.55, 1., by); groove = mix(.74, smoothstep(0., .26, f) * smoothstep(1., .84, f) * mix(.55, 1., by), far) * mix(.22, 1., smoothstep(1., .60, abs(x))); hu = vec2(f * .012, g * .0135); }
        hs = texture2D(strand, vec2(hu.x / .064 + hid * .137, hu.y / .256 + hid * .311));
        float edge = vAlong.w > 0. ? vAlong.w * vAlong.w * vAlong.w * .46 : vAlong.w * vAlong.w * vAlong.w * vAlong.w * .20; hAo = vTint.r;
        { float k = .30 + (hs.r - .5) * .40 + (vTint.b - .5) * .30 + vTint.g * .20; vec3 deep = diffuseColor.rgb * .62; diffuseColor.rgb = k < .5 ? mix(deep, diffuseColor.rgb, clamp(k * 2., 0., 1.)) : mix(diffuseColor.rgb, colB, clamp(k * 2. - 1., 0., 1.)); }
        hTip = mix(diffuseColor.rgb, colB, .5); hDeep = diffuseColor.rgb * .30;   // it never gets darker than this, so the inside of long hair is a deep brown and not a black hole
        hAo *= mix(.45, 1., smoothstep(-.004, .034, hu.y)) * mix(.25, 1., groove); diffuseColor.rgb *= mix(.66, 1., hs.a) * (1. - edge) * mix(vec3(.24, .22, .22), vec3(1.), smoothstep(.02, .95, hAo)); if (!gl_FrontFacing) diffuseColor.rgb *= .85;`;
      nrm = `hT = normalize(vAlong.xyz); hT = normalize(hT - normal * dot(hT, normal) + 1e-5); if (plait) { hT = normalize(hT + cross(hT, normal) * pSide * .62); normal = bumped(normal, -vViewPosition, pH, 1.); } { vec3 hB = cross(hT, normal); normal = normalize(normal - hB * (hs.g - .5) * .30); }`;
      f = f.replace("#include <opaque_fragment>", "outgoingLight = max(outgoingLight, hDeep);\n" + LIFT("1.")).replace("#include <lights_physical_pars_fragment>", lights(c => c.replace(DIRECT, `vec3 irradiance = pow(saturate((dot(geometryNormal, directLight.direction) + .26) / 1.26), 1.35) * directLight.color;`).replace(SPEC, `
          float sh = (hs.b - .5) * .30; vec3 hH = normalize(directLight.direction + geometryViewDir), t1 = normalize(hT + geometryNormal * (sh - .07)), t2 = normalize(hT + geometryNormal * (sh + .15)); float a1 = dot(t1, hH), a2 = dot(t2, hH);
          float k1 = pow(sqrt(max(0., 1. - a1 * a1)), 26.), k2 = pow(sqrt(max(0., 1. - a2 * a2)), 7.), lit = smoothstep(-.12, .60, dot(geometryNormal, directLight.direction)) * smoothstep(.15, .95, hAo) * hs.a;
          reflectedLight.directSpecular += gloss * lit * directLight.color * (k1 * .085 * (.1 + 1.6 * hs.r) * (vec3(.36, .335, .32) + hTip) + k2 * .14 * (.4 + 1.2 * hs.r) * hTip);`)));
    }
    if (cloth || kind === "skin") { head += VEIL; f = f.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n" + through(cloth ? "tights" : "skin")); }      /* a leg that has come out through a skirt is not drawn (veil.ts) */
    s.fragmentShader = f.replace("#include <common>", "#include <common>\n" + head).replace("#include <color_fragment>", "#include <color_fragment>\n" + col).replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + nrm);
    if (cloth) s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + SIDELIGHT).replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nif (hard > .5) { material.specularColor = vec3(.045); material.specularF90 = 1.; }\n#ifdef USE_SHEEN\n" + NAP + "\n#endif");
    const beside: Record<string, number> = {hat: .6, scarf: .6, shoe: .7};
    if (beside[kind]) s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + sidelight(beside[kind]));
    /* felt (fedora, cowboy hat, fez, beret) gets a velvety nap: a soft sheen in its own colour at the edges and no shine */
    if (kind === "hat") s.fragmentShader = s.fragmentShader.replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nif (vTint.a < .1) material.sheenColor *= .45; if (abs(vTint.a - .4) < .1) { material.sheenColor = (mix(vec3(dot(diffuseColor.rgb, vec3(.34))), diffuseColor.rgb, .35) * 1.1 + .06) * smoothstep(.05, .85, vTint.r); material.sheenRoughness = .32; material.roughness = 1.; material.specularColor *= .8; }")
      .replace("#include <opaque_fragment>", "if (abs(vTint.a - .4) < .1) { float rim = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.5); outgoingLight *= .94 + .06 * rim; outgoingLight += mix(vec3(dot(diffuseColor.rgb, vec3(.34))), diffuseColor.rgb, .6) * rim * .42 * smoothstep(.1, .9, vTint.r); }\n#include <opaque_fragment>");      /* the fuzz catches the light along the outline */
    if (kind === "hair") s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= .55 * vTint.r * gloss;");
    if (kind === "scarf") s.fragmentShader = s.fragmentShader.replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.sheenColor *= smoothstep(.15, .9, vTint.r);").replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= smoothstep(.1, .9, vTint.r);");
    if (kind === "skin") s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", LIFT("bl")).replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= smoothstep(.1, .9, vTint.r) * (1. - vTint.a) * open_;")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nfloat drk = smoothstep(.0, .22, dot(diffuseColor.rgb, vec3(.34))); material.sheenColor *= drk * (1. - .85 * bz); material.specularColor *= mix(.25, 1., drk) * open_; material.specularF90 *= open_; material.sheenColor *= open_;");
  };
  m.customProgramCacheKey = () => "av3-" + kind + (cloth ? "-" + stuff : "") + (skirt ? "-skirt" : more ? "-" + sz : "");
  return m;
}
