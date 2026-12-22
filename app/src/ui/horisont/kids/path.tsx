/* The island path: one chapter as a scene of floating islands in the sky, joined by a road that winds in an S.
   The islands, clouds, stones, trophy, lock, stars and floating numbers are 3D renders (Blender, see docs/art-horisont.md),
   stored as transparent pictures in body/hz-*.webp. Titles, progress and buttons stay live HTML on top.
   The scene fits the space it is given (one chapter on one screen); on a phone it becomes a zigzag down the page.
   It knows nothing about lessons: any page (grades 2-6 today, maybe 7-9 later) passes the stops to show. */
import {useLayoutEffect, useRef, useState, type ReactNode} from "react";

export type Stop = {
  key: string; kind: "done" | "now" | "todo" | "exam";
  head: string; title?: string; note?: ReactNode;
  stars?: number; locked?: boolean; action?: string; actionId?: string;
  onOpen: () => void;
};
const IMG = (n: string) => `body/hz-${n}.webp`;
/* where the middle of the island's top sits in its picture (fractions of the picture) */
const ISLE_AX = 0.505, ISLE_AY = 0.263, ISLE_RATIO = 0.56;

type Pt = {x: number; y: number};
/* the stops in rows that turn back and forth (an S), sized to fit W x H */
function layout(n: number, W: number, H: number, phone: boolean) {
  if (phone) {
    const iw = Math.min(230, W * 0.62), step = iw * 1.05 + 70;
    const pts = Array.from({length: n}, (_, i) => ({x: W * (i % 2 ? 0.64 : 0.36), y: 150 + i * step}));
    return {pts, iw, H: 150 + (n - 1) * step + iw * 0.5 + 40, tight: false};
  }
  const rows = n <= 3 ? 1 : n <= 8 ? 2 : 3, per = Math.ceil(n / rows);
  /* the right edge keeps room for Olle, who stands to the right of the current island */
  const pad = Math.min(150, W * 0.13), padR = pad + Math.min(70, W * 0.07), colW = per > 1 ? (W - pad - padR) / (per - 1) : 0;
  let iw = Math.max(190, Math.min(330, (per > 1 ? colW : W * 0.5) * 1.12));
  const top = 160, bottom = iw * 0.5;
  let rowGap = rows > 1 ? (H - top - bottom) / (rows - 1) : 0;
  /* islands shrink when the rows are close, so a card never sits on the island above it */
  if (rows > 1) { iw = Math.max(180, Math.min(iw, rowGap * 0.95)); rowGap = (H - top - iw * 0.5) / (rows - 1); }
  const pts = Array.from({length: n}, (_, i) => {
    const r = Math.floor(i / per), k = i % per, inRow = Math.min(per, n - r * per);
    /* a short return row sits between the columns above, so its stops are not hidden under them */
    const col = r % 2 ? per - 1 - k - (inRow < per ? 0.5 : 0) : k;
    const x = per > 1 ? pad + col * colW : W / 2;
    const y = (rows > 1 ? top + r * rowGap : H * 0.52) + (k % 2 ? 22 : -14);
    return {x, y};
  });
  return {pts, iw, H, tight: per >= 4};
}
/* a smooth curve through the points; on a turn between rows it swings out past the edge, like the mockup's S */
function curve(pts: Pt[]) {
  const segs: [Pt, Pt, Pt, Pt][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const turn = Math.abs(p2.y - p1.y) > 120;
    if (turn) { const side = p1.x > 300 ? 1 : -1, out = 110 * side; segs.push([p1, {x: p1.x + out, y: p1.y + 10}, {x: p2.x + out, y: p2.y - 10}, p2]); continue; }
    segs.push([p1, {x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6}, {x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6}, p2]);
  }
  return segs;
}
const dOf = (segs: [Pt, Pt, Pt, Pt][]) => segs.length ? `M${segs[0][0].x} ${segs[0][0].y}` + segs.map(s => `C${s[1].x} ${s[1].y} ${s[2].x} ${s[2].y} ${s[3].x} ${s[3].y}`).join("") : "";
const at = (s: [Pt, Pt, Pt, Pt], t: number): Pt => {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return {x: a * s[0].x + b * s[1].x + c * s[2].x + d * s[3].x, y: a * s[0].y + b * s[1].y + c * s[2].y + d * s[3].y};
};
/* stepping stones every `gap` pixels along the curve, leaving room around the islands */
function stones(segs: [Pt, Pt, Pt, Pt][], gap: number, clear: number) {
  const out: Pt[] = [];
  for (const s of segs) {
    const pts: Pt[] = []; for (let i = 0; i <= 60; i++) pts.push(at(s, i / 60));
    let len = 0; const L = [0]; for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); L.push(len); }
    for (let d = clear; d <= len - clear; d += gap) { const i = L.findIndex(v => v >= d); out.push(pts[Math.max(0, i)]); }
  }
  return out;
}

