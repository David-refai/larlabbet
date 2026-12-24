/* What the clothes are made of. A row in the figure's list says which cloth it is (`stuff`, tools/avatar/build.py); every other question (colour, stripes, seams) is answered in shade.ts.
   Each cloth has a few lines for the shader, worked out per pixel from the place on the garment, so it stays sharp close up and calm from afar:
     wuv = metres round and along the body or the sleeve, vRest = the place in space, both on the garment as it was cut, so the threads follow the folds; px = metres to a pixel;
     hb = height of threads (fades out where they are thinner than the pixels), hc = height of small creases of about 2 cm (seen from further off), F(d) = how well a detail of d metres can be seen, R(d) = the same for rows that repeat every d metres: they must go sooner, or they turn into rings like the grain of wood.
   rough, sheen, fuzz, nap = how the light falls on it: dull or shiny, and the soft light edge that woollen and brushed cloth has */
export type Stuff = "jersey" | "fleece" | "twill" | "denim" | "poplin" | "wool" | "nylon" | "satin" | "knit" | "cord" | "velvet" | "viscose" | "suiting" | "suitcheck" | "silk" | "merino";
type Cloth = {rough: number; sheen: number; fuzz: number; nap: number; code: string};

/* creases: n = how many to a metre, h = how high. Soft ones are waves, sharp ones have a ridge, as in crisp or thin cloth */
export const FABRIC_HEAD = `float hc; float px;
float F(float d){ return clamp(1.6 - px / d * 1.1, 0., 1.); }
float R(float d){ return clamp(1.9 - px / d * 4.5, 0., 1.); }
float soft_(vec3 p, float n){ return n3(p * vec3(n, n * 1.5, n)) * .65 + n3(p * vec3(n * 2.1, n * 2.7, n * 2.1) + 7.) * .35; }
float ridge_(vec3 p, float n){ vec3 q = p * vec3(n, n * 1.5, n); q += (n3(q * .5 + 3.) - .5) * 1.2; float a = 1. - abs(2. * n3(q) - 1.), b = 1. - abs(2. * n3(q * 2.1 + 5.) - 1.); return a * a * .7 + b * b * .3; }
`;
/* more of the light from the side for dark cloth (dk = how dark it is) */
const FORM = `float form = mix(1., mix(.66, 1.30, smoothstep(-.35, .92, dot(normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), vec3(-.76, .38, .53)))), dk * .85); diffuseColor.rgb *= form; bare *= form;`;
/* the wool of the blazers, see `suiting` */
const SUIT = `{ float lm = dot(diffuseColor.rgb, vec3(.34)), dk = 1. - smoothstep(.04, .42, lm), a = n2(wuv * vec2(1000., 210.)), b = n2(wuv * vec2(430., 62.) + 5.), c = n3(vRest * 950.), hx = wuv.x / .0072, k = (wuv.y + abs(fract(hx) - .5) * .0072) / .0021, hb_ = (abs(fract(k) - .5) * 4. - 1.) * R(.0021) * clamp(1.5 - fwidth(hx) * 6., 0., 1.);
    diffuseColor.rgb *= 1. + (a - .5) * mix(.20, .34, dk) * F(.0016) + (b - .5) * mix(.09, .14, dk) * F(.0040) + (c - .5) * .12 * F(.0013) + hb_ * mix(.045, .10, dk);
    ${FORM} hb = a * .00016 + c * .00008 + hb_ * .00006; hc = soft_(vRest, 20.) * .0009; }`;
