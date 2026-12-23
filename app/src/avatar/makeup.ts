/* Freckles, beauty marks, lashes and light makeup, painted on the face picture by facePicture() in paint.ts.
   Blush, contour and light go on the cheeks before the freckles, eyeshadow before the lids (so the dark line stays on top), lashes after them.
   Every colour is made deeper on darker skin, so the same choice can be seen on every skin colour and still looks light. */
import type {Look3} from "./look";
import {ROUGES, SHADOWS, STICKS} from "./look";
import {at, dice, mix, rgba, soft, swell, type G, type Pt} from "./paint";

/* what facePicture knows about the face: the picture (g), the surface picture (h: red = bumps, green = shine), the size, the marks put on the picture and the colours */
export type Face = {g: G; h: G; N: number; u: number; l: Look3; c: string; P: (p: number[][], s?: number) => Pt[]; rings: number[][][]; mid: [number, number]; eye: Pt; nose: Pt; mouth: number; corner: (s: number) => Pt};
const both = (f: (s: number) => void) => { f(1); f(-1); };
/* 0 for the lightest skin .. 1 for the darkest */
const depth = (c: string) => { const n = parseInt(c.slice(1), 16), y = (.3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255)) / 255; return Math.max(0, Math.min(1, (.86 - y) / .62)); };
/* a pigment as it shows on this skin: deeper and a little stronger on dark skin */
const on = (c: string, skin: string, k = .5) => mix(c, "#3a0c18", depth(skin) * k);
function spot(g: G, x: number, y: number, rx: number, ry: number, cl: string, a: number, turn = 0) { g.save(); g.translate(x, y); g.rotate(turn); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [t, k] of [[0, 1], [.3, .8], [.55, .45], [.8, .15], [1, 0]]) q.addColorStop(t, rgba(cl, a * k)); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
/* a soft band of spots along a line */
const band = (g: G, p: Pt[], w: number, cl: string, a: number, n = 18) => { for (let i = 0; i <= n; i++) { const t = i / n, q = at(p, t); spot(g, q[0], q[1], w * 1.5, w, cl, a * Math.sin(Math.PI * (.08 + .84 * t)) ** .7, Math.atan2(p[p.length - 1][1] - p[0][1], p[p.length - 1][0] - p[0][0])); } };

/* the lipstick colour, mixed with the lip's own colour so that it stays light; "" = no lipstick */
export function stickOf(l: Look3, skin: string, lip: string) { const s = STICKS[l.stick]?.c; return s ? mix(lip, on(s, skin, .55), .62) : ""; }

/* blush, contour and light on the cheekbones */
export function cheeks(f: Face) {
  const {g, h, u, l, c} = f, d = depth(c), X = (s: number, x: number) => s > 0 ? f.eye[0] + x * u : f.N - f.eye[0] - x * u, Y = (y: number) => f.eye[1] + y * u;
  /* contour: a darker shade of the skin itself, wide and very soft; light: a soft glow with a little sheen */
  const k = l.contour, dark = mix(c, d > .4 ? "#2e1a12" : "#6a3c2a", .26 + .16 * d), light = mix(c, "#fff6ea", .42 - .12 * d);
  if (k === 1 || k === 2 || k === 4) both(s => {
    /* in the hollow under the cheekbone, from the ear towards the corner of the mouth */
    band(g, [[X(s, 128), Y(122)], [X(s, 102), Y(152)], [X(s, 76), Y(176)]], 30 * u, dark, .11 + .07 * d);
    /* along the jaw and under it, so the jawline stands out */
    if (k === 2) { band(g, [[X(s, 122), Y(230)], [X(s, 100), Y(292)], [X(s, 62), Y(338)]], 26 * u, dark, .12 + .06 * d); spot(g, X(s, 128), Y(40), 32 * u, 64 * u, dark, .05 + .04 * d); }
  });
  if (k === 3 || k === 4) {
    /* light on the top of the cheekbones, down the nose, over the lip and on the chin */
    both(s => { spot(g, X(s, 46), Y(80), 58 * u, 30 * u, light, .30, s * -.3); spot(h, X(s, 46), Y(80), 50 * u, 24 * u, "rgb(128,100,0)", .8, s * -.3); });
    band(g, [[f.mid[0], Y(-20)], [f.mid[0], f.nose[1] - 40 * u]], 10 * u, light, .30, 10); spot(g, f.mid[0], f.mouth + 132 * u, 26 * u, 16 * u, light, .28);
    spot(g, f.mid[0], f.mouth - 26 * u, 16 * u, 7 * u, light, .35);
  }
  const r = ROUGES[l.rouge]?.c; if (!r) return;
  const col = on(r, c, .65), a = .32 + .10 * d;
  if (l.rouge === 5) { both(s => spot(g, X(s, 16), Y(108), 92 * u, 46 * u, col, a * .85, s * -.12)); spot(g, f.mid[0], f.nose[1] - 44 * u, 52 * u, 22 * u, col, a * .7); return; }
  /* on the round of the cheek, lifted a little towards the temple */
  both(s => { spot(g, X(s, 34), Y(116), 86 * u, 58 * u, col, a, s * -.3); spot(g, X(s, 80), Y(90), 60 * u, 38 * u, col, a * .4, s * -.5); });
}