function IslandStop({s, p, iw}: {s: Stop; p: Pt; iw: number}) {
  const ih = iw * ISLE_RATIO, cw = Math.max(150, Math.min(178, iw * 0.52));
  return <div className={"kisle " + s.kind + (s.locked ? " locked" : "")} style={{left: p.x, top: p.y, ["--kw" as string]: iw + "px", ["--cw" as string]: cw + "px"}} data-k={s.key}>
    <img className="kisimg" src={IMG("isle-" + s.kind)} alt="" draggable={false} width={iw} height={ih} style={{left: -iw * ISLE_AX, top: -ih * ISLE_AY}} />
    {s.kind === "now" && <span className="kolle"><img className="kcapimg" src={IMG("cap")} alt="" /><img className="kowl" src="body/owl-olle-point.webp" alt="" /><img className="kperch" src={IMG("perch")} alt="" /></span>}
    <button className="kgc" aria-label={s.head + (s.title ? " " + s.title : "")} onClick={s.onOpen}>
      {s.stars != null && <span className="kgtop kstars">{[0, 1, 2].map(i => <img key={i} src={IMG(i < (s.stars || 0) ? "star" : "star-off")} alt="" />)}</span>}
      {s.kind === "exam" && <span className="kgtop"><img className="ktrophyimg" src={IMG("trophy")} alt="" /></span>}
      {s.kind === "todo" && s.locked && <span className="kgtop"><img className="klockimg" src={IMG("lock")} alt="" /></span>}
      <b>{s.head}</b>{s.title && <span className="kgt">{s.title}</span>}
      {s.note}
      {s.action && <span className="kbtn sm kstart" id={s.actionId}>{s.action}<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg></span>}
      {s.kind === "done" && <span className="kgok"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg></span>}
      {s.kind === "exam" && s.locked && <img className="kglockimg" src={IMG("lock")} alt="" />}
    </button>
  </div>;
}

export function IslandPath({stops, empty}: {stops: Stop[]; empty?: ReactNode}) {
  const box = useRef<HTMLDivElement>(null), [sz, setSz] = useState({w: 900, h: 560, l: 0, vw: 1200});
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const f = () => { const r = el.getBoundingClientRect(); setSz({w: Math.round(r.width), h: Math.round(Math.max(480, innerHeight - r.top - 16)), l: Math.round(r.left), vw: document.documentElement.clientWidth}); }; f();
    const ro = window.ResizeObserver ? new ResizeObserver(f) : null; if (ro) ro.observe(el);
    addEventListener("resize", f);
    return () => { if (ro) ro.disconnect(); removeEventListener("resize", f); };
  }, []);
  const phone = sz.w < 600, n = stops.length;
  const {pts, iw, H, tight} = layout(n, sz.w, sz.h, phone);
  const road = pts.map(p => ({x: p.x, y: p.y + iw * 0.05}));
  const segs = phone ? road.slice(1).map((p, i) => { const a = road[i]; return [a, {x: a.x, y: a.y + 90}, {x: p.x, y: p.y - 90}, p] as [Pt, Pt, Pt, Pt]; }) : curve(road);
  const allDone = stops.every(s => s.kind === "done" || s.kind === "exam");
  /* like the mockup: a paved road through the lessons, stepping stones only up to a closed chapter test at the end */
  const examLast = stops[n - 1]?.kind === "exam", cut = examLast && !allDone ? segs.length - 1 : segs.length;
  const paved = dOf(segs.slice(0, cut)), stoneAt = stones(segs.slice(cut), Math.max(46, iw * 0.24), iw * 0.42);
  return <div className={"kscene" + (tight ? " tight" : "")} ref={box} style={{height: n ? H : 300}}>
    {/* the sky's pieces (big soft clouds, a balloon, 3D numbers and signs) sit in a strip that reaches the window edge, clipped so the page never scrolls sideways */}
    <div className="kdecos" aria-hidden="true" style={{left: -sz.l, width: sz.vw}}>
      <img className="kdeco c1" src={IMG("cloud-3")} alt="" /><img className="kdeco c2" src={IMG("cloud-1")} alt="" /><img className="kdeco c3" src={IMG("cloud-2")} alt="" />
      <img className="kdeco bal" src={IMG("balloon")} alt="" />
      <img className="kdeco g1" src={IMG("glyph-1")} alt="" /><img className="kdeco g2" src={IMG("glyph-2")} alt="" /><img className="kdeco g3" src={IMG("glyph-plus")} alt="" />
      <img className="kdeco g4" src={IMG("glyph-eq")} alt="" /><img className="kdeco g5" src={IMG("glyph-div")} alt="" /><img className="kdeco g6" src={IMG("star")} alt="" />
    </div>
    {!n ? empty : <>
      <svg className="kroad" width={sz.w} height={H} aria-hidden="true">
        <defs><linearGradient id="kroadg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#eef0f8" /></linearGradient>
          <filter id="kroadb" x="-10%" y="-10%" width="120%" height="140%"><feGaussianBlur stdDeviation="7" /></filter></defs>
        {paved && <><path d={paved} className="rsh" filter="url(#kroadb)" /><path d={paved} className="rside" /><path d={paved} className="rtop" stroke="url(#kroadg)" /><path d={paved} className="rshine" /></>}
      </svg>
      {stoneAt.map((p, i) => <img key={i} className="kstone" src={IMG("stone")} alt="" style={{left: p.x, top: p.y, width: Math.max(44, iw * 0.25)}} />)}
      {stops.map((s, i) => <IslandStop key={s.key} s={s} p={pts[i]} iw={iw} />)}
    </>}
  </div>;
}