export const FABRICS: Record<Stuff, Cloth> = {
  /* T-shirts: rows of fine loops that run down the cloth */
  jersey: {rough: .9, sheen: .5, fuzz: .22, nap: .55, code: `{ vec2 k = wuv / vec2(.00130, .0017); float c = abs(fract(k.x) - .5) * 2., v = abs(fract(k.y + c * .5) - .5) * 2., y = mix(.6, (1. - c * c * .8) * mix(.72, 1., v), R(.0013)), h = mix(.5, n3(vRest * 420.) * .5 + n3(vRest * 1100.) * .5, F(.0016)), m = n3(vRest * vec3(150., 90., 150.));
    diffuseColor.rgb *= mix(.90, 1.06, y) * mix(.955, 1.04, h) * mix(.975, 1.02, mix(.5, m, F(.007))); hb = y * .00020 + h * .00010; hc = soft_(vRest, 30.) * .0009; }`},
  /* hoodies, sweat suits: light and dark fibres spun together (most in grey), brushed and thick, with soft creases */
  fleece: {rough: .96, sheen: .9, fuzz: .34, nap: .5, code: `{ float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), lo = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)), grey = 1. - smoothstep(.05, .35, (hi - lo) / max(hi, .02)), a = n2(wuv * vec2(1050., 330.)), b = n2(wuv.yx * vec2(620., 1500.) + 9.), f = a * .6 + b * .4, m = n3(vec3(wuv * vec2(210., 95.), 4.)) * .6 + n3(vRest * 330.) * .4;
    diffuseColor.rgb *= 1. + (smoothstep(.30, .72, f) - .5) * mix(.14, .25, grey) * F(.0014) + (m - .5) * mix(.09, .15, grey) * F(.0050); hb = f * .00022; hc = soft_(vRest, 24.) * .0012; }`},
  /* chinos and jackets: slanting lines, a dry and even surface */
  twill: {rough: .9, sheen: .4, fuzz: .2, nap: .6, code: `{ float k = (wuv.x + wuv.y) / .00125, tw = sin(k * 6.2832) * clamp(1.5 - fwidth(k) * 3.2, 0., 1.), t = mix(.5, n3(vRest * 900.) * .5 + n3(vRest * 340.) * .5, F(.0018)), m = n3(vec3(wuv * vec2(190., 60.), 2.));
    diffuseColor.rgb *= mix(.93, 1.06, t) * (1. + .07 * tw) * mix(.97, 1.03, mix(.5, m, F(.006))); hb = t * .00015 + tw * .00008; hc = ridge_(vRest, 30.) * .0005; }`},
  /* jeans: the threads are drawn in shade.ts together with what is sewn. Here come uneven yarns that show from further off, and the lighter, rubbed ridges of the folds */
  denim: {rough: .93, sheen: .25, fuzz: .2, nap: .6, code: `{ float y = n2(vec2(wuv.x * 250., wuv.y * 17.)) * .55 + n2(vec2(wuv.x * 520. + 40., wuv.y * 34.)) * .45, top = smoothstep(.93, 1., vTint.r); diffuseColor.rgb *= 1. + (y - .5) * .24 * F(.0040); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.16 + .035, top * (.35 + .65 * y) * .6); hc = ridge_(vRest, 30.) * .0010; }`},
  /* shirts and blouses: thin, smooth and crisp, with small sharp creases */
  poplin: {rough: .82, sheen: .3, fuzz: .16, nap: .5, code: `{ vec2 k = wuv / .00075; float w = sin(k.x * 6.2832) * sin(k.y * 6.2832) * clamp(1.5 - max(fwidth(k.x), fwidth(k.y)) * 3.2, 0., 1.), t = mix(.5, n3(vRest * 800.), F(.0014)); diffuseColor.rgb *= mix(.965, 1.03, t) * (1. + .035 * w); hb = t * .00008 + w * .00004; hc = ridge_(vRest, 36.) * .00045; }`},
  /* coats: felted wool, mottled and fuzzy, with a few light hairs */
  wool: {rough: 1., sheen: 1., fuzz: .42, nap: .45, code: `{ float lt = smoothstep(.10, .55, dot(diffuseColor.rgb, vec3(.34))), a = n3(vRest * 130.), b = n3(vRest * 380.), c = n3(vRest * 1200.), fl = smoothstep(.60, .80, n3(vec3(wuv * vec2(900., 260.), 1.)) * .6 + n3(vRest * 1500.) * .4); diffuseColor.rgb *= 1. + (a * .5 + b * .5 - .5) * mix(.32, .11, lt) * F(.0060) + (c - .5) * mix(.16, .10, lt) * F(.0012); diffuseColor.rgb += (diffuseColor.rgb * .5 + .02) * fl * .40 * F(.0016); hb = (b * .00030 + c * .00012); hc = soft_(vRest, 18.) * .0010 + a * .0004; }`},
  /* puffers, bombers, track suits: smooth and a little shiny, a fine net woven in, many small sharp creases */
  nylon: {rough: .58, sheen: 0, fuzz: 0, nap: .5, code: `{ vec2 k = wuv / .0046, e = fwidth(k); vec2 g = smoothstep(.07 + e, .04 - e * .5, abs(fract(k) - .5)); float n = max(g.x, g.y) * clamp(1.5 - max(e.x, e.y) * 3.2, 0., 1.); diffuseColor.rgb *= 1. - .07 * n; hb = n * .00010; hc = ridge_(vRest, 34.) * .0007; }`},
  /* party clothes: smooth, the light glides over it */
  satin: {rough: .36, sheen: .6, fuzz: .30, nap: .3, code: `{ float t = n2(vec2(wuv.x * 900., wuv.y * 60.)); diffuseColor.rgb *= mix(.98, 1.02, mix(.5, t, F(.0012))); hb = t * .00003; hc = soft_(vRest, 16.) * .0007; }`},
  /* ties and the lapels of a dinner jacket: heavy silk with fine slanting ribs, a soft and broad light, no gloss */
  silk: {rough: .60, sheen: .5, fuzz: .22, nap: .35, code: `{ float k = (wuv.x * .8 + wuv.y) / .0016, tw = sin(k * 6.2832) * clamp(1.5 - fwidth(k) * 3.2, 0., 1.), t = n2(wuv * vec2(700., 700.)); diffuseColor.rgb *= (1. + .09 * tw) * mix(.96, 1.04, mix(.5, t, F(.0014))); hb = tw * .00006; hc = soft_(vRest, 16.) * .0004; }`},
  /* a thin polo neck: fine ribs that run down the knit, soft wool */
  merino: {rough: .96, sheen: .8, fuzz: .32, nap: .5, code: `{ float dk = 1. - smoothstep(.04, .42, dot(diffuseColor.rgb, vec3(.34))), k = wuv.x / .0034, fd = clamp(1.6 - fwidth(k) * 2.4, 0., 1.), r = cos(k * 6.2832) * fd, y = n2(wuv * vec2(900., 420.)), m = n3(vRest * 240.); diffuseColor.rgb *= (1. + .20 * r) * (1. + (y - .5) * .26 * F(.0016) + (m - .5) * .14 * F(.0050)); ${FORM} hb = r * .00030 + y * .00012; hc = soft_(vRest, 20.) * .0009; }`},
  /* summer dresses: soft, falls well, a faint sheen */
  viscose: {rough: .72, sheen: .5, fuzz: .22, nap: .42, code: `{ float t = mix(.5, n2(vec2(wuv.x * 1100., wuv.y * 240.)) * .6 + n3(vRest * 700.) * .4, F(.0013)); diffuseColor.rgb *= mix(.965, 1.03, t); hb = t * .00006; hc = soft_(vRest, 22.) * .0006; }`},
  /* jumpers: the stitches are drawn in shade.ts. Wool that stands out a little round them */
  knit: {rough: .97, sheen: .9, fuzz: .34, nap: .5, code: `{ float h = n3(vRest * 700.) * .5 + n3(vRest * 1500.) * .5; diffuseColor.rgb *= 1. + (h - .5) * .20 * F(.0014); hb += h * .00012; hc = soft_(vRest, 20.) * .0008; }`},
  /* velvet: a deep pile, darker where it faces you and brighter where it turns away */
  velvet: {rough: 1., sheen: 1., fuzz: .5, nap: .32, code: `{ float fr = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), w = n3(vRest * 2400.) * .5 + n3(vRest * 1000.) * .5; diffuseColor.rgb *= mix(.68, 1.22, pow(fr, 1.4)) * mix(.96, 1.04, mix(.5, w, F(.0012))); hb = w * .00006; hc = soft_(vRest, 18.) * .0007; }`},
  cord: {rough: .95, sheen: .8, fuzz: .32, nap: .5, code: `{ float h = n3(vRest * 700.); diffuseColor.rgb *= 1. + (h - .5) * .10 * F(.0014); hc = soft_(vRest, 22.) * .0008; }`},
  /* blazers: fine worsted wool. Light and dark yarns that run down the cloth, close up a narrow herringbone, a soft edge. Dark cloth gets more of the light from the side, or its folds and its cut can't be seen */
  suiting: {rough: .94, sheen: .8, fuzz: .30, nap: .5, code: SUIT},
  /* the same wool in a glen check: narrow dark lines in groups, woven across and along, and a light one between them */
  suitcheck: {rough: .94, sheen: .8, fuzz: .30, nap: .5, code: `{ float U = arm ? wuv.x : atan(vRest.x, vRest.z + .025) * .135, V = wuv.y, S = .046, tw = mix(1., smoothstep(.2, .8, abs(fract((wuv.x + wuv.y) / .0018) - .5) * 2.), R(.0018)); vec3 k = vec3(1.);
    for (int i = 0; i < 2; i++) { float x = i < 1 ? U : V, e = fwidth(x) * .7, p = (fract(x / S) - .5) * S, a = 0., b = 0.; for (int j = -2; j < 3; j++) a = max(a, smoothstep(.0011 + e, .0011 - e, abs(p - float(j) * .0044)) * (j == 0 ? 1. : .72)); a = max(a, smoothstep(.0125 + e, .0125 - e, abs(p)) * .30); b = smoothstep(.0009 + e, .0009 - e, abs(abs(p) - S * .5 + .0012)); k *= mix(vec3(1.), vec3(.40, .37, .36), a * mix(.55, .85, tw)); k *= 1. + .30 * b * tw; }
    diffuseColor.rgb *= k; bare *= k; }` + SUIT},
};
/* the light on cloth. The lamps of the stage stand rather far in front, which suits a face, but cloth looked like dough in one flat colour. So it is lit as from one large window at the side (`normal` is
   in the camera's space): a light side and a cooler, shaded one, on the whole figure and in every fold and crease, and the light from all round fades in the folds and under edges */
