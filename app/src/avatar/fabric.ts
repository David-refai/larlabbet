/* What the clothes are made of. A row in the figure's list says which cloth it is (`stuff`, tools/avatar/build.py); every other question (colour, stripes, seams) is answered in shade.ts.
   Each cloth has a few lines for the shader, worked out per pixel from the place on the garment, so it stays sharp close up and calm from afar:
     wuv = metres round and along the body or the sleeve, vRest = the place in space, both on the garment as it was cut, so the threads follow the folds; px = metres to a pixel;
     hb = height of threads (fades out where they are thinner than the pixels), hc = height of small creases of about 2 cm (seen from further off), F(d) = how well a detail of d metres can be seen, R(d) = the same for rows that repeat every d metres: they must go sooner, or they turn into rings like the grain of wood.
   rough, gloss, sheen, fuzz, nap = how the light falls on it: how dull it is and how much it mirrors (1 = as glass and lacquer), and the soft light edge that woollen and brushed cloth has.
   Cloth is matt (David, 2026-12-24: less bright, a matt colour, no shine): only satin, and nylon a little, mirror the light. MATT below takes the last strength out of the dyes */
export type Stuff = "jersey" | "fleece" | "twill" | "denim" | "poplin" | "wool" | "nylon" | "satin" | "knit" | "cord" | "velvet" | "viscose";
type Cloth = {rough: number; gloss: number; sheen: number; fuzz: number; nap: number; code: string};