/* freckles of five kinds, clear enough to be seen (David 2026-12-23: freckles are in fashion). The first is the one that was always there, drawn with the face's own random numbers, so a saved look stays the same */
export function freckles(f: Face, r: () => number) {
  const {g, u, l, c} = f, ink = mix(c, depth(c) > .5 ? "#2a1206" : "#7a3612", .80), gs = (q: () => number) => (q() + q() + q() - 1.5) / .75;
  const dot = (x: number, y: number, s: number, a: number, q: () => number) => { s *= 1.3; a = Math.min(.95, a * 1.6); g.fillStyle = rgba(ink, a); g.beginPath(); g.ellipse(x, y, (1.2 + 1.9 * q()) * u * s, (1.1 + 1.5 * q()) * u * s, q() * 3, 0, 7); g.fill(); };
  const [ex, ey] = f.eye, mid = f.mid[0], N = f.N;
  if (!l.freckK) { for (let i = 0; i < 126; i++) { const s = i % 5 === 0 ? 0 : i % 2 ? 1 : -1, x = s ? (s > 0 ? ex : N - ex) + (gs(r) * 46 - s * 8) * u : mid + gs(r) * 34 * u, y = ey + (s ? 96 + gs(r) * 22 : 62 + gs(r) * 24) * u; g.fillStyle = rgba(ink, .34 + .50 * r()); g.beginPath(); g.ellipse(x, y, (1.2 + 1.9 * r()) * u * 1.3, (1.1 + 1.5 * r()) * u * 1.3, r() * 3, 0, 7); g.fill(); } return; }
  const q = dice(40 + l.freckK);
  /* over the nose: a band across the bridge and the inner cheeks */
  if (l.freckK === 1) for (let i = 0; i < 120; i++) { const t = gs(q), x = mid + t * 110 * u, y = ey + (70 + Math.abs(t) * 26 + gs(q) * 16) * u; dot(x, y, 1, .22 + .32 * q(), q); }
  /* many: cheeks, nose and a few on the forehead, some bigger */
  if (l.freckK === 2) for (let i = 0; i < 300; i++) { const s = i % 6 === 0 ? 0 : i % 2 ? 1 : -1, x = s ? (s > 0 ? ex : N - ex) + (gs(q) * 70 - s * 6) * u : mid + gs(q) * 46 * u, y = ey + (s ? 98 + gs(q) * 38 : i % 12 === 0 ? -150 + gs(q) * 30 : 60 + gs(q) * 30) * u; dot(x, y, q() < .15 ? 1.5 : 1, .18 + .34 * q(), q); }
  /* few and light */
  if (l.freckK === 3) for (let i = 0; i < 40; i++) { const s = i % 5 === 0 ? 0 : i % 2 ? 1 : -1, x = s ? (s > 0 ? ex : N - ex) + (gs(q) * 42 - s * 8) * u : mid + gs(q) * 28 * u, y = ey + (s ? 92 + gs(q) * 20 : 62 + gs(q) * 20) * u; dot(x, y, 1.15, .26 + .26 * q(), q); }
  /* only on the cheeks, a little higher and wider */
  if (l.freckK === 4) both(s => { for (let i = 0; i < 80; i++) { const x = (s > 0 ? ex : N - ex) + s * (20 + gs(q) * 54) * u, y = ey + (96 + gs(q) * 26) * u; dot(x, y, 1.1, .2 + .32 * q(), q); } });
}

