/* Everything that is drawn rather than sculpted: the face (lips, lids, brows, freckles, beard), the eyes, and the strands of the hair.
   The pictures are made on the device for the chosen look, so a new brow or lip colour costs nothing to download. */
import * as THREE from "three";
import type {Look3} from "./look";
import {cheeks, freckles, lids, moles, stickOf, type Face} from "./makeup";

/* places on the face picture (0..1, left half of the figure), measured on the start face by tools/avatar */
/* rings = the points round the eye, 36 in each: the edge against the eyeball, the lid's edge (1, 2), the lid (3), the fold (4, 5) and the skin above it (6); ink = the upper side of the dark line for each kind of eye */
export type Marks = {mid: number[]; rings: number[][][]; ink: number[][][]; lipU: number[][]; lipL: number[][]; slit: number[][]; nostril: number[][]; brow: number[][]; noses: number[][]};
/* one kind of eye: the middle and the radius of the eyeball, and in radii: the iris, and the opening between the lids (outwards, up) */
export type Eye = {c: number[]; r: number; iris: number; open: number[][]};
const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export const mix = (a: string, b: string, k: number) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
export const rgba = (h: string, a: number) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; };
/* the colour of the dark line along the lids: brown on fair skin, nearly black on dark skin */
export const inkOf = (skin: string) => mix(skin, "#28150d", .9);
/* the same random numbers every time */
export const dice = (s: number) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export type G = CanvasRenderingContext2D;
export type Pt = [number, number];
/* a soft edge that works in every browser: the shape is drawn outside the picture and only its shadow lands on it */
export const soft = (g: G, blur: number, colour: string, draw: () => void) => { g.save(); g.shadowColor = colour; g.shadowBlur = blur; g.shadowOffsetX = 6000; g.translate(-6000, 0); g.fillStyle = g.strokeStyle = "#000"; draw(); g.restore(); };
export const curve = (g: G, p: Pt[], close = false) => { g.beginPath(); g.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(...p[p.length - 1]); if (close) g.closePath(); };
export const at = (p: Pt[], t: number): Pt => { const x = Math.max(0, Math.min(.99999, t)) * (p.length - 1), i = Math.floor(x), f = x - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f]; };
/* the eye: white with a soft shadow from the lids, a coloured iris with fibres and a dark ring, and a glint. side = 1 for the figure's left eye, -1 for its right */
export type EyePictures = {under: THREE.Texture; iris: THREE.Texture; over: THREE.Texture};
/* how wide the picture of the iris is (in radii of the eyeball): a little wider than the iris itself */
const EYE_N = 640, EYE_K = EYE_N / 2.02; export const irisRoom = (eye: Eye) => Math.ceil(eye.iris * EYE_K * 1.12) * 2 / EYE_K;
export function eyePicture(hex: string, eye: Eye, side: number): EyePictures {
  const N = EYE_N, sheet = (n: number) => { const c = document.createElement("canvas"); c.width = c.height = n; return c.getContext("2d")!; }, m = N / 2, K = EYE_K, r = dice(3), at = eye.open.map(([x, y]): Pt => [m + side * x * K, m - y * K]);
  /* the white of the eye with the shade along the lids and the pink corner */
  let g = sheet(N); g.fillStyle = "#fbf9f7"; g.fillRect(0, 0, N, N);
  const inn = at[16], top = [34, 35, ...Array(17).keys()].map(i => at[i]), low = Array.from({length: 19}, (_, i) => at[16 + i]), loop = [...top, ...low.slice(1, -1)];
  soft(g, .11 * K, "rgba(92,64,60,.42)", () => { g.lineWidth = .10 * K; g.lineJoin = "round"; g.beginPath(); loop.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.stroke(); });
  soft(g, .05 * K, "rgba(222,128,116,.85)", () => { g.beginPath(); g.ellipse(inn[0] + side * .015 * K, inn[1], .060 * K, .040 * K, side * .5, 0, 7); g.fill(); });
  /* the iris with its pupil, on a sheet of its own that the eye turns */
  const under = g.canvas, R = eye.iris * K, I = Math.round(irisRoom(eye) * K), o = I / 2, dark = mix(hex, "#0a0606", .78); g = sheet(I); const i = g.createRadialGradient(o, o + R * .55, R * .05, o, o, R);
  soft(g, .02 * K, rgba(dark, .8), () => { g.beginPath(); g.arc(o, o, R, 0, 7); g.fill(); });
  i.addColorStop(0, mix(hex, "#ffd9a0", .34)); i.addColorStop(.5, hex); i.addColorStop(.82, mix(hex, "#0a0606", .36)); i.addColorStop(1, dark); g.fillStyle = i; g.beginPath(); g.arc(o, o, R, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(o, o, R * .95, 0, 7); g.clip();
  for (let k = 0; k < 170; k++) { const a = r() * 6.283, l = .62 + .34 * r(); g.strokeStyle = r() < .55 ? rgba(mix(hex, "#fff2d0", .7), .08 + .14 * r()) : rgba(dark, .12 + .16 * r()); g.lineWidth = (.0032 + .0064 * r()) * K; g.beginPath(); g.moveTo(o + Math.cos(a) * R * .46, o + Math.sin(a) * R * .46); g.lineTo(o + Math.cos(a + .06 * (r() - .5)) * R * l, o + Math.sin(a) * R * l); g.stroke(); }
  g.restore();
  soft(g, .012 * K, "#0b0708", () => { g.beginPath(); g.arc(o, o, R * .50, 0, 7); g.fill(); });
  /* what lies over the white and the iris alike and goes with the lid, not with the eye: the upper lid's own shadow */
  const iris = g.canvas; g = sheet(N);
  soft(g, .13 * K, "rgba(40,18,16,.62)", () => { g.lineWidth = .11 * K; g.lineCap = "round"; g.beginPath(); top.forEach((q, i) => i ? g.lineTo(q[0], q[1] - .02 * K) : g.moveTo(q[0], q[1] - .02 * K)); g.stroke(); });
  /* they are laid on each other as on a canvas, so the colours stay as they are drawn (sRGB) until all three are together (`lookOf`) */
  const pic = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.anisotropy = 4; return t; }; return {under: pic(under), iris: pic(iris), over: pic(g.canvas)};
}
/* the material of an eyeball: `uv` = the place between the lids, which goes with them, `look` = the place on the iris, which goes with where the eye is turned. The glints lie over it all and stay
   where the light is: `glint` = the middle of the large one and its two radii, `spark` = the middle of the small one below it and its radius, `ball` = the radius of the eyeball (metres) */
