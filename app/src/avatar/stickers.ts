/* The small drawings on a selfie (selfie.ts): our own, drawn as paths, so they are sharp at every size and cost nothing to fetch.
   Each is placed by the face (Spots): its eyes, the top of the head, the mouth, and it grows with the head. Some lie behind the figure (a halo's back, hearts round the head) */
import type {Spots} from "./selfie";

export type Sticker = "tears" | "zzz" | "halo" | "hearts" | "heartsRing" | "stars" | "snow" | "steam" | "sparkle" | "heartEyes" | "starEyes" | "horns" | "puppy" | "cucumber" | "cutlery" | "sweat" | "question" | "bulb" | "notes" | "blush" | "tongue" | "heldHeart";
type G = CanvasRenderingContext2D;
type Draw = (g: G, s: Spots, k: number) => void;

function heart(g: G, x: number, y: number, r: number, fill: string, rim = "rgba(0,0,0,.0)", tilt = 0) {
  g.save(); g.translate(x, y); g.rotate(tilt); g.beginPath(); g.moveTo(0, r * .9);
  g.bezierCurveTo(-r * 1.25, 0, -r * 1.05, -r * 1.05, 0, -r * .45); g.bezierCurveTo(r * 1.05, -r * 1.05, r * 1.25, 0, 0, r * .9); g.closePath();
  const q = g.createLinearGradient(0, -r, 0, r); q.addColorStop(0, shade(fill, 1.18)); q.addColorStop(1, shade(fill, .82)); g.fillStyle = q; g.fill();
  g.lineWidth = Math.max(1, r * .12); g.strokeStyle = rim; g.stroke();
  g.beginPath(); g.ellipse(-r * .42, -r * .38, r * .2, r * .12, -.6, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,.65)"; g.fill(); g.restore();
}
function star(g: G, x: number, y: number, r: number, fill: string, pts = 5, inner = .45, tilt = 0) {
  g.save(); g.translate(x, y); g.rotate(tilt); g.beginPath();
  for (let i = 0; i < pts * 2; i++) { const a = i * Math.PI / pts - Math.PI / 2, k = i % 2 ? r * inner : r; g.lineTo(Math.cos(a) * k, Math.sin(a) * k); }
  g.closePath(); g.lineJoin = "round"; const q = g.createRadialGradient(-r * .2, -r * .3, 0, 0, 0, r); q.addColorStop(0, shade(fill, 1.25)); q.addColorStop(1, fill); g.fillStyle = q; g.fill(); g.restore();
}
function shade(c: string, k: number) { const n = parseInt(c.slice(1), 16), f = (x: number) => Math.max(0, Math.min(255, Math.round(x * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
const mid = (s: Spots) => [(s.eyeL[0] + s.eyeR[0]) / 2, (s.eyeL[1] + s.eyeR[1]) / 2];

const FRONT: Partial<Record<Sticker, Draw>> = {
  /* tears of laughter: two streams that spring out from the eye corners */
  tears: (g, s, k) => {
    for (const [e, d] of [[s.eyeR, -1], [s.eyeL, 1]] as const) for (let i = 0; i < 3; i++) {
      const x = e[0] + d * k * (.06 + i * .036), y = e[1] + k * (.0 + i * .028), r = k * (.022 - i * .004);
      g.beginPath(); g.moveTo(x - d * r * 1.6, y - r * .6); g.quadraticCurveTo(x + d * r * .6, y - r * 1.6, x + d * r, y); g.arc(x, y, r, 0, Math.PI * 2);
      const q = g.createLinearGradient(x, y - r, x, y + r); q.addColorStop(0, "#d8f2ff"); q.addColorStop(1, "#5bb8f2"); g.fillStyle = q; g.fill();
      g.beginPath(); g.arc(x - r * .35, y - r * .35, r * .3, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,.85)"; g.fill();
    }
  },
  zzz: (g, s, k) => {
    g.save(); g.lineJoin = "round"; g.lineCap = "round"; [[.9, 0], [1.2, 1], [1.55, 2]].forEach(([z, i]) => {
      const x = s.top[0] + k * (.12 + i * .065), y = s.top[1] + k * (.1 - i * .055), a = k * .028 * z;
      g.beginPath(); g.moveTo(x - a, y - a); g.lineTo(x + a, y - a); g.lineTo(x - a, y + a); g.lineTo(x + a, y + a);
      g.lineWidth = k * .016 * z; g.strokeStyle = "#ffffff"; g.stroke(); g.lineWidth = k * .009 * z; g.strokeStyle = "#3d4fb5"; g.stroke();
    }); g.restore();
  },
  /* the halo's front half; the back half is drawn behind the head */
  halo: (g, s, k) => ring(g, s, k, true),
  hearts: (g, s, k) => {
    const c = ["#ff5c8a", "#ff8fb1", "#e8366e", "#ff7aa2", "#ffb3c8"]; [[-.12, -.02, .030], [-.06, -.08, .024], [.02, -.11, .034], [.09, -.07, .022], [.13, .0, .028], [-.15, .07, .018], [.16, .08, .016]]
      .forEach(([x, y, r], i) => heart(g, s.top[0] + x * k, s.top[1] + y * k + k * .03, r * k, c[i % c.length], "rgba(255,255,255,.9)", (x as number) * 2));
  },
  heartsRing: (g, s, k) => { ringOf(g, s, k, true, (x, y, r, i) => heart(g, x, y, r * 1.3, i % 2 ? "#ff5c8a" : "#ff9ab8", "#fff", .2)); },
  stars: (g, s, k) => { ringOf(g, s, k, true, (x, y, r, i) => star(g, x, y, r * 1.5, i % 2 ? "#ffd23f" : "#ffe98a", 5, .45, i)); },
  snow: (g, s, k) => {
    g.save(); g.lineCap = "round"; [[-.2, -.1, .05], [.2, -.06, .04], [-.22, .14, .03], [.21, .16, .035], [.0, -.22, .03]].forEach(([x, y, r]) => {
      const cx = s.head[0] + x * k, cy = s.head[1] + y * k, R = r * k; g.strokeStyle = "rgba(210,236,255,.95)"; g.lineWidth = R * .16;
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, ex = cx + Math.cos(a) * R, ey = cy + Math.sin(a) * R; g.beginPath(); g.moveTo(cx, cy); g.lineTo(ex, ey);
        for (const b of [-.6, .6]) { const mx = cx + Math.cos(a) * R * .6, my = cy + Math.sin(a) * R * .6; g.moveTo(mx, my); g.lineTo(mx + Math.cos(a + b) * R * .3, my + Math.sin(a + b) * R * .3); } g.stroke(); }
    }); g.restore();
  },
  /* puffs of steam out of the ears */
  steam: (g, s, k) => {
    for (const d of [-1, 1]) for (const [x, y, r] of [[.17, .02, .028], [.2, -.03, .036], [.25, -.07, .045]]) { const cx = s.head[0] + d * x * k, cy = s.mouth[1] + y * k - k * .04; g.beginPath(); g.arc(cx, cy, r * k, 0, Math.PI * 2);
      const q = g.createRadialGradient(cx - r * k * .3, cy - r * k * .3, 0, cx, cy, r * k); q.addColorStop(0, "rgba(255,255,255,.98)"); q.addColorStop(1, "rgba(205,212,224,.9)"); g.fillStyle = q; g.fill(); }
  },
  sparkle: (g, s, k) => { [[-.15, -.04, .03], [.16, -.08, .022], [.14, .1, .018], [-.17, .12, .015]].forEach(([x, y, r]) => star(g, s.head[0] + x * k, s.head[1] + y * k, r * k, "#fff6c2", 4, .28)); },
  heartEyes: (g, s, k) => { for (const e of [s.eyeL, s.eyeR]) heart(g, e[0], e[1] - k * .005, k * .045, "#e8243c", "#a40e22", e === s.eyeL ? .12 : -.12); },
  starEyes: (g, s, k) => { for (const e of [s.eyeL, s.eyeR]) star(g, e[0], e[1], k * .042, "#ffc928", 5, .48, s.roll); },
  horns: (g, s, k) => { for (const d of [-1, 1]) { const x = s.top[0] + d * k * .085, y = s.top[1] + k * .055; g.save(); g.translate(x, y); g.rotate(s.roll + d * .35); g.beginPath(); g.moveTo(-k * .028, 0); g.quadraticCurveTo(-k * .02, -k * .05, d * k * .02, -k * .075); g.quadraticCurveTo(k * .005, -k * .035, k * .028, 0); g.closePath();
    const q = g.createLinearGradient(0, -k * .07, 0, 0); q.addColorStop(0, "#ff6a4d"); q.addColorStop(1, "#c3171d"); g.fillStyle = q; g.fill(); g.restore(); } },
  tongue: (g, s, k) => { const [x, y] = [s.mouth[0] + k * .004, s.mouth[1] + k * .008]; g.save(); g.translate(x, y); g.rotate(s.roll); g.beginPath(); g.moveTo(-k * .022, 0); g.lineTo(k * .022, 0); g.bezierCurveTo(k * .026, k * .03, k * .016, k * .048, 0, k * .048); g.bezierCurveTo(-k * .016, k * .048, -k * .026, k * .03, -k * .022, 0);
    const q = g.createLinearGradient(0, 0, 0, k * .05); q.addColorStop(0, "#c2445a"); q.addColorStop(.3, "#ea7488"); q.addColorStop(1, "#f4909f"); g.fillStyle = q; g.fill(); g.beginPath(); g.moveTo(0, k * .008); g.lineTo(0, k * .03); g.lineWidth = k * .004; g.strokeStyle = "rgba(150,40,60,.5)"; g.stroke(); g.restore(); },
  cucumber: (g, s, k) => { for (const e of [s.eyeL, s.eyeR]) { const r = k * .04; g.beginPath(); g.arc(e[0], e[1], r, 0, Math.PI * 2); g.fillStyle = "#3f8a3a"; g.fill(); g.beginPath(); g.arc(e[0], e[1], r * .86, 0, Math.PI * 2); const q = g.createRadialGradient(e[0], e[1], 0, e[0], e[1], r); q.addColorStop(0, "#f2fbd8"); q.addColorStop(1, "#b9de86"); g.fillStyle = q; g.fill();
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g.beginPath(); g.ellipse(e[0] + Math.cos(a) * r * .45, e[1] + Math.sin(a) * r * .45, r * .1, r * .05, a, 0, Math.PI * 2); g.fillStyle = "rgba(240,250,220,.95)"; g.fill(); } } },
  sweat: (g, s, k) => { const x = s.eyeL[0] + k * .05, y = s.top[1] + k * .09, r = k * .02; g.beginPath(); g.moveTo(x, y - r * 2.2); g.quadraticCurveTo(x + r * 1.2, y - r * .2, x, y + r); g.quadraticCurveTo(x - r * 1.2, y - r * .2, x, y - r * 2.2); const q = g.createLinearGradient(x, y - r * 2, x, y + r); q.addColorStop(0, "#e6f6ff"); q.addColorStop(1, "#6cc0f4"); g.fillStyle = q; g.fill(); },
  bulb: (g, s, k) => { const x = s.top[0] + k * .13, y = s.top[1] - k * .01, r = k * .04; g.save(); g.beginPath(); g.arc(x, y, r, Math.PI * .8, Math.PI * .2); g.lineTo(x + r * .4, y + r * 1.3); g.lineTo(x - r * .4, y + r * 1.3); g.closePath();
    const q = g.createRadialGradient(x - r * .3, y - r * .3, 0, x, y, r * 1.4); q.addColorStop(0, "#fffbe0"); q.addColorStop(1, "#ffd23f"); g.fillStyle = q; g.fill(); g.fillStyle = "#9aa3ad"; g.fillRect(x - r * .42, y + r * 1.3, r * .84, r * .5);
    g.strokeStyle = "#ffd23f"; g.lineWidth = k * .007; g.lineCap = "round"; for (const a of [-2.4, -1.57, -.74]) { g.beginPath(); g.moveTo(x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35); g.lineTo(x + Math.cos(a) * r * 1.75, y + Math.sin(a) * r * 1.75); g.stroke(); } g.restore(); },
  /* a knife and a fork held up beside the face */
  cutlery: (g, s, k) => { for (const d of [-1, 1]) { const x = s.head[0] + d * k * .21, y = s.mouth[1] + k * .03; g.save(); g.translate(x, y); g.rotate(-d * .08); g.scale(1.6, 1.6); const q = g.createLinearGradient(-k * .02, 0, k * .02, 0); q.addColorStop(0, "#b8c0c8"); q.addColorStop(.5, "#f6f8fa"); q.addColorStop(1, "#98a2ad"); g.fillStyle = q;
    g.beginPath(); g.roundRect(-k * .01, 0, k * .02, k * .14, k * .01); g.fill();
    if (d < 0) { g.beginPath(); g.moveTo(-k * .012, 0); g.lineTo(-k * .012, -k * .14); g.quadraticCurveTo(k * .025, -k * .1, k * .012, 0); g.closePath(); g.fill(); }
    else { g.beginPath(); g.roundRect(-k * .02, -k * .045, k * .04, k * .05, k * .012); g.fill(); for (const t of [-.015, -.005, .005, .015]) { g.fillRect(t * k - k * .003, -k * .11, k * .006, k * .07); } }
    g.restore(); } },
  /* soft puppy ears on top of the head and a round dark nose */
  puppy: (g, s, k) => { const n = s.mouth, [x, y] = [n[0], n[1] - k * .05]; g.beginPath(); g.ellipse(x, y, k * .028, k * .02, s.roll, 0, Math.PI * 2); const q = g.createRadialGradient(x - k * .008, y - k * .008, 0, x, y, k * .03); q.addColorStop(0, "#6b4a3a"); q.addColorStop(1, "#22140e"); g.fillStyle = q; g.fill();
    g.beginPath(); g.ellipse(x - k * .008, y - k * .007, k * .008, k * .004, 0, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,.7)"; g.fill();
    for (const d of [-1, 1]) { const ex = s.top[0] + d * k * .13, ey = s.top[1] + k * .05; g.save(); g.translate(ex, ey); g.rotate(s.roll + d * .5); g.beginPath(); g.ellipse(0, k * .05, k * .045, k * .095, 0, 0, Math.PI * 2);
      const c = g.createLinearGradient(0, -k * .05, 0, k * .15); c.addColorStop(0, "#a7744f"); c.addColorStop(1, "#6e4528"); g.fillStyle = c; g.fill(); g.beginPath(); g.ellipse(0, k * .06, k * .025, k * .065, 0, 0, Math.PI * 2); g.fillStyle = "rgba(240,180,160,.55)"; g.fill(); g.restore(); } },
  question: (g, s, k) => { g.save(); g.font = `bold ${k * .09}px sans-serif`; g.textAlign = "center"; g.lineWidth = k * .012; g.strokeStyle = "#fff"; g.fillStyle = "#6a5cff"; for (const [x, y, z] of [[.15, -.02, 1], [.22, .06, .7]]) { g.save(); g.translate(s.top[0] + x * k, s.top[1] + y * k); g.scale(z, z); g.strokeText("?", 0, 0); g.fillText("?", 0, 0); g.restore(); } g.restore(); },
  /* a big glossy heart held in front of the chest */
  heldHeart: (g, s, k) => heart(g, s.chin[0], s.chin[1] + k * .15, k * .075, "#ff3d6e", "rgba(255,255,255,.95)"),
  blush: (g, s, k) => { for (const e of [s.eyeL, s.eyeR]) { const x = e[0] + (e === s.eyeL ? 1 : -1) * k * .012, y = e[1] + k * .055, q = g.createRadialGradient(x, y, 0, x, y, k * .04); q.addColorStop(0, "rgba(255,90,120,.45)"); q.addColorStop(1, "rgba(255,90,120,0)"); g.fillStyle = q; g.fillRect(x - k * .05, y - k * .05, k * .1, k * .1); } },
};
/* the halo is an ellipse above the head, seen a little from above: its back half behind the hair, its front half in front */
function ring(g: G, s: Spots, k: number, front: boolean) {
  const [x, y] = [s.top[0], s.top[1] - k * .02]; g.save(); g.translate(x, y); g.rotate(s.roll);
  g.beginPath(); g.ellipse(0, 0, k * .12, k * .035, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
  g.lineWidth = k * .022; g.strokeStyle = "#e0a91c"; g.stroke(); g.lineWidth = k * .012; g.strokeStyle = "#ffe27a"; g.stroke(); g.restore();
}
/* things that circle round the head (dizzy, in love): the ones in front of it and the ones behind */
function ringOf(g: G, s: Spots, k: number, front: boolean, each: (x: number, y: number, r: number, i: number) => void) {
  const [x, y] = [s.top[0], s.top[1] + k * .03]; g.save(); g.beginPath(); g.ellipse(x, y, k * .17, k * .045, s.roll, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); g.lineWidth = k * .008; g.strokeStyle = "#f2c23a"; g.stroke(); g.restore();
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .4, sy = Math.sin(a); if ((sy > 0) !== front) continue; each(x + Math.cos(a) * k * .17, y + sy * k * .045, k * .018 * (1 + sy * .25), i); }
}
const BEHIND: Partial<Record<Sticker, Draw>> = {halo: (g, s, k) => ring(g, s, k, false), heartsRing: (g, s, k) => ringOf(g, s, k, false, (x, y, r, i) => heart(g, x, y, r * 1.3, i % 2 ? "#ff5c8a" : "#ff9ab8", "#fff")), stars: (g, s, k) => ringOf(g, s, k, false, (x, y, r, i) => star(g, x, y, r * 1.5, "#ffe98a", 5, .45, i))};

/* what to draw behind the figure and what in front of it */
export function stickers(list: Sticker[]): [(g: G, s: Spots, size: number) => void, (g: G, s: Spots, size: number) => void] {
  const run = (t: Partial<Record<Sticker, Draw>>) => (g: G, s: Spots) => { for (const n of list) t[n]?.(g, s, s.scale); };
  return [run(BEHIND), run(FRONT)];
}
export {mid};