/* beauty marks: small round moles, one for each place chosen in MOLES (look.ts), measured from the eye and the mouth so that they sit right on every face.
   Dark brown on light skin, nearly black on dark skin, with a thin lighter edge there; a little raised, so that they catch the light.
   They start on the side that the figure turns towards us on the design page, and moleS moves them to the other */
export function moles(f: Face) {
  const {g, h, u, l, c, mid: [mid], eye: [ex, ey], mouth: my} = f, d = depth(c), s = l.moleS ? 1 : -1, half = Math.abs(f.corner(1)[0] - mid), q = dice(90);
  /* x from the middle of the face, y down the picture, r = radius, thin = narrower in the picture where it is stretched over the side of the face */
  const at: [number, number, number, number][] = [
    [half * .74, my - 50 * u, 6.6, 1], [ex - mid + 20 * u, ey + 80 * u, 6.2, 1], [ex - mid + 40 * u, ey + 162 * u, 7, .95], [ex - mid + 98 * u, ey + 46 * u, 6.4, .62],
    [half + 8 * u, my + 30 * u, 5.4, .9], [half * .52, my + 54 * u, 6, 1], [16 * u, my + 80 * u, 6.4, 1], [ex - mid + 26 * u, my + 26 * u, 7.2, .5]];
  /* two colours (David 2026-12-23): a soft brown one, always darker than the skin, and a matt black one without any shine; three sizes */
  const black = l.moleC === 1, tone = black ? mix("#1f1817", "#0b0706", d) : mix("#5e301b", "#200c05", d), shade = mix(c, "#1c0703", .75), light = mix("#ffd9bd", "#d08a62", d), size = [.72, 1, 1.35][l.moleZ] * (1.08 + .27 * d);
  at.forEach(([dx, y, r, thin], i) => {
    const wide = 1 + .10 * q(), turn = q() * 3; if (!(l.mole >> i & 1)) return;
    const x = mid + s * dx, R = r * size * u;
    const dot = (k: G, z: number, down = 0) => { k.save(); k.translate(x, y + down * R); k.scale(thin, 1); k.beginPath(); k.ellipse(0, 0, R * z * wide, R * z, turn, 0, 7); k.restore(); k.fill(); };
    /* it stands out from the skin: a soft shadow below it and a round body that is lit from above and dark at its lower edge. An even edge all round would look like a hole */
    soft(g, 5 * u, rgba(shade, .70), () => dot(g, 1.12, .55)); soft(g, (black ? 1.4 : 1.8) * u, tone, () => dot(g, .98));
    g.save(); g.translate(x, y); g.scale(thin, 1); const w = g.createRadialGradient(0, -R * .4, 0, 0, 0, R * 1.08), k = black ? .16 : .20;
    w.addColorStop(0, rgba(mix(tone, light, k), .95)); w.addColorStop(.45, rgba(mix(tone, light, k * .4), .8)); w.addColorStop(1, rgba(tone, 0)); g.fillStyle = w; g.beginPath(); g.ellipse(0, 0, R * wide, R, turn, 0, 7); g.fill(); g.restore();
    if (!black) spot(g, x - R * .22 * thin, y - R * .42, R * .34 * thin, R * .24, light, .45);
    /* the marks on the chin and the jaw face down: raised less, or the light from below draws a ring round them */
    soft(h, 4.5 * u, i > 5 ? "rgb(165,0,0)" : black ? "rgb(190,0,0)" : "rgb(215,0,0)", () => dot(h, .85));
  });
}