export type EyeUniforms = {iris: {value: THREE.Texture | null}; over: {value: THREE.Texture | null}; glint: {value: THREE.Vector4}; spark: {value: THREE.Vector3}; ball: {value: number}};
export function eyeMaterial() {
  const m = new THREE.MeshPhysicalMaterial({roughness: .30, specularIntensity: .45, clearcoat: .30, clearcoatRoughness: .10, envMapIntensity: .5}), u: EyeUniforms = {iris: {value: null}, over: {value: null}, glint: {value: new THREE.Vector4()}, spark: {value: new THREE.Vector3()}, ball: {value: 1}}; m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 look; varying vec4 vLook; uniform float ball;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLook = vec4(look, position.xy / ball);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D iris; uniform sampler2D over; uniform vec4 glint; uniform vec3 spark; varying vec4 vLook;").replace("#include <map_fragment>", `vec3 eye = texture2D(map, vMapUv).rgb; vec4 on = texture2D(iris, vLook.xy); on *= step(abs(vLook.x - .5), .5) * step(abs(vLook.y - .5), .5); eye = eye * (1. - on.a) + on.rgb;
      on = texture2D(over, vMapUv); eye = eye * (1. - on.a) + on.rgb;
      vec2 g = vLook.zw - glint.xy; g = vec2(.8776 * g.x + .4794 * g.y, .8776 * g.y - .4794 * g.x) / glint.zw; float far = length(g), w = max(fwidth(far), .01) * .75; eye = mix(eye, vec3(1.), .94 * (1. - smoothstep(1. - w, 1. + w, far)));
      far = length(vLook.zw - spark.xy); w = fwidth(far) * .75 + .011; eye = mix(eye, vec3(1.), .40 * (1. - smoothstep(spark.z - w, spark.z + w, far))); diffuseColor.rgb *= sRGBTransferEOTF(vec4(eye, 1.)).rgb;`);
  };
  m.customProgramCacheKey = () => "eye"; return m;
}

/* a line that swells and thins */
export const swell = (g: G, p: Pt[], w: (t: number) => number, n = 40) => { const a: Pt[] = [], b: Pt[] = []; for (let i = 0; i <= n; i++) { const t = i / n, q = at(p, t), q0 = at(p, t - .02), q1 = at(p, t + .02), dx = q1[0] - q0[0], dy = q1[1] - q0[1], l = Math.hypot(dx, dy) || 1, k = w(t) / 2; a.push([q[0] - dy / l * k, q[1] + dx / l * k]); b.unshift([q[0] + dy / l * k, q[1] - dx / l * k]); } g.beginPath(); a.concat(b).forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); };

/* what is painted for each kind of eye: how strong the fold is, how pale (below 0: how rosy) the lid is, how dark the line below the eye;
   arch = the soft shade from the nose over the eye to the temple: how high above the iris, and how dark at the nose, at the top and at the temple; puff = the light on a lid without a fold: how high, how strong */
type Lid = {fold: number; lid: number; bag: number; arch: [number, number, number, number]; puff?: [number, number]};
const LIDS: Lid[] = [
  {fold: .75, lid: .30, bag: .16, arch: [32, .30, .16, 0]}, {fold: .75, lid: .30, bag: .12, arch: [43, .30, .22, .06]}, {fold: 0, lid: 0, bag: .08, arch: [29, .18, .10, 0], puff: [16, .34]}, {fold: .22, lid: 0, bag: .40, arch: [33, .50, .46, .26], puff: [21, .46]}, {fold: .75, lid: .30, bag: .18, arch: [33, .32, .18, 0]},
  {fold: .85, lid: .16, bag: .36, arch: [32, .62, .30, .04]}, {fold: .95, lid: -.10, bag: .85, arch: [30, .85, .80, .60]}, {fold: 0, lid: 0, bag: .08, arch: [27, .18, .10, 0], puff: [14, .32]}, {fold: .70, lid: -.30, bag: .55, arch: [37, .48, .40, .14]}, {fold: .75, lid: .30, bag: .10, arch: [48, .32, .24, .08]},
  /* 2026-12-23: small, small round, smiling, fox (no fold, tilted up), prominent */
  {fold: .75, lid: .30, bag: .14, arch: [26, .28, .14, 0]}, {fold: .70, lid: .30, bag: .10, arch: [27, .26, .14, 0]}, {fold: .75, lid: .30, bag: .16, arch: [32, .30, .16, 0]}, {fold: 0, lid: 0, bag: .08, arch: [30, .18, .10, 0], puff: [15, .30]}, {fold: .55, lid: .36, bag: .14, arch: [34, .30, .18, .04]},
];
/* brows, one row per shape in look.ts BROWS (David's sheet of ten, 2026-12-23):
   w = thickness, arch = height of the arch (share of the length), peak = where along the brow it is highest (0 at the nose, 1 at the tail),
   sharp = 0 a round bow .. 1 an angle, tilt = how much lower the start by the nose sits, len = length,
   head = 0 a soft fading start .. 1 a square start, body = where the tail starts to thin, tail = how thick the very end stays,
   fluff = loose hairs over the edge, join = sparse hairs that run on towards the middle,
   and for the newer looks (2026-12-23): lift = hairs combed upwards (laminated brows), fill = how strong the soft shape under the hairs is,
   crisp = sharp single strokes (hair-stroke brows), slits = shaved gaps near the tail */
type Brow = {w: number; arch: number; peak: number; sharp: number; tilt: number; len: number; head: number; body: number; tail: number; fluff: number; join: number; lift: number; fill: number; crisp: number; slits: number};
const B = (w: number, arch: number, peak: number, sharp: number, tilt: number, len: number, head: number, body: number, tail: number, fluff = 0, join = 0, more: Partial<Brow> = {}): Brow => ({w, arch, peak, sharp, tilt, len, head, body, tail, fluff, join, lift: 0, fill: 1, crisp: 0, slits: 0, ...more});
const BROW: Brow[] = [
  B(1.00, .110, .64, .35, .03, 1.00, .25, .50, .16),          /* 1 Mjuka: a soft arch that thins to a fine tail */
  B(.92, .150, .52, 0, -.01, 1.00, .15, .45, .26),            /* 4 Böjda: a round bow */
  B(1.55, .065, .70, .55, .02, 1.00, .95, .70, .42, .15),     /* 9 Kraftiga: thick and full with a square start */
  B(1.00, .030, .62, 0, .00, 1.00, .45, .64, .34),            /* 2 Raka: straight, even thickness */
  B(.50, .115, .60, .25, .02, 1.02, .10, .40, .14),           /* 6 Tunna: a thin line with a soft arch */
  B(.86, .215, .62, .95, .07, 1.00, .30, .42, .12),           /* 3 Höga: a high, sharp arch */
  B(1.45, .095, .60, .20, .02, 1.02, .40, .60, .34, 1),       /* 5 Buskiga: thick and fluffy */
  B(1.25, .190, .80, 1, .10, 1.00, .60, .76, .04),            /* 7 Vinklade: rises in a straight line to a pointed corner */
  B(.80, .018, .60, 0, -.01, .97, .35, .62, .40),             /* 8 Platta: flat and calm, a little thinner */
  B(1.42, .055, .62, .20, .01, 1.03, .55, .62, .34, .75, 1),  /* 10 Sammanvuxna: full and almost meeting over the nose */
  B(1.30, .085, .66, .30, .02, 1.02, .45, .62, .30, 0, 0, {lift: 1, fill: .45, crisp: .7}),   /* Lyfta: laminated, every hair combed straight up and out, the lines show */
  B(1.25, .080, .64, .25, .02, 1.02, .30, .60, .28, .45, 0, {lift: .6, fill: .30, crisp: .3}), /* Fluffiga: soft laminated, airy and feathery */
  B(1.05, .105, .64, .35, .03, 1.00, .30, .52, .18, 0, 0, {fill: .28, crisp: 1}),            /* Hårstrå: few, sharp hair strokes on bare skin */
  B(1.10, .090, .64, .35, .02, 1.00, .40, .58, .26, 0, 0, {slits: 1}),                       /* Ett snitt: one shaved gap near the tail */
  B(1.10, .090, .64, .35, .02, 1.00, .40, .58, .26, 0, 0, {slits: 2})];                      /* Två snitt: two shaved gaps */
/* how high the arch is at t (0..1) for a round bow (sharp 0) or an angle (sharp 1), highest at the peak */
const bow = (t: number, b: Brow) => { const p = b.peak, round = Math.sin(Math.PI * (t < p ? t / p * .5 : .5 + (t - p) / (1 - p) * .5)), corner = t < p ? t / p : 1 - ((t - p) / (1 - p)) ** 1.25; return round * (1 - b.sharp) + Math.max(0, corner) * b.sharp; };
const smoothstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export type FaceColours = {c: string; lip: string; blush: string; hair: string};
export function facePicture(l: Look3, k: Marks, col: FaceColours, N = 1024) {
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = N; return [c, c.getContext("2d")!] as const; }, [c, g] = mk(), [c2, h] = mk(), u = N / 1024, r = dice(11);
  const P = (p: number[][], s = 1): Pt[] => p.map(q => [(s > 0 ? q[0] : 1 - q[0]) * N, (1 - q[1]) * N]);
  g.fillStyle = col.c; g.fillRect(0, 0, N, N); h.fillStyle = "rgb(128,0,0)"; h.fillRect(0, 0, N, N);
  const dark = mix(col.c, "#5a1a10", .62), warm = mix(col.c, col.blush, .9), both = (f: (s: number) => void) => { f(1); f(-1); };
  const spot = (x: number, y: number, rx: number, ry: number, cl: string, a: number) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, rgba(cl, a)); q.addColorStop(.5, rgba(cl, a * .55)); q.addColorStop(1, rgba(cl, 0)); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  /* living skin: patches of slightly different colour, never one flat tone */
  for (let i = 0; i < 260; i++) spot(r() * N, r() * N, (18 + 50 * r()) * u, (18 + 50 * r()) * u, r() < .5 ? warm : mix(col.c, "#fff3dc", .5), .05 + .05 * r());
  const lips = stickOf(l, col.c, col.lip) || (l.gloss ? col.lip : mix(col.c, col.lip, .66)), lid = P(k.rings[2]), ex = lid.reduce((a, q) => a + q[0], 0) / lid.length, ey = lid.reduce((a, q) => a + q[1], 0) / lid.length, [nw, nu, nz = 1, nr = 1] = k.noses[l.nose] || [1, 0], NS = (s: number): Pt => { const q = P(k.nostril, 1)[0]; return [N / 2 + s * (q[0] - N / 2) * nw, q[1] - nu * N]; }, ns = NS(1), slit = P(k.slit), my = slit[0][1], mid = N / 2;
  both(s => { const x = s > 0 ? ex : N - ex; spot(x + s * 26 * u, ey + 118 * u, 108 * u, 80 * u, col.blush, .57); spot(x, ey - 20 * u, 118 * u, 90 * u, mix(col.c, "#8c3a2c", .5), .13); const ix = x - s * (Math.max(...lid.map(q => q[0])) - Math.min(...lid.map(q => q[0]))) / 2, hollow = mix(col.c, "#7a2f22", .55);
    spot(ix - s * 6 * u, ey - 26 * u, 44 * u, 62 * u, hollow, .42); spot(x, ey - 52 * u, 104 * u, 34 * u, hollow, .26); });      /* the hollow between the eye and the nose, and under the brow (David 2026-12-30) */
  spot(mid, ns[1] - 14 * u, 52 * u, 38 * u, col.blush, .64); spot(mid, my + 74 * u, 74 * u, 30 * u, col.blush, .36); spot(mid, ey - 150 * u, 190 * u, 80 * u, mix(col.c, "#fff2d8", .6), .25); spot(mid, ey + 24 * u, 22 * u, 70 * u, mix(col.c, "#fff6e4", .7), .28);
  /* makeup and freckles (makeup.ts) */
  const F: Face = {g, h, N, u, l, c: col.c, P, rings: k.rings, mid: [mid, ey], eye: [ex, ey], nose: ns, mouth: my, corner: s => P(k.slit, s).pop()!};
  cheeks(F); if (l.freck) freckles(F, r);
  /* nose: two nostrils and the soft shade under the tip */
  soft(g, 16 * u, rgba(dark, .5), () => { g.beginPath(); g.ellipse(mid, ns[1] + 7 * u, 26 * u * (.4 + .6 * nz), 6 * u, 0, 0, 7); g.fill(); });
  both(s => { const [x, y] = NS(s); soft(g, 5 * u, rgba(mix(dark, "#2a0806", .55), .95), () => { g.beginPath(); g.ellipse(x, y, 7.5 * u * nz, 3.6 * u * nz * nr, s * -.35, 0, 7); g.fill(); }); });
  /* lips */
  const L1 = P(k.lipU), R1 = P(k.lipU, -1), L2 = P(k.lipL), R2 = P(k.lipL, -1), upper = [...R1.slice().reverse(), ...L1.slice(1)], lower = [...R2.slice().reverse(), ...L2.slice(1)], line = [...P(k.slit, -1).reverse(), ...slit.slice(1)];
  const ring = [...upper, ...lower.slice().reverse()];
  soft(g, 10 * u, rgba(lips, .5), () => { curve(g, ring, true); g.fill(); }); soft(g, 5 * u, rgba(lips, .62), () => { curve(g, ring, true); g.fill(); });
  g.save(); curve(g, ring, true); g.clip();
  soft(g, 14 * u, rgba(mix(lips, "#5a1420", .55), .55), () => { curve(g, [...upper, ...line.slice().reverse()], true); g.fill(); });
  soft(g, 12 * u, rgba(mix(lips, "#fff0ea", .55), .55), () => { g.beginPath(); g.ellipse(mid, (my + lower[lower.length >> 1][1]) / 2 + 2 * u, 34 * u, 6 * u, 0, 0, 7); g.fill(); });
  for (let i = 0; i < 70; i++) { const x = mid + (r() - .5) * 190 * u, y = my + (r() - .4) * 34 * u; g.strokeStyle = rgba(mix(lips, "#5a1420", .6), .10); g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x - mid) * .05, y + 14 * u); g.stroke(); }
  g.restore();
  h.save(); curve(h, ring, true); h.clip(); h.fillStyle = l.gloss ? "rgb(128,190,255)" : "rgb(128,60,255)"; h.fillRect(0, 0, N, N); h.restore();
  g.fillStyle = rgba(mix(lips, "#3a0a10", .75), .9); swell(g, line, t => (1.2 + 3.4 * Math.sin(Math.PI * t) ** .6) * u);
  both(s => { const e = P(k.slit, s).pop()!; soft(g, 7 * u, rgba(dark, .75), () => { g.beginPath(); g.arc(e[0], e[1], 4 * u, 0, 7); g.fill(); }); });
  /* lids: the fold, the shade round the eye, a dark line that is thickest at the outer corner, and a moist light edge below */
  const e = LIDS[l.eye] || LIDS[0], TOP = [34, 35, ...Array(17).keys()], LOW = Array.from({length: 19}, (_, i) => 16 + i), ink = inkOf(col.c), st = .0025 * N, [ix, iy] = P([k.mid])[0];
  both(s => {
    const ring = (j: number, on: number[]) => { const p = P(k.rings[j], s); return on.map(i => p[i]); }, cut = (p: Pt[], a: number, b: number) => Array.from({length: 31}, (_, i) => at(p, a + (b - a) * i / 30)), edge = ring(0, TOP), fold = ring(4, TOP), line = P(k.ink[l.eye] || k.ink[0], s), low = ring(0, LOW), rim = ring(2, LOW), bag = ring(4, LOW);
    const put = (x: number, y: number): Pt => [(s > 0 ? ix : N - ix) + s * x * st, iy - y * st], [up, a0, a1, a2] = e.arch, bow: Pt[] = [[-34, -9], [-34, up * .22], [-30, up * .62], [-20, up * .92], [-4, up * 1.04], [14, up * .98], [30, up * .72], [40, up * .34], [42, -4]].map(([x, y]) => put(x, y));
    /* the arch is laid in short overlapping pieces, so that it can be darker at one end than at the other */
    for (let i = 0; i <= 24; i++) { const t = i / 24, q = at(bow, t), a = (t < .5 ? a0 + (a1 - a0) * t * 2 : a1 + (a2 - a1) * (t * 2 - 1)) * Math.min(1, t * 8, (1 - t) * 8); if (a > 0) spot(q[0], q[1], 15 * st, 13 * st, dark, a * .30); }
    if (e.puff) { const [x, y] = put(4, e.puff[0]); spot(x, y, 33 * st, 11 * st, mix(col.c, "#fff0e0", .6), e.puff[1]); }
    if (e.lid) soft(g, 6 * u, rgba(e.lid > 0 ? mix(col.c, "#fff0e6", .5) : mix(mix(col.c, col.blush, .6), "#ffe9e2", .22), Math.abs(e.lid) * (e.lid < 0 ? 2.4 : 1)), () => { curve(g, [...edge, ...fold.slice().reverse()], true); g.fill(); });
    if (e.fold) { soft(g, 7 * u, rgba(dark, .55 * e.fold), () => swell(g, cut(fold, .04, .94), t => 5 * u * Math.sin(Math.PI * t) ** .5)); soft(g, 2 * u, rgba(mix(dark, "#3a1410", .25), .80 * e.fold), () => swell(g, cut(fold, .05, .92), t => 2.1 * u * Math.sin(Math.PI * t) ** .6)); }
    if (e.bag) soft(g, 12 * u, rgba(dark, .6 * e.bag), () => swell(g, cut(bag, .10, .88), t => 7 * u * Math.sin(Math.PI * t) ** .7));
    soft(g, 5 * u, rgba(mix(col.c, col.lip, .5), .34), () => { curve(g, [...low, ...rim.slice().reverse()], true); g.fill(); });
    soft(g, 2.5 * u, rgba(mix(col.c, "#fff4ee", .72), .75), () => swell(g, cut(rim, .06, .92), () => 2.4 * u));
    if (l.lash || l.lashK) { g.strokeStyle = "#120907"; g.lineWidth = 3 * u; g.lineJoin = "round"; curve(g, edge.slice(2, 17)); g.stroke(); return; } /* the lashes bring a line of their own (lashes.ts); only the very edge of the lid is dark here */
    soft(g, 4 * u, rgba(ink, .40), () => swell(g, cut(line, 0, .8), t => (5 - 4 * t) * u));
    g.fillStyle = ink; curve(g, [...line, ...edge.slice().reverse()], true); g.fill(); g.strokeStyle = ink; g.lineWidth = 2.2 * u; g.lineJoin = "round"; curve(g, edge.slice(0, 17)); g.stroke();
    soft(g, 3 * u, rgba(ink, .5), () => swell(g, cut(low, .74, 1), t => (.6 + 2 * t) * u));
  });
  lids(F);
  /* brows: a soft shape that fades in by the nose, and hundreds of hairs that grow up at the start and outwards along the rest */
  /* a light brow on dark skin is darkened until it is clearly darker than the skin, else it disappears (blond hair on the darkest skin) */
  const lum = (h: string) => { const [a, b, c] = rgb(h); return (.3 * a + .59 * b + .11 * c) / 255; }, br0 = mix(col.hair, "#1a0f0b", .25), need = lum(col.c) - .12;
  let dk = 0; while (dk < .9 && lum(mix(br0, "#1a0f0b", dk)) > need) dk += .05;
  const br = mix(br0, "#1a0f0b", dk), bb = BROW[l.brow] || BROW[0], [cb, gb] = mk();
  both(s => {
    const base = P(k.brow, s), p0 = base[0], p1 = base[base.length - 1], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * bb.len, ux = (p1[0] - p0[0]) / Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), uy = (p1[1] - p0[1]) / Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    /* the middle line: the measured start and direction, our own arch, and the start pulled down for tilted shapes */
    const line: Pt[] = []; for (let i = 0; i <= 48; i++) { const t = i / 48; line.push([p0[0] + ux * L * t, p0[1] + uy * L * t - bb.arch * 1.7 * L * bow(t, bb) + bb.tilt * L * (1 - t) ** 1.4]); }
    if (bb.sharp > .5) for (let n = 0; n < 2; n++) for (let i = 1; i < line.length - 1; i++) line[i] = [(line[i - 1][0] + 2 * line[i][0] + line[i + 1][0]) / 4, (line[i - 1][1] + 2 * line[i][1] + line[i + 1][1]) / 4];
    const W = 31 * u * bb.w, rise = .02 + .10 * (1 - bb.head);
    const wide = (t: number) => W * (bb.head > .6 ? .82 + .18 * smoothstep(0, rise, t) : Math.sqrt(smoothstep(-.02, rise, t)) * (.62 + .38 * smoothstep(0, .30, t))) * (1 - (1 - bb.tail) * smoothstep(bb.body, 1.02, t) ** 1.1);
    gb.clearRect(0, 0, N, N);
    soft(gb, 5 * u, rgba(br, .72 * bb.fill), () => swell(gb, line, t => wide(t) * .94, 60)); soft(gb, 2 * u, rgba(br, .80 * bb.fill), () => swell(gb, line, t => wide(t) * .80, 60));
    /* hairs: up and a little outwards at the start, then lying outwards, the lower ones pointing a bit up and the upper ones a bit down */
    const n = Math.round(330 * bb.w * bb.len * (1 + .35 * bb.fluff) * (1 + .5 * bb.lift) * (1 - .35 * bb.crisp * (1 - bb.lift)));
    for (let i = 0; i < n; i++) { const t = Math.min(.995, r()), q = at(line, t), q1 = at(line, t + .02), a = Math.atan2(q1[1] - q[1], s * (q1[0] - q[0])), w = wide(t), up = 1 - smoothstep(.04, .22, t), lf = bb.lift * (1 - .75 * smoothstep(.62, .95, t)), v = up > .5 || lf > .3 ? .5 - (.9 + .3 * lf) * r() ** (1 - .4 * lf) : (r() - .5) * (.9 + .55 * bb.fluff);
      const x = q[0] - s * Math.sin(a) * v * w, y = q[1] + Math.cos(a) * v * w, d0 = a * (1 - up * .9) + (-Math.PI / 2 + .25) * up * .9 - v * .5 * (1 - up), d1 = d0 * (1 - lf) + (a - 1.05 + .25 * (r() - .5)) * lf, dir = s > 0 ? d1 : Math.PI - d1, len = (up > .5 ? w * (.45 + .3 * r()) : (w * (.55 + .5 * r()) * (1 + .6 * bb.fluff) + 6 * u) * (1 - .35 * t)) * (1 - .45 * lf) + lf * w * (.45 + .30 * r()), bend = s * (.15 + .2 * r()) * (1 - up);
      const dark = r() < .7 + .2 * bb.crisp; gb.strokeStyle = rgba(dark ? mix(br, "#000000", .35 * r()) : mix(br, "#ffffff", .18), dark ? (.45 + .35 * r()) * (1 - bb.crisp) + (.78 + .18 * r()) * bb.crisp : .30); gb.lineWidth = (.9 + .9 * r()) * u * (bb.w < .7 ? .8 : 1) * (1 - .25 * bb.crisp); gb.lineCap = "round";
      gb.beginPath(); gb.moveTo(x, y); gb.quadraticCurveTo(x + Math.cos(dir) * len * .5, y + Math.sin(dir) * len * .5, x + Math.cos(dir + bend) * len, y + Math.sin(dir + bend) * len); gb.stroke(); }
    /* almost joined: thin, short hairs that run on towards the middle of the forehead */
    if (bb.join) for (let i = 0; i < 70; i++) { const t = r(), x = p0[0] + (mid - p0[0]) * t * .92, y = p0[1] + bb.tilt * L + (r() - .4) * W * .7 * (1 - .4 * t), len = (8 + 8 * r()) * u * (1 - .5 * t);
      gb.strokeStyle = rgba(br, (.32 + .25 * r()) * (1 - .55 * t)); gb.lineWidth = (.7 + .6 * r()) * u; gb.beginPath(); gb.moveTo(x, y); gb.quadraticCurveTo(x + s * len * .15, y - len * .55, x + s * len * .35, y - len); gb.stroke(); }
    /* the start by the nose is lighter than the rest, as on a real face */
    gb.save(); gb.globalCompositeOperation = "destination-in"; const fade = gb.createLinearGradient(p0[0] - ux * W, 0, p0[0] + ux * L * .35, 0); fade.addColorStop(0, `rgba(0,0,0,${bb.join ? .55 : .25 + .45 * bb.head})`); fade.addColorStop(1, "rgba(0,0,0,1)"); gb.fillStyle = fade; gb.fillRect(0, 0, N, N); gb.restore();
    /* shaved gaps: thin cuts across the brow near the tail, leaning a little outwards */
    if (bb.slits) { gb.save(); gb.globalCompositeOperation = "destination-out"; gb.fillStyle = "#000"; for (let j = 0; j < bb.slits; j++) { const t = bb.slits > 1 ? .60 + .11 * j : .66, q = at(line, t), q1 = at(line, t + .02);
      gb.save(); gb.translate(q[0], q[1]); gb.rotate(Math.atan2(q1[1] - q[1], q1[0] - q[0]) - s * .22); gb.fillRect(-2.8 * u, -W * 1.2, 5.6 * u, W * 2.4); gb.restore(); } gb.restore(); }
    g.drawImage(cb, 0, 0);
  });
  /* dimples in the cheeks (Look3.dimple): a short crescent beside each corner of the mouth, bent round the smile. The dent in the skin does most of it, the paint only warms it: a dark spot alone looks like a mark on the skin */
  if (l.dimple) both(s => { const e = P(k.slit, s).pop()!, o = Math.sign(e[0] - mid) || s, x = e[0] + o * 45 * u, y = e[1] + 5 * u;
    const crease = (c: CanvasRenderingContext2D, out: number, half: number, w: number) => { c.beginPath(); c.moveTo(x + o * (out - 5) * u, y - half * u); c.quadraticCurveTo(x + o * (out + 8) * u, y, x + o * (out - 5) * u, y + half * u); c.lineWidth = w * u; c.lineCap = "round"; c.stroke(); };
    soft(h, 10 * u, "rgb(0,0,0)", () => crease(h, 0, 13, 9)); soft(g, 10 * u, rgba(mix(col.c, mix("#2e0f07", "#a83a22", smoothstep(.2, .6, lum(col.c))), .5), .55), () => crease(g, 0, 15, 8));
    soft(g, 4 * u, rgba(dark, .6), () => crease(g, 0, 11, 2.6)); soft(g, 8 * u, rgba(mix(col.c, "#fff3ec", .55), .45), () => crease(g, 11, 13, 5)); });
  /* a chin with a small dimple */
  const chin = my + 122 * u; if (l.chin === 4) { soft(g, 9 * u, rgba(dark, .75), () => { g.beginPath(); g.ellipse(mid, chin, 2.6 * u, 15 * u, 0, 0, 7); g.fill(); }); soft(h, 12 * u, "rgb(40,0,0)", () => { h.beginPath(); h.ellipse(mid, chin, 3 * u, 14 * u, 0, 0, 7); h.fill(); }); }
  if (l.mole) moles(F);
  const T = (q: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(q); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return {face: T(c, true), surf: T(c2, false)};
}
