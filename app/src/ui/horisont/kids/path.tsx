/* The island path: one chapter as a scene of floating islands in the sky, joined by a road that winds in an S.
   The islands, clouds, stones, trophy, lock, stars and floating numbers are 3D renders (Blender, see docs/art-horisont.md),
   stored as transparent pictures in body/hz-*.webp. Titles, progress and buttons stay live HTML on top.
   The scene fits the space it is given (one chapter on one screen); on a phone it becomes a zigzag down the page.
   It knows nothing about lessons: any page (grades 2-6 today, maybe 7-9 later) passes the stops to show. */
import {STRIDE, WALK} from "../../../avatar";
import {useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode} from "react";

export type Stop = {
  key: string; kind: "done" | "now" | "todo" | "exam";
  head: string; title?: string; note?: ReactNode;
  stars?: number; locked?: boolean; action?: string; actionId?: string;
  onOpen: () => void;
};
/* who stands on the current island. "full" is a whole figure standing on the stone, "face" a round portrait on a pin.
   Olle is the default; the picture the pupil chose, or the avatar they designed, takes his place.
   person: a standing human, drawn taller than the animals. walk: a strip of WALK pictures of the figure running to the right. hop: a strip of HOP pictures of one real jump, which it does now and then while it stands. */
export type Figure = {src: string; kind: "full" | "face"; cap?: boolean; person?: boolean; walk?: string; hop?: string};
export const OLLE: Figure = {src: "body/owl-olle-point.webp", kind: "full", cap: true};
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