export const SIDELIGHT = `{ float sd = dot(normal, vec3(-.76, .38, .53)), deep = smoothstep(.0, .95, vTint.r); vec3 form = mix(vec3(.47, .49, .60), vec3(1.26, 1.20, 1.12), smoothstep(-.46, .90, sd));
  reflectedLight.directDiffuse *= form; reflectedLight.indirectDiffuse *= form * mix(.45, 1., deep); reflectedLight.indirectSpecular *= deep; }`;
/* the same window for what is worn with the clothes: hats, head cloths, shoes, bags. Weaker, as they sit beside the face or were shaded for the old light (k = how much of it) */
export const sidelight = (k: number) => `{ vec3 form = mix(vec3(1.), mix(vec3(.47, .49, .60), vec3(1.26, 1.20, 1.12), smoothstep(-.46, .90, dot(normal, vec3(-.76, .38, .53)))), ${k.toFixed(2)}); reflectedLight.directDiffuse *= form; reflectedLight.indirectDiffuse *= form; }`;
/* the light edge of fuzzy cloth takes after the cloth's own colour, and dark cloth has less of it: white specks on navy wool looked like frost */
export const NAP = `{ float lm = dot(diffuseColor.rgb, vec3(.34)); material.sheenColor *= smoothstep(.15, .9, vTint.r) * mix(.40, 1., smoothstep(.0, .30, lm)) * mix(vec3(1.), diffuseColor.rgb / max(lm, .03), .5) * (1. - hard); }`;
/* the shirt that shows under a jacket or a vest (third colour), whatever the jacket is made of */
export const COTTON = `{ float w = mix(.5, n3(vRest * 900.) * .5 + n3(vRest * 380.) * .5, F(.0016)); diffuseColor.rgb *= mix(.97, 1.025, w); hb = w * .00012; hc = soft_(vRest, 26.) * .0005; }`;
/* the cloth of a piece that doesn't say what it is made of */
export const stuffOf = (kind: string, stuff?: Stuff): Stuff => stuff || (kind === "denim" || kind === "knit" || kind === "cord" ? kind : kind === "track" ? "nylon" : "twill");