/* creases: n = how many to a metre, h = how high. Soft ones are waves, sharp ones have a ridge, as in crisp or thin cloth, but a rounded one: an edge looked like cut paper */
export const FABRIC_HEAD = `float hc; float px;
float F(float d){ return clamp(1.6 - px / d * 1.1, 0., 1.); }
float R(float d){ return clamp(1.9 - px / d * 4.5, 0., 1.); }
float soft_(vec3 p, float n){ return n3(p * vec3(n, n * 1.5, n)) * .65 + n3(p * vec3(n * 2.1, n * 2.7, n * 2.1) + 7.) * .35; }
/* uneven yarns: soft streaks a metres thick and l times as long. They are what makes cloth look like cloth from across the room, when the threads themselves can't be seen */
float yarn_(vec2 q, float a, float l){ return n2(vec2(q.x / a, q.y / (a * l) + n2(q / (a * 9.)) * 1.5)) * .55 + n2(vec2(q.x / (a * .55) + 31., q.y / (a * l * .5))) * .45; }
/* the uneven yarns of denim. They run straight up over the shoulders too, instead of gathering at the neck */
float slub_(vec2 q){ return n2(vec2(q.x * 250., q.y * 21.)) * .55 + n2(vec2(q.x * 520. + 40., q.y * 40.)) * .45; }
float ridge_(vec3 p, float n){ vec3 q = p * vec3(n, n * 1.5, n); q += (n3(q * .5 + 3.) - .5) * 1.2; vec2 c = 2. * vec2(n3(q), n3(q * 2.1 + 5.)) - 1.; c = 1.05 - sqrt(c * c + .035); return c.x * c.x * .7 + c.y * c.y * .3; }
`;
export const FABRICS: Record<Stuff, Cloth> = {
  /* T-shirts: rows of fine loops that run down the cloth */
  jersey: {rough: .95, gloss: .3, sheen: .5, fuzz: .1, nap: .55, code: `{ vec2 k = wuv / vec2(.00130, .0017); float c = abs(fract(k.x) - .5) * 2., v = abs(fract(k.y + c * .5) - .5) * 2., y = mix(.6, (1. - c * c * .8) * mix(.72, 1., v), R(.0013)), h = mix(.5, n3(vRest * 420.) * .5 + n3(vRest * 1100.) * .5, F(.0016)), s = mix(.5, yarn_(wuv, .0023, 5.) * .6 + yarn_(wuv.yx + 5., .0026, 3.5) * .4, F(.0040));
    diffuseColor.rgb *= mix(.90, 1.06, y) * mix(.945, 1.05, h) * (1. + (s - .5) * .38); hb = y * .00020 + h * .00010; hc = soft_(vRest, 30.) * .0010 + s * .00034; }`},
  /* hoodies, sweat suits: light and dark fibres spun together (most in grey), brushed and thick, with soft creases */
  fleece: {rough: 1, gloss: .2, sheen: .9, fuzz: .18, nap: .5, code: `{ float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), lo = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)), grey = 1. - smoothstep(.05, .35, (hi - lo) / max(hi, .02)), a = n2(wuv * vec2(1050., 330.)), b = n2(wuv.yx * vec2(620., 1500.) + 9.), f = a * .6 + b * .4, m = n3(vec3(wuv * vec2(210., 95.), 4.)) * .6 + n3(vRest * 330.) * .4;
    diffuseColor.rgb *= 1. + (smoothstep(.30, .72, f) - .5) * mix(.18, .26, grey) * F(.0014) + (smoothstep(.22, .78, m) - .5) * mix(.13, .18, grey) * F(.0050); hb = f * .00022; hc = soft_(vRest, 24.) * .0012 + m * .00040; }`},
  /* chinos and jackets: slanting lines, a dry and even surface */
  twill: {rough: .95, gloss: .35, sheen: .4, fuzz: .08, nap: .6, code: `{ float k = (wuv.x + wuv.y) / .00125, tw = sin(k * 6.2832) * clamp(1.5 - fwidth(k) * 3.2, 0., 1.), t = mix(.5, n3(vRest * 900.) * .5 + n3(vRest * 340.) * .5, F(.0018)), k2 = (wuv.x + wuv.y) / .0046, wide = sin(k2 * 6.2832 + n2(wuv * 90.) * 1.2) * clamp(1.7 - fwidth(k2) * 3.4, 0., 1.), m = mix(.5, yarn_(vec2(wuv.x + wuv.y, wuv.y - wuv.x) * .7071, .0024, 3.5), F(.0040));
    diffuseColor.rgb *= mix(.93, 1.06, t) * (1. + .07 * tw + .04 * wide) * (1. + (m - .5) * .15); hb = t * .00015 + tw * .00008; hc = ridge_(vRest, 30.) * .0005 + m * .00014 + wide * .00006; }`},
  /* jeans: the threads are drawn in shade.ts together with what is sewn. Here come uneven yarns that show from further off, and the lighter, rubbed ridges of the folds */
  denim: {rough: .96, gloss: .3, sheen: .25, fuzz: .08, nap: .6, code: `{ float y = slub_(wuv), top = smoothstep(.93, 1., vTint.r); if (!arm && vRest.y > 1.05) y = mix(y, slub_(vec2(vRest.x, wuv.y)), smoothstep(1.05, 1.13, vRest.y)); diffuseColor.rgb *= 1. + (y - .5) * .20 * F(.0040); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.16 + .035, top * (.35 + .65 * y) * .6); hc = ridge_(vRest, 30.) * .0010; }`},
  /* shirts and blouses: thin, smooth and crisp, with small sharp creases */
  poplin: {rough: .9, gloss: .4, sheen: .3, fuzz: .08, nap: .5, code: `{ vec2 k = wuv / .00075; float w = sin(k.x * 6.2832) * sin(k.y * 6.2832) * clamp(1.5 - max(fwidth(k.x), fwidth(k.y)) * 3.2, 0., 1.), t = mix(.5, n3(vRest * 800.), F(.0014)), a = mix(.5, yarn_(wuv, .0020, 7.), F(.0036)), b = mix(.5, yarn_(wuv.yx + 3., .0020, 7.), F(.0036)); diffuseColor.rgb *= mix(.965, 1.03, t) * (1. + .035 * w) * (1. + (a + b - 1.) * .19); hb = t * .00008 + w * .00004; hc = ridge_(vRest, 36.) * .00045 + (a + b) * .00014; }`},
  /* coats: felted wool, mottled and fuzzy, with a few light hairs */
  wool: {rough: 1, gloss: .15, sheen: 1, fuzz: .17, nap: .45, code: `{ float lt = smoothstep(.10, .55, dot(diffuseColor.rgb, vec3(.34))), a = n3(vRest * 130.), b = n3(vRest * 380.), c = n3(vRest * 1200.), fl = smoothstep(.60, .80, n3(vec3(wuv * vec2(900., 260.), 1.)) * .6 + n3(vRest * 1500.) * .4); diffuseColor.rgb *= 1. + (a * .5 + b * .5 - .5) * mix(.34, .15, lt) * F(.0060) + (c - .5) * mix(.16, .10, lt) * F(.0012); diffuseColor.rgb += (diffuseColor.rgb * .5 + .02) * fl * .40 * F(.0016); hb = (b * .00030 + c * .00012); hc = soft_(vRest, 18.) * .0010 + a * .0004; }`},
  /* puffers, bombers, track suits: smooth and a little shiny, a fine net woven in, many small sharp creases */
  nylon: {rough: .74, gloss: .6, sheen: 0, fuzz: 0, nap: .5, code: `{ vec2 k = wuv / .0046, e = fwidth(k); vec2 g = smoothstep(.07 + e, .04 - e * .5, abs(fract(k) - .5)); float n = max(g.x, g.y) * clamp(1.5 - max(e.x, e.y) * 3.2, 0., 1.); diffuseColor.rgb *= 1. - .055 * n; hb = n * .00003; hc = ridge_(vRest, 13.) * .0011 + ridge_(vRest, 32.) * .00022; }`},
  /* party clothes: smooth, the light glides over it */
  satin: {rough: .4, gloss: 1, sheen: .6, fuzz: .24, nap: .3, code: `{ float t = n2(vec2(wuv.x * 900., wuv.y * 60.)); diffuseColor.rgb *= mix(.98, 1.02, mix(.5, t, F(.0012))); hb = t * .00003; hc = soft_(vRest, 16.) * .0007; }`},
  /* summer dresses: soft, falls well, a faint sheen */
  viscose: {rough: .82, gloss: .5, sheen: .5, fuzz: .14, nap: .42, code: `{ float t = mix(.5, n2(vec2(wuv.x * 1100., wuv.y * 240.)) * .6 + n3(vRest * 700.) * .4, F(.0013)); diffuseColor.rgb *= mix(.965, 1.03, t); hb = t * .00006; hc = soft_(vRest, 22.) * .0006; }`},
  /* jumpers: the stitches are drawn in shade.ts. Wool that stands out a little round them */
  knit: {rough: 1, gloss: .2, sheen: .9, fuzz: .18, nap: .5, code: `{ float h = n3(vRest * 700.) * .5 + n3(vRest * 1500.) * .5; diffuseColor.rgb *= 1. + (h - .5) * .20 * F(.0014); hb += h * .00012; hc = soft_(vRest, 20.) * .0008; }`},
  /* velvet: a deep pile, darker where it faces you and brighter where it turns away */
  velvet: {rough: 1, gloss: .15, sheen: 1, fuzz: .42, nap: .32, code: `{ float fr = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), w = n3(vRest * 2400.) * .5 + n3(vRest * 1000.) * .5; diffuseColor.rgb *= mix(.68, 1.22, pow(fr, 1.4)) * mix(.96, 1.04, mix(.5, w, F(.0012))); hb = w * .00006; hc = soft_(vRest, 18.) * .0007; }`},
  cord: {rough: 1, gloss: .25, sheen: .8, fuzz: .17, nap: .5, code: `{ float h = n3(vRest * 700.); diffuseColor.rgb *= 1. + (h - .5) * .10 * F(.0014); hc = soft_(vRest, 22.) * .0008; }`},
};
/* the light on cloth. The lamps of the stage stand rather far in front, which suits a face, but cloth looked like dough in one flat colour. So it is lit as from one large window at the side (`normal` is
   in the camera's space): a light side and a cooler, shaded one, on the whole figure and in every fold and crease, and the light from all round fades in the folds and under edges */