/* eyeshadow on the lid up to the fold, blended out towards the brow at the outer corner. Laid over the lids with multiply, so the dark line and the fold still show through */
export function lids(f: Face) {
  const sh = SHADOWS[f.l.shadow]; if (!sh?.c) return;
  const {g, h, u, c} = f, d = depth(c), col = mix("#ffffff", on(sh.c, c, .25), .55 + .25 * d), TOP = [34, 35, ...Array(17).keys()];
  g.save(); g.globalCompositeOperation = "multiply";
  both(s => {
    const ring = (j: number) => { const p = f.P(f.rings[j], s); return TOP.map(i => p[i]); }, edge = ring(0), fold = ring(4), over = ring(6), lid: Pt[] = [...edge, ...fold.map((p, i): Pt => [p[0] + (over[i][0] - p[0]) * .6, p[1] + (over[i][1] - p[1]) * .6]).reverse()];
    soft(g, 10 * u, rgba(col, 1), () => { g.beginPath(); lid.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); });
    /* a softer wash above the fold, strongest at the outer corner */
    for (let i = 0; i <= 14; i++) { const t = i / 14, a = at(fold, t * .85), b = at(over, t * .85); spot(g, b[0], b[1], 26 * u, 18 * u, col, .9 * (1 - t) ** 1.2); }
  });
  g.restore();
  if (sh.shine) both(s => { const p = f.P(f.rings[0], s), q = f.P(f.rings[4], s), m: Pt = [(p[8][0] + q[8][0]) / 2, (p[8][1] + q[8][1]) / 2]; spot(g, m[0], m[1], 20 * u, 9 * u, mix(sh.c, "#fff6dc", .55), .40); spot(h, m[0], m[1], 26 * u, 12 * u, "rgb(128,140,0)", .9); });
}

/* on heavy lids (Tunga lock, Sömniga) the lid is pulled far down over the picture, so the lashes there are kept short; on Sömniga the dark band alone shows the upper lashes, and only the fine ones without it are painted */
const HEAVY: Record<number, number> = {3: .5, 8: .38};
/* a lash: a tapered dark stroke that bends outwards */
function lash(g: G, a: Pt, dir: Pt, out: number, len: number, w: number) { const p: Pt[] = []; for (let i = 0; i <= 8; i++) { const t = i / 8; p.push([a[0] + dir[0] * len * t + out * len * .45 * t * t, a[1] + dir[1] * len * t - len * .10 * t * t]); } swell(g, p, t => w * (1 - t * .92), 16); }
/* lashes painted round the eye: single lashes at the outer corner that reach past the dark band, a fuller line, lower lashes, or fine lashes without the band */
export function lashes(f: Face, ink: string) {
  const k = f.l.lashK; if (k < 2) return;
  const {g, u} = f, q = dice(70 + k), TOP = [34, 35, ...Array(17).keys()], LOW = Array.from({length: 19}, (_, i) => 16 + i);
  g.fillStyle = ink;
  both(s => {
    const ring = (j: number, on: number[]) => { const p = f.P(f.rings[j], s); return on.map(i => p[i]); }, e2 = ring(2, TOP), e4 = ring(4, TOP), sky = ring(6, TOP), rim = ring(2, LOW), bag = ring(4, LOW);
    /* the roots lie just above the dark band (which covers the lid's edge), the lashes reach up towards the skin over the fold */
    const edge = e2.map((p, i): Pt => [p[0] - (e4[i][0] - p[0]) * .1, p[1] - (e4[i][1] - p[1]) * .1]), fold = sky;
    /* fuller: the dark line along the lid is thicker, most at the outer corner */
    const drawn = f.l.eye !== 8 || k === 5;
    if (k === 3 && drawn) soft(g, 2 * u, rgba(ink, .9), () => swell(g, e2.slice(0, 10).map((p, i): Pt => [p[0] + (e4[i][0] - p[0]) * .35, p[1] + (e4[i][1] - p[1]) * .35]), t => (7 - 6 * t) * u));
    /* single lashes from the outer corner to the middle, longest at the corner, each leaning outwards */
    const n = k === 2 ? 8 : k === 3 ? 11 : k === 5 ? 7 : 5, reach = (k === 2 ? 1.0 : k === 3 ? .82 : k === 5 ? .55 : .62) * (HEAVY[f.l.eye] || 1), from = k === 5 ? .62 : .58;
    if (drawn) for (let i = 0; i < n; i++) { const t = .03 + from * (i + .3 * q()) / n, a = at(edge, t), b = at(fold, t), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      lash(g, a, [dx / L, dy / L], s * (1 - t / from) * .9, L * reach * (1 - .45 * t / from) * (.9 + .2 * q()), (k === 5 ? 2.4 : 4.2 + (k === 3 ? .8 : 0)) * u); }
    /* lower lashes: short, fine and sparse, more towards the outer corner */
    if (k === 4) for (let i = 0; i < 9; i++) { const t = .97 - .6 * (i + .4 * q()) / 9, a = at(rim, t), b = at(bag, t), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      lash(g, a, [dx / L, dy / L], s * .5 * (t - .3), Math.min(L * .55, 12 * u) * (.5 + .6 * (t - .37)), 2.4 * u); }
  });
}
