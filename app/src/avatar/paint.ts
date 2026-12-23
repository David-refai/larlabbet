/* Everything that is drawn rather than sculpted: the face (lips, lids, brows, freckles, beard), the eyes, and the strands of the hair.
   The pictures are made on the device for the chosen look, so a new brow or lip colour costs nothing to download. */
import * as THREE from "three";
import type {Look3} from "./look";

/* places on the face picture (0..1, left half of the figure), measured on the start face by tools/avatar */
/* rings = the points round the eye, 36 in each: the edge against the eyeball, the lid's edge (1, 2), the lid (3), the fold (4, 5) and the skin above it (6); ink = the upper side of the dark line for each kind of eye */
export type Marks = {mid: number[]; rings: number[][][]; ink: number[][][]; lipU: number[][]; lipL: number[][]; slit: number[][]; nostril: number[][]; brow: number[][]; noses: number[][]};
/* one kind of eye: the middle and the radius of the eyeball, and in radii: the iris, and the opening between the lids (outwards, up) */
export type Eye = {c: number[]; r: number; iris: number; open: number[][]};
const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export const mix = (a: string, b: string, k: number) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
const rgba = (h: string, a: number) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; };
/* the colour of the dark line along the lids: brown on fair skin, nearly black on dark skin */
export const inkOf = (skin: string) => mix(skin, "#28150d", .9);
/* the same random numbers every time */
export const dice = (s: number) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

