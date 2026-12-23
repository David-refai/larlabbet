/* Everything that is drawn rather than sculpted: the face (lips, lids, brows, freckles, beard), the eyes, and the strands of the hair.
   The pictures are made on the device for the chosen look, so a new brow or lip colour costs nothing to download. */
import * as THREE from "three";
import type {Look3} from "./look";

/* places on the face picture (0..1, left half of the figure), measured on the start face by tools/avatar */
export type Marks = {lid: number[][]; lidIn: number[][]; lipU: number[][]; lipL: number[][]; slit: number[][]; nostril: number[][]; brow: number[][]; noses: number[][]};
const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export const mix = (a: string, b: string, k: number) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
const rgba = (h: string, a: number) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; };
/* the same random numbers every time */
export const dice = (s: number) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* the eye: white with a soft shadow from the lid, a coloured iris with fibres and a dark ring, and two glints */
export function eyePicture(hex: string) {
  const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d")!, m = N / 2, r = dice(3);
  const w = g.createRadialGradient(m, m, N * .2, m, m, N * .5); w.addColorStop(0, "#fffefc"); w.addColorStop(.55, "#f6f1ee"); w.addColorStop(.85, "#e2d3cd"); w.addColorStop(1, "#c9aca3"); g.fillStyle = w; g.fillRect(0, 0, N, N);
  const R = N * .300, dark = mix(hex, "#0a0606", .78), i = g.createRadialGradient(m, m + R * .55, R * .05, m, m, R);
  g.fillStyle = rgba(dark, .5); g.beginPath(); g.arc(m, m, R + 3, 0, 7); g.fill();
  i.addColorStop(0, mix(hex, "#ffe2b0", .42)); i.addColorStop(.5, hex); i.addColorStop(.82, mix(hex, "#0a0606", .42)); i.addColorStop(1, dark); g.fillStyle = i; g.beginPath(); g.arc(m, m, R, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(m, m, R * .94, 0, 7); g.clip();
  for (let k = 0; k < 170; k++) { const a = r() * 6.283, l = .62 + .34 * r(); g.strokeStyle = r() < .55 ? rgba(mix(hex, "#fff2d0", .7), .10 + .16 * r()) : rgba(dark, .12 + .16 * r()); g.lineWidth = .8 + 1.6 * r(); g.beginPath(); g.moveTo(m + Math.cos(a) * R * .44, m + Math.sin(a) * R * .44); g.lineTo(m + Math.cos(a + .06 * (r() - .5)) * R * l, m + Math.sin(a) * R * l); g.stroke(); }
  g.restore();
  g.fillStyle = "#0b0708"; g.beginPath(); g.arc(m, m, R * .47, 0, 7); g.fill();
  const s = g.createLinearGradient(0, m - R * 1.05, 0, m + R * .2); s.addColorStop(0, "rgba(20,8,8,.62)"); s.addColorStop(1, "rgba(20,8,8,0)"); g.fillStyle = s; g.beginPath(); g.arc(m, m, R, 0, 7); g.fill();
  g.fillStyle = "rgba(255,255,255,.97)"; g.beginPath(); g.ellipse(m - R * .34, m - R * .40, R * .21, R * .24, -.5, 0, 7); g.fill();
  g.fillStyle = "rgba(255,255,255,.62)"; g.beginPath(); g.arc(m + R * .36, m + R * .40, R * .10, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

type G = CanvasRenderingContext2D;
type Pt = [number, number];
/* a soft edge that works in every browser: the shape is drawn outside the picture and only its shadow lands on it */
const soft = (g: G, blur: number, colour: string, draw: () => void) => { g.save(); g.shadowColor = colour; g.shadowBlur = blur; g.shadowOffsetX = 6000; g.translate(-6000, 0); g.fillStyle = g.strokeStyle = "#000"; draw(); g.restore(); };
const curve = (g: G, p: Pt[], close = false) => { g.beginPath(); g.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(...p[p.length - 1]); if (close) g.closePath(); };
const at = (p: Pt[], t: number): Pt => { const x = Math.max(0, Math.min(.99999, t)) * (p.length - 1), i = Math.floor(x), f = x - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f]; };
/* a line that swells and thins */
const swell = (g: G, p: Pt[], w: (t: number) => number, n = 40) => { const a: Pt[] = [], b: Pt[] = []; for (let i = 0; i <= n; i++) { const t = i / n, q = at(p, t), q0 = at(p, t - .02), q1 = at(p, t + .02), dx = q1[0] - q0[0], dy = q1[1] - q0[1], l = Math.hypot(dx, dy) || 1, k = w(t) / 2; a.push([q[0] - dy / l * k, q[1] + dx / l * k]); b.unshift([q[0] + dy / l * k, q[1] - dx / l * k]); } g.beginPath(); a.concat(b).forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); };

/* brows, one row per shape in look.ts BROWS (David's sheet of ten, 2026-12-23):
   w = thickness, arch = height of the arch (share of the length), peak = where along the brow it is highest (0 at the nose, 1 at the tail),
   sharp = 0 a round bow .. 1 an angle, tilt = how much lower the start by the nose sits, len = length,
   head = 0 a soft fading start .. 1 a square start, body = where the tail starts to thin, tail = how thick the very end stays,
   fluff = loose hairs over the edge, join = sparse hairs that run on towards the middle */
type Brow = {w: number; arch: number; peak: number; sharp: number; tilt: number; len: number; head: number; body: number; tail: number; fluff: number; join: number};
const B = (w: number, arch: number, peak: number, sharp: number, tilt: number, len: number, head: number, body: number, tail: number, fluff = 0, join = 0): Brow => ({w, arch, peak, sharp, tilt, len, head, body, tail, fluff, join});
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
  B(1.42, .055, .62, .20, .01, 1.03, .55, .62, .34, .75, 1)]; /* 10 Sammanvuxna: full and almost meeting over the nose */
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
  const lips = l.gloss ? col.lip : mix(col.c, col.lip, .66), lid = P(k.lid), ex = lid.reduce((a, q) => a + q[0], 0) / lid.length, ey = lid.reduce((a, q) => a + q[1], 0) / lid.length, [nw, nu] = k.noses[l.nose] || [1, 0], NS = (s: number): Pt => { const q = P(k.nostril, 1)[0]; return [N / 2 + s * (q[0] - N / 2) * nw, q[1] - nu * N]; }, ns = NS(1), slit = P(k.slit), my = slit[0][1], mid = N / 2;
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
  /* lids: a fold, a thin dark line that is widest at the outer corner, and a moist light edge below the eye */
  both(s => {
    const cut = (p: Pt[], a: number, b: number) => { const o: Pt[] = []; for (let i = 0; i <= 30; i++) o.push(at(p, a + (b - a) * i / 30)); return o; }, out = P(k.lid, s), inn = P(k.lidIn, s), cx = s > 0 ? ex : N - ex;
    const off = (p: Pt[], d: number): Pt[] => p.map(q => { const a = q[0] - cx, b = q[1] - ey, w = Math.hypot(a, b) || 1; return [q[0] + a / w * d, q[1] + b / w * d]; });
    const up = cut(out, 0, .52), upI = cut(inn, 0, .52), lo = cut(out, .50, .99), loI = cut(inn, .50, .99), ink = "#2a1710";
    soft(g, 9 * u, rgba(dark, .30), () => { curve(g, [...up, ...off(upI, -4 * u).reverse()], true); g.fill(); });
    soft(g, 5 * u, rgba(dark, .62), () => swell(g, off(cut(out, .04, .43), 2 * u), t => 3.4 * u * Math.sin(Math.PI * t) ** .7));
    soft(g, 6 * u, rgba(mix(col.c, col.lip, .55), .5), () => { curve(g, [...lo, ...off(loI, -4 * u).reverse()], true); g.fill(); });
    soft(g, 3 * u, rgba(mix(col.c, "#fff4ee", .75), .7), () => swell(g, off(cut(inn, .56, .93), 1.5 * u), () => 2.4 * u));
    soft(g, 4 * u, rgba(ink, .45), () => swell(g, off(upI, 5 * u), t => (10 - 6 * t) * u));
    g.fillStyle = ink; curve(g, [...off(upI, 6 * u).map((q, i): Pt => { const c = 1 - .62 * i / 30, e = upI[i]; return [e[0] + (q[0] - e[0]) * c, e[1] + (q[1] - e[1]) * c]; }), ...off(upI, -6 * u).reverse()], true); g.fill();
    soft(g, 3 * u, rgba(ink, .40), () => swell(g, off(cut(inn, .82, 1), 1 * u), t => (.6 + 2.6 * t) * u));
  });
  /* brows: a soft shape that fades in by the nose, and hundreds of hairs that grow up at the start and outwards along the rest */
  const br = mix(col.hair, "#1a0f0b", .25), bb = BROW[l.brow] || BROW[0], [cb, gb] = mk();
  both(s => {
    const base = P(k.brow, s), p0 = base[0], p1 = base[base.length - 1], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * bb.len, ux = (p1[0] - p0[0]) / Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), uy = (p1[1] - p0[1]) / Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    /* the middle line: the measured start and direction, our own arch, and the start pulled down for tilted shapes */
    const line: Pt[] = []; for (let i = 0; i <= 48; i++) { const t = i / 48; line.push([p0[0] + ux * L * t, p0[1] + uy * L * t - bb.arch * 1.7 * L * bow(t, bb) + bb.tilt * L * (1 - t) ** 1.4]); }
    if (bb.sharp > .5) for (let n = 0; n < 2; n++) for (let i = 1; i < line.length - 1; i++) line[i] = [(line[i - 1][0] + 2 * line[i][0] + line[i + 1][0]) / 4, (line[i - 1][1] + 2 * line[i][1] + line[i + 1][1]) / 4];
    const W = 31 * u * bb.w, rise = .02 + .10 * (1 - bb.head);
    const wide = (t: number) => W * (bb.head > .6 ? .82 + .18 * smoothstep(0, rise, t) : Math.sqrt(smoothstep(-.02, rise, t)) * (.62 + .38 * smoothstep(0, .30, t))) * (1 - (1 - bb.tail) * smoothstep(bb.body, 1.02, t) ** 1.1);
    gb.clearRect(0, 0, N, N);
    soft(gb, 5 * u, rgba(br, .72), () => swell(gb, line, t => wide(t) * .94, 60)); soft(gb, 2 * u, rgba(br, .80), () => swell(gb, line, t => wide(t) * .80, 60));
    /* hairs: up and a little outwards at the start, then lying outwards, the lower ones pointing a bit up and the upper ones a bit down */
    const n = Math.round(330 * bb.w * bb.len * (1 + .35 * bb.fluff));
    for (let i = 0; i < n; i++) { const t = Math.min(.995, r()), q = at(line, t), q1 = at(line, t + .02), a = Math.atan2(q1[1] - q[1], s * (q1[0] - q[0])), w = wide(t), up = 1 - smoothstep(.04, .22, t), v = up > .5 ? .05 + .4 * r() : (r() - .5) * (.9 + .55 * bb.fluff);
      const x = q[0] - s * Math.sin(a) * v * w, y = q[1] + Math.cos(a) * v * w, d1 = a * (1 - up * .9) + (-Math.PI / 2 + .25) * up * .9 - v * .5 * (1 - up), dir = s > 0 ? d1 : Math.PI - d1, len = up > .5 ? w * (.45 + .3 * r()) : (w * (.55 + .5 * r()) * (1 + .6 * bb.fluff) + 6 * u) * (1 - .35 * t), bend = s * (.15 + .2 * r()) * (1 - up);
      const dark = r() < .7; gb.strokeStyle = rgba(dark ? mix(br, "#000000", .35 * r()) : mix(br, "#ffffff", .18), dark ? .45 + .35 * r() : .30); gb.lineWidth = (.9 + .9 * r()) * u * (bb.w < .7 ? .8 : 1); gb.lineCap = "round";
      gb.beginPath(); gb.moveTo(x, y); gb.quadraticCurveTo(x + Math.cos(dir) * len * .5, y + Math.sin(dir) * len * .5, x + Math.cos(dir + bend) * len, y + Math.sin(dir + bend) * len); gb.stroke(); }
    /* almost joined: thin, short hairs that run on towards the middle of the forehead */
    if (bb.join) for (let i = 0; i < 70; i++) { const t = r(), x = p0[0] + (mid - p0[0]) * t * .92, y = p0[1] + bb.tilt * L + (r() - .4) * W * .7 * (1 - .4 * t), len = (8 + 8 * r()) * u * (1 - .5 * t);
      gb.strokeStyle = rgba(br, (.32 + .25 * r()) * (1 - .55 * t)); gb.lineWidth = (.7 + .6 * r()) * u; gb.beginPath(); gb.moveTo(x, y); gb.quadraticCurveTo(x + s * len * .15, y - len * .55, x + s * len * .35, y - len); gb.stroke(); }
    /* the start by the nose is lighter than the rest, as on a real face */
    gb.save(); gb.globalCompositeOperation = "destination-in"; const fade = gb.createLinearGradient(p0[0] - ux * W, 0, p0[0] + ux * L * .35, 0); fade.addColorStop(0, `rgba(0,0,0,${bb.join ? .55 : .25 + .45 * bb.head})`); fade.addColorStop(1, "rgba(0,0,0,1)"); gb.fillStyle = fade; gb.fillRect(0, 0, N, N); gb.restore();
    g.drawImage(cb, 0, 0);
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