export const SIDELIGHT = `{ float sd = dot(normal, vec3(-.76, .38, .53)), deep = smoothstep(.0, .95, vTint.r); vec3 form = mix(vec3(.47, .49, .60), vec3(1.20, 1.19, 1.17), smoothstep(-.46, .90, sd));
  reflectedLight.directDiffuse *= form; reflectedLight.indirectDiffuse *= form * mix(.45, 1., deep); reflectedLight.indirectSpecular *= deep; }`;
/* the same window for what is worn with the clothes: hats, head cloths, shoes, bags. Weaker, as they sit beside the face or were shaded for the old light (k = how much of it) */
export const sidelight = (k: number) => `{ vec3 form = mix(vec3(1.), mix(vec3(.47, .49, .60), vec3(1.26, 1.20, 1.12), smoothstep(-.46, .90, dot(normal, vec3(-.76, .38, .53)))), ${k.toFixed(2)}); reflectedLight.directDiffuse *= form; reflectedLight.indirectDiffuse *= form; }`;
/* the light edge of fuzzy cloth takes after the cloth's own colour, and dark cloth has less of it: white specks on navy wool looked like frost */
export const NAP = `{ float lm = dot(diffuseColor.rgb, vec3(.34)); material.sheenColor *= smoothstep(.15, .9, vTint.r) * mix(.40, 1., smoothstep(.0, .30, lm)) * mix(vec3(1.), diffuseColor.rgb / max(lm, .03), .5) * (1. - hard); }`;
/* a little grey in every dye and a little less light: the colours of the page are for small dots, on a whole garment they looked like plastic. Dark cloth is never quite black: the last number is the light that its own fluff throws back, so that folds and seams still show. Buttons and zips keep their colour */
export const MATT = `if (hard < .5) { float g_ = dot(diffuseColor.rgb, vec3(.26, .62, .12)); diffuseColor.rgb = mix(vec3(g_), diffuseColor.rgb, .80) * .90 + .012; }`;
/* the shirt that shows under a jacket or a vest (third colour), whatever the jacket is made of */
export const COTTON = `{ float w = mix(.5, n3(vRest * 900.) * .5 + n3(vRest * 380.) * .5, F(.0016)); diffuseColor.rgb *= mix(.97, 1.025, w); hb = w * .00012; hc = soft_(vRest, 26.) * .0005; }`;
/* the threads of denim that is not trousers (those have theirs in shade.ts): slanting lines, with the light threads from the wrong side showing between them */
export const TWILL = `{ float k = (wuv.x + wuv.y * .85) / .00115, tw = sin(k * 6.2832) * clamp(1.5 - fwidth(k) * 3.2, 0., 1.), sp = n2(vec2(wuv.x / .00036, wuv.y / .0013)); diffuseColor.rgb *= 1. + .13 * tw; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .6 + .13, smoothstep(.35, .95, sp + .16 * tw) * .42 * F(.0011)); hb = tw * .00014; }`;
/* the cloth of a piece that doesn't say what it is made of */
export const stuffOf = (kind: string, stuff?: Stuff): Stuff => stuff || (kind === "denim" || kind === "knit" || kind === "cord" ? kind : kind === "track" ? "nylon" : "twill");