type G = CanvasRenderingContext2D;
type Pt = [number, number];
/* a soft edge that works in every browser: the shape is drawn outside the picture and only its shadow lands on it */
const soft = (g: G, blur: number, colour: string, draw: () => void) => { g.save(); g.shadowColor = colour; g.shadowBlur = blur; g.shadowOffsetX = 6000; g.translate(-6000, 0); g.fillStyle = g.strokeStyle = "#000"; draw(); g.restore(); };
const curve = (g: G, p: Pt[], close = false) => { g.beginPath(); g.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(...p[p.length - 1]); if (close) g.closePath(); };
const at = (p: Pt[], t: number): Pt => { const x = Math.max(0, Math.min(.99999, t)) * (p.length - 1), i = Math.floor(x), f = x - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f]; };
/* the eye: white with a soft shadow from the lids, a coloured iris with fibres and a dark ring, and a glint. side = 1 for the figure's left eye, -1 for its right */
export function eyePicture(hex: string, eye: Eye, side: number) {
  const N = 640, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d")!, m = N / 2, K = N / 2.02, r = dice(3), at = eye.open.map(([x, y]): Pt => [m + side * x * K, m - y * K]);
  g.fillStyle = "#fbf9f7"; g.fillRect(0, 0, N, N);
  const inn = at[16], top = [34, 35, ...Array(17).keys()].map(i => at[i]), low = Array.from({length: 19}, (_, i) => at[16 + i]), loop = [...top, ...low.slice(1, -1)];
  soft(g, .11 * K, "rgba(92,64,60,.42)", () => { g.lineWidth = .10 * K; g.lineJoin = "round"; g.beginPath(); loop.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.stroke(); });
  soft(g, .05 * K, "rgba(222,128,116,.85)", () => { g.beginPath(); g.ellipse(inn[0] + side * .015 * K, inn[1], .060 * K, .040 * K, side * .5, 0, 7); g.fill(); });
  const R = eye.iris * K, dark = mix(hex, "#0a0606", .78), i = g.createRadialGradient(m, m + R * .55, R * .05, m, m, R);
  soft(g, .02 * K, rgba(dark, .8), () => { g.beginPath(); g.arc(m, m, R, 0, 7); g.fill(); });
  i.addColorStop(0, mix(hex, "#ffd9a0", .34)); i.addColorStop(.5, hex); i.addColorStop(.82, mix(hex, "#0a0606", .36)); i.addColorStop(1, dark); g.fillStyle = i; g.beginPath(); g.arc(m, m, R, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(m, m, R * .95, 0, 7); g.clip();
  for (let k = 0; k < 170; k++) { const a = r() * 6.283, l = .62 + .34 * r(); g.strokeStyle = r() < .55 ? rgba(mix(hex, "#fff2d0", .7), .08 + .14 * r()) : rgba(dark, .12 + .16 * r()); g.lineWidth = (.0032 + .0064 * r()) * K; g.beginPath(); g.moveTo(m + Math.cos(a) * R * .46, m + Math.sin(a) * R * .46); g.lineTo(m + Math.cos(a + .06 * (r() - .5)) * R * l, m + Math.sin(a) * R * l); g.stroke(); }
  g.restore();
  soft(g, .012 * K, "#0b0708", () => { g.beginPath(); g.arc(m, m, R * .50, 0, 7); g.fill(); });
  /* the upper lid's own shadow, over the white and the iris alike */
  soft(g, .13 * K, "rgba(40,18,16,.62)", () => { g.lineWidth = .11 * K; g.lineCap = "round"; g.beginPath(); top.forEach((q, i) => i ? g.lineTo(q[0], q[1] - .02 * K) : g.moveTo(q[0], q[1] - .02 * K)); g.stroke(); });
  /* the glint sits just below the lid when the eye is narrow */
  const gx = m - R * .35, lid = Math.max(...top.map((q, i) => { const p = top[i + 1]; return p && (q[0] - gx) * (p[0] - gx) <= 0 ? q[1] + (p[1] - q[1]) * (gx - q[0]) / (p[0] - q[0] || 1) : 0; })), gy = Math.max(m - R * .36, lid + R * .31), big = gy > m - R * .1 ? .78 : 1;
  g.fillStyle = "rgba(255,255,255,.94)"; g.beginPath(); g.ellipse(gx, gy, R * .21 * big, R * .24 * big, -.5, 0, 7); g.fill();
  soft(g, .02 * K, "rgba(255,255,255,.40)", () => { g.beginPath(); g.arc(m + R * .38, m + R * .44, R * .10, 0, 7); g.fill(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* a line that swells and thins */
const swell = (g: G, p: Pt[], w: (t: number) => number, n = 40) => { const a: Pt[] = [], b: Pt[] = []; for (let i = 0; i <= n; i++) { const t = i / n, q = at(p, t), q0 = at(p, t - .02), q1 = at(p, t + .02), dx = q1[0] - q0[0], dy = q1[1] - q0[1], l = Math.hypot(dx, dy) || 1, k = w(t) / 2; a.push([q[0] - dy / l * k, q[1] + dx / l * k]); b.unshift([q[0] + dy / l * k, q[1] - dx / l * k]); } g.beginPath(); a.concat(b).forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); };

/* what is painted for each kind of eye: how strong the fold is, how pale (below 0: how rosy) the lid is, how dark the line below the eye;
   arch = the soft shade from the nose over the eye to the temple: how high above the iris, and how dark at the nose, at the top and at the temple; puff = the light on a lid without a fold: how high, how strong */
type Lid = {fold: number; lid: number; bag: number; arch: [number, number, number, number]; puff?: [number, number]};
const LIDS: Lid[] = [
  {fold: .75, lid: .30, bag: .16, arch: [32, .30, .16, 0]}, {fold: .75, lid: .30, bag: .12, arch: [43, .30, .22, .06]}, {fold: 0, lid: 0, bag: .08, arch: [29, .18, .10, 0], puff: [16, .34]}, {fold: .22, lid: 0, bag: .40, arch: [33, .50, .46, .26], puff: [21, .46]}, {fold: .75, lid: .30, bag: .18, arch: [33, .32, .18, 0]},
  {fold: .85, lid: .16, bag: .36, arch: [32, .62, .30, .04]}, {fold: .95, lid: -.10, bag: .85, arch: [30, .85, .80, .60]}, {fold: 0, lid: 0, bag: .08, arch: [27, .18, .10, 0], puff: [14, .32]}, {fold: .70, lid: -.30, bag: .55, arch: [37, .48, .40, .14]}, {fold: .75, lid: .30, bag: .10, arch: [48, .32, .24, .08]},
];
/* brows: how thick, how much more arch, how far down towards the nose, how long */
const BROW = [[1, 0, 0, 1], [.85, .012, .004, 1.02], [1.55, .002, .003, 1], [1.12, -.011, -.002, .98], [.62, .006, 0, 1.02]];
export type FaceColours = {c: string; lip: string; blush: string; hair: string};
export function facePicture(l: Look3, k: Marks, col: FaceColours, N = 1024) {
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = N; return [c, c.getContext("2d")!] as const; }, [c, g] = mk(), [c2, h] = mk(), u = N / 1024, r = dice(11);
  const P = (p: number[][], s = 1): Pt[] => p.map(q => [(s > 0 ? q[0] : 1 - q[0]) * N, (1 - q[1]) * N]);
  g.fillStyle = col.c; g.fillRect(0, 0, N, N); h.fillStyle = "rgb(128,0,0)"; h.fillRect(0, 0, N, N);
  const dark = mix(col.c, "#5a1a10", .62), warm = mix(col.c, col.blush, .9), both = (f: (s: number) => void) => { f(1); f(-1); };
  const spot = (x: number, y: number, rx: number, ry: number, cl: string, a: number) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, rgba(cl, a)); q.addColorStop(.5, rgba(cl, a * .55)); q.addColorStop(1, rgba(cl, 0)); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  /* living skin: patches of slightly different colour, never one flat tone */
  for (let i = 0; i < 260; i++) spot(r() * N, r() * N, (18 + 50 * r()) * u, (18 + 50 * r()) * u, r() < .5 ? warm : mix(col.c, "#fff3dc", .5), .05 + .05 * r());
  const lips = l.gloss ? col.lip : mix(col.c, col.lip, .66), lid = P(k.rings[2]), ex = lid.reduce((a, q) => a + q[0], 0) / lid.length, ey = lid.reduce((a, q) => a + q[1], 0) / lid.length, [nw, nu] = k.noses[l.nose] || [1, 0], NS = (s: number): Pt => { const q = P(k.nostril, 1)[0]; return [N / 2 + s * (q[0] - N / 2) * nw, q[1] - nu * N]; }, ns = NS(1), slit = P(k.slit), my = slit[0][1], mid = N / 2;
  both(s => { const x = s > 0 ? ex : N - ex; spot(x + s * 26 * u, ey + 118 * u, 100 * u, 74 * u, col.blush, .42); spot(x, ey - 20 * u, 118 * u, 90 * u, mix(col.c, "#8c3a2c", .5), .13); });
  spot(mid, ns[1] - 14 * u, 50 * u, 36 * u, col.blush, .42); spot(mid, my + 74 * u, 70 * u, 26 * u, col.blush, .22); spot(mid, ey - 150 * u, 190 * u, 80 * u, mix(col.c, "#fff2d8", .6), .25); spot(mid, ey + 24 * u, 22 * u, 70 * u, mix(col.c, "#fff6e4", .7), .28);
  /* freckles: most on the cheeks, a few over the nose */
  if (l.freck) for (let i = 0; i < 126; i++) { const gs = () => (r() + r() + r() - 1.5) / .75, s = i % 5 === 0 ? 0 : i % 2 ? 1 : -1, x = s ? (s > 0 ? ex : N - ex) + (gs() * 46 - s * 8) * u : mid + gs() * 34 * u, y = ey + (s ? 96 + gs() * 22 : 62 + gs() * 24) * u; g.fillStyle = rgba(mix(col.c, "#8a4520", .60), .20 + .34 * r()); g.beginPath(); g.ellipse(x, y, (1.2 + 1.9 * r()) * u, (1.1 + 1.5 * r()) * u, r() * 3, 0, 7); g.fill(); }
  /* nose: two nostrils and the soft shade under the tip */
  soft(g, 16 * u, rgba(dark, .5), () => { g.beginPath(); g.ellipse(mid, ns[1] + 7 * u, 26 * u, 6 * u, 0, 0, 7); g.fill(); });
  both(s => { const [x, y] = NS(s); soft(g, 5 * u, rgba(mix(dark, "#2a0806", .55), .95), () => { g.beginPath(); g.ellipse(x, y, 7.5 * u, 3.6 * u, s * -.35, 0, 7); g.fill(); }); });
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
    soft(g, 4 * u, rgba(ink, .40), () => swell(g, cut(line, 0, .8), t => (5 - 4 * t) * u));
    g.fillStyle = ink; curve(g, [...line, ...edge.slice().reverse()], true); g.fill(); g.strokeStyle = ink; g.lineWidth = 2.2 * u; g.lineJoin = "round"; curve(g, edge.slice(0, 17)); g.stroke();
    soft(g, 3 * u, rgba(ink, .5), () => swell(g, cut(low, .74, 1), t => (.6 + 2 * t) * u));
  });
  /* brows: one soft shape with a few strokes of hair in it */
  const br = mix(col.hair, "#1a0f0b", .25);
  const [bw, ba, bd, bl] = BROW[l.brow] || BROW[0];
  both(s => { const p = P(k.brow, s).map(([x, y], i, a): Pt => { const t = i / (a.length - 1), x0 = a[0][0]; return [x0 + (x - x0) * bl, y - (ba * Math.sin(Math.PI * Math.min(1, t * 1.15)) - bd * (1 - t)) * N]; }), W = 30 * u * bw, wide = (t: number) => W * Math.sqrt(Math.min(1, .05 + t / .10)) * (.70 + .30 * Math.min(1, t * 4)) * (1 - .90 * Math.max(0, (t - .36) / .64) ** 1.25);
    soft(g, 7 * u, rgba(br, .7), () => swell(g, p, t => wide(t) * .86)); soft(g, 2.5 * u, rgba(br, .96), () => swell(g, p, t => wide(t) * .90));
    for (let i = 0; i < 90 * Math.sqrt(bw); i++) { const t = .02 + r() * .90, q = at(p, t), q1 = at(p, t + .03), a = Math.atan2(q1[1] - q[1], q1[0] - q[0]), v = (r() - .5) * .8, w = wide(t), dir = a - s * (.55 - .5 * t) * (v < 0 ? -.6 : 1), len = (15 + 12 * r()) * u * (1 - .4 * t), x = q[0], y = q[1] + v * w;
      g.strokeStyle = rgba(r() < .55 ? mix(br, "#ffffff", .22) : mix(br, "#000000", .4), .26); g.lineWidth = (1.2 + 1.2 * r()) * u; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(dir) * len * .5, y + Math.sin(dir) * len * .5, x + Math.cos(a) * len, y + Math.sin(a + (dir - a) * .5) * len); g.stroke(); }
  });
  /* a chin with a small dimple */
  const chin = my + 122 * u; if (l.chin === 4) { soft(g, 9 * u, rgba(dark, .75), () => { g.beginPath(); g.ellipse(mid, chin, 2.6 * u, 15 * u, 0, 0, 7); g.fill(); }); soft(h, 12 * u, "rgb(40,0,0)", () => { h.beginPath(); h.ellipse(mid, chin, 3 * u, 14 * u, 0, 0, 7); h.fill(); }); }
  /* a light moustache and a small tuft on the chin, hair by hair (grades 7-9) */
  const hairs = (n: number, place: () => [number, number, number, number], a: number, w = 1.5) => { for (let i = 0; i < n; i++) { const [x, y, dir, len] = place(); g.strokeStyle = rgba(mix(br, r() < .35 ? "#ffffff" : "#000000", .14 * r()), a); g.lineWidth = (w + r()) * u; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(dir) * len * .5, y + Math.sin(dir) * len * .5 + 1, x + Math.cos(dir + .12) * len, y + Math.sin(dir + .12) * len); g.stroke(); } };
  const lipAt = (x: number) => { let b = upper[0]; for (const q of upper) if (Math.abs(q[0] - x) < Math.abs(b[0] - x)) b = q; return b[1]; };
  if (l.beard === 2 || l.beard === 4) both(s => { soft(g, 9 * u, rgba(br, .30), () => { g.beginPath(); for (let i = 0; i <= 12; i++) { const x = mid + s * (6 + 92 * i / 12) * u; g.lineTo(x, lipAt(x) - 10 * u); } g.lineWidth = 9 * u; g.stroke(); });
    hairs(420, () => { const t = r() ** .9, x = mid + s * (4 + 96 * t) * u, top = 21 - 12 * t; return [x, lipAt(x) - (6 + r() * top) * u + t * t * 8 * u, Math.PI / 2 - s * (.85 + .45 * t), (10 + 7 * r()) * u]; }, .42, .8); });
  if (l.beard === 3 || l.beard === 4) {
    soft(g, 14 * u, rgba(br, .34), () => { g.beginPath(); g.ellipse(mid, chin + 2 * u, 30 * u, 18 * u, 0, 0, 7); g.fill(); });
    hairs(300, () => { const a = r() * 6.283, q = Math.sqrt(r()), x = mid + Math.cos(a) * q * 40 * u; return [x, chin + (Math.sin(a) * q * 24 - 5) * u, Math.PI / 2 - (x - mid) / (120 * u), (9 + 7 * r()) * u]; }, .52, 1); }
  const T = (q: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(q); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return {face: T(c, true), surf: T(c2, false)};
}