/* ms the island bounces before it opens (the same time as kpop in kids.css): long enough to see, short enough to feel instant */
const POP = 190;
function IslandStop({s, p, iw, fig, here, flip, party}: {s: Stop; p: Pt; iw: number; fig: Figure; here: boolean; flip: boolean; party?: boolean}) {
  const ih = iw * ISLE_RATIO, cw = Math.max(150, Math.min(178, iw * 0.52));
  const [pop, setPop] = useState(false), t = useRef(0);
  useEffect(() => () => clearTimeout(t.current), []);
  /* a tap makes the island dip, spring back and flash before it opens. The CSS :active state alone is not enough:
     a quick tap on a phone never shows it. With reduced motion the stop opens at once. */
  const open = () => {
    if (t.current) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { s.onOpen(); return; }
    setPop(true);
    t.current = window.setTimeout(() => { t.current = 0; setPop(false); s.onOpen(); }, POP);
  };
  return <div className={"kisle " + s.kind + (s.locked ? " locked" : "") + (here ? " here" : "") + (flip ? " flip" : "") + (party ? " lit" : "") + (pop ? " pop" : "")} style={{left: p.x, top: p.y, ["--kw" as string]: iw + "px", ["--cw" as string]: cw + "px"}} data-k={s.key}>
    <img className="kisimg" src={IMG("isle-" + s.kind)} alt="" draggable={false} width={iw} height={ih} style={{left: -iw * ISLE_AX, top: -ih * ISLE_AY}} />
    {here && <span className="kolle"><span className={"kfig " + fig.kind + (fig.person ? " person" : "") + (fig.hop ? " hops" : "")}>{fig.cap && <img className="kcapimg" src={IMG("cap")} alt="" />}<img className="kfigimg" src={fig.src} alt="" />{fig.walk && <i className="kwalk" style={{backgroundImage: `url("${fig.walk}")`}} aria-hidden="true" />}{fig.hop && <i className="kjump" style={{backgroundImage: `url("${fig.hop}")`}} aria-hidden="true" />}</span><img className="kperch" src={IMG("perch")} alt="" /></span>}
    {party && <span className="kparty" aria-hidden="true">{Array.from({length: 14}, (_, i) => <i key={i} style={{["--a" as string]: (i * 360 / 14 + (i % 2) * 12) + "deg", ["--r" as string]: (0.55 + (i % 3) * 0.17).toFixed(2)}} className={i % 3 ? "dot" : "st"} />)}</span>}
    <button className="kgc" aria-label={s.head + (s.title ? " " + s.title : "")} onClick={open}>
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

/* A sampled walk along the road from one island to another, for the figure's trip */
function walk(segs: [Pt, Pt, Pt, Pt][], from: number, to: number) {
  const out: Pt[] = [];
  for (let i = from; i < to; i++) for (let t = 0; t < 1; t += 1 / 12) out.push(at(segs[i], t));
  return out;
}

/* from: the stop the figure stood on last time; onArrive tells the page where it stands now, so after a finished
   lesson it walks (hops) along the road to the next island. With reduced motion it is simply there. */
export function IslandPath({stops, empty, figure = OLLE, from, onArrive}: {stops: Stop[]; empty?: ReactNode; figure?: Figure; from?: string; onArrive?: (key: string) => void}) {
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
  /* the figure stands on the lesson to do next; when every lesson is done it waits at the last stop (the chapter test, if there is one) */
  const nowAt = stops.findIndex(s => s.kind === "now"), cur = nowAt >= 0 ? nowAt : allDone ? n - 1 : -1;
  const curKey = cur >= 0 ? stops[cur].key : "", gone = useRef(""), [party, setParty] = useState("");
  useLayoutEffect(() => {
    if (!curKey || gone.current === curKey || sz.l === 0 && sz.vw === 1200) return;
    gone.current = curKey;
    const a = from ? stops.findIndex(s => s.key === from) : -1, el = box.current?.querySelector<HTMLElement>(".kfig");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    /* on a phone the path is longer than the screen: bring the figure into view (after the page has put itself at the top) */
    if (phone) setTimeout(() => {
      const c = box.current?.querySelector(".kisle.here .kgc"), r = c?.getBoundingClientRect();
      if (c && r && (r.top < 0 || r.bottom > innerHeight - 90)) c.scrollIntoView({block: "center", behavior: still ? "auto" : "smooth"});
    }, 60);
    if (el && a >= 0 && a < cur && !still && el.animate) {
      /* the stone and the cap have fixed proportions in the CSS, so this is right even before their pictures have loaded */
      const sr = box.current!.getBoundingClientRect(), fr = el.getBoundingClientRect();
      const fx = fr.left + fr.width / 2 - sr.left, fy = fr.bottom - sr.top;
      const path = walk(segs, a, cur).slice(0, -3); /* the last hop goes from the road straight to the stone, not over the card */
      const strides = el.querySelector<HTMLElement>(".kwalk");
      const frames = path.map((q, i) => ({transform: `translate(${q.x - fx}px, ${q.y - fy - (!strides && i % 3 === 1 ? 14 : 0)}px)`}));
      frames.push({transform: "translate(0, 0)"});
      const ms = strides ? Math.min(5200, 1200 + path.length * 95) : Math.min(3200, 900 + path.length * 60), go = el.animate(frames, {duration: ms, easing: "ease-in-out"});
      if (strides) {
        /* the designed figure really runs: step pictures go on while it moves, and it turns to face the way it is going */
        el.classList.add("walking");
        const n = path.length, face = path.map((q, i) => ((path[i + 1] || {x: fx}).x < q.x - .5 ? -1 : 1));
        strides.animate([...face, face[n - 1]].map(v => ({transform: `scaleX(${v})`, easing: "step-end"})), {duration: ms, easing: "ease-in-out"});
        strides.animate([{backgroundPositionX: "0%"}, {backgroundPositionX: `${100 * WALK / (WALK - 1)}%`}], {duration: STRIDE, iterations: Math.ceil(ms / STRIDE), easing: `steps(${WALK})`});
        const stop = () => el.classList.remove("walking"); go.finished.then(stop, stop);
      }
      /* on arrival the new island lights up and a burst of stars celebrates the finished lesson */
      go.finished.then(() => { setParty(curKey); setTimeout(() => setParty(""), 1800); }).catch(() => {});
    }
    if (from !== curKey && onArrive) onArrive(curKey);
  }, [curKey, sz.w, sz.l]);
  /* the sky pieces shift a little with the pointer, more for the near ones, so the scene has depth (mouse only) */
  const tilt = (e: RPointerEvent) => {
    if (e.pointerType !== "mouse" || !box.current) return;
    const r = box.current.getBoundingClientRect(), d = box.current.querySelector<HTMLElement>(".kdecos");
    if (d) { d.style.setProperty("--px", ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3)); d.style.setProperty("--py", ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3)); }
  };
  return <div className={"kscene" + (tight ? " tight" : "")} ref={box} style={{height: n ? H : 300}} onPointerMove={tilt}>
    {/* the sky's pieces (big soft clouds, a balloon, 3D numbers and signs) sit in a strip that reaches the window edge, clipped so the page never scrolls sideways */}
    <div className="kdecos" aria-hidden="true" style={{left: -sz.l, width: sz.vw}}>
      <img className="kdeco c4" src={IMG("cloud-2")} alt="" /><img className="kdeco c1" src={IMG("cloud-3")} alt="" /><img className="kdeco c2" src={IMG("cloud-1")} alt="" /><img className="kdeco c3" src={IMG("cloud-2")} alt="" />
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
      {stops.map((s, i) => <IslandStop key={s.key} s={s} p={pts[i]} iw={iw} fig={figure} here={i === cur} flip={phone && pts[i].x > sz.w / 2} party={party === s.key} />)}
    </>}
  </div>;
}
