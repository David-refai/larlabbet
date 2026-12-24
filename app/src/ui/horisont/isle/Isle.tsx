/* The island of a grade (David 2026-12-24: cartoon 3D, bottom to top, every grade its own island).
   Out: the island seen from outside, a tap goes in. In: the climb from the gate through one terrace for each subject up to the grade's own building; every lesson and test is a station on the road.
   The ground, the plants and the landmarks are pictures (tools/blender/isle); stations, titles, signs, stars and the pupil's figure are live. plan.ts says where everything lies, course.ts what there is. */
import {useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties} from "react";
import "./isle.css";
import {Ic} from "../icons";
import {S, saveLocal} from "../../../legacy/core.js";
import {COLS, ROWS, place, trip} from "../../../avatar/trip";
import {useFigure} from "../kids/kids";
import {SPRITES, between, plan, type Plan, type Pt} from "./plan";
import {ISLES, course, nextIn, standing, type Course, type Stop} from "./course";

/* what Lektioner shows in a grade that has an island: from outside, inside, or the list. Remembered on the device */
type Where = "out" | "in" | "list";
type Kept = {view?: Where; at?: string};
const kept = (): Kept => S.hzLesView || {};
const keep = (k: Kept) => { S.hzLesView = Object.assign({}, kept(), k); saveLocal(); };
export const isleOn = () => ISLES.includes(S.grade) && kept().view !== "list";
export const hasIsle = () => ISLES.includes(S.grade);
export const showList = (on: boolean) => keep({view: on ? "list" : "in"});
/* Hem and the breadcrumbs lead to a subject or a chapter: straight in, to that place */
let aim: {subject?: string; chapter?: string} | null = null;
export function isleGo(subject?: string, chapter?: string) { if (!hasIsle() || kept().view === "list") return; aim = {subject, chapter}; keep({view: "in"}); }

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const pic = (n: string) => `body/${SPRITES[n]?.[4] ? "isle7" : "isle"}/${n}.webp`;

function useWidth() {
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return; const f = () => setW(Math.round(el.getBoundingClientRect().width)); f();
    const ro = window.ResizeObserver ? new ResizeObserver(f) : null; ro?.observe(el); return () => ro?.disconnect();
  }, []);
  return [ref, w] as const;
}

/* a picture of a thing, standing with its foot at (x, y). edge: where the island ends on the left, a shadow does not fall further than that */
function Thing({name, x, y, u, size, z, cls = "", edge = -1e9}: {name: string; x: number; y: number; u: number; size: number; z: number; cls?: string; edge?: number}) {
  const s = SPRITES[name]; if (!s) return null;
  const left = x - s[0] * size * u, over = edge - left, mask = over > 0 ? `linear-gradient(90deg, transparent ${over}px, #000 ${over + .3 * u}px)` : undefined;
  return <img className={"isp " + cls} src={pic(name)} alt="" draggable={false} loading="lazy" style={{left, top: y - s[1] * size * u, width: s[2] * size * u, height: s[3] * size * u, zIndex: z, maskImage: mask, WebkitMaskImage: mask}} />;
}

function Station({s, x, y, u, z, now, next, wide, pop}: {s: Stop; x: number; y: number; u: number; z: number; now: boolean; next: boolean; wide: number; pop: boolean}) {
  const goal = s.kind === "exam", plate = goal ? "goldst" : next ? "ring" : "st-" + s.color;
  const state = s.kind === "exam" ? s.note : s.locked ? "låst" : s.done ? "klar" : now ? "nästa" : s.pct ? `${s.pct} % klar` : "";
  /* the button has no layer of its own (--z is for what lies in it), so that its name lies over the shadows of the things in front of it */
  return <button className={`ist is-${s.kind} c-${s.color}${s.done ? " done" : ""}${now ? " now" : ""}${next ? " next" : ""}${s.locked ? " locked" : ""}${pop ? " pop" : ""}`} data-l={s.key} style={{left: x - wide / 2, top: y, width: wide, ["--z" as string]: z} as CSSProperties}
    aria-label={`${goal ? "" : `Lektion ${s.n}: `}${s.title}${state ? ", " + state : ""}`} onClick={s.open}>
    <Thing name={plate} x={0} y={0} u={u} size={1} z={z} cls="ipl" />
    {goal && <Thing name="cup" x={0} y={0} u={u} size={.8} z={z + 1} cls="icup" />}
    {s.kind === "lesson" && (s.done ? <Thing name="star" x={0} y={0} u={u} size={1.12} z={z + 1} cls="istar" /> : <b className="ino">{s.n}</b>)}
    {s.locked && <img className="ilock" src="body/hz-lock.webp" alt="" />}
    <span className="ilb"><span>{s.title}</span>{s.note && <em className={s.kind === "exam" ? s.locked ? "no" : "yes" : ""}>{s.note}</em>}{!!s.pct && <i className="ipct"><u style={{width: s.pct + "%"}} /></i>}</span>
  </button>;
}

/* the pupil's figure on its station. After a finished lesson it runs along the road to the next one (avatar/trip.ts) */
function Walker({p, at, px, u, from, onThere}: {p: Plan; at: string; px: (q: Pt) => {x: number; y: number}; u: number; from?: string; onThere: () => void}) {
  const fig = useFigure(), el = useRef<HTMLSpanElement>(null), spot = p.spots.find(s => s.key === at)!, h = (fig.person ? 1.95 : 1.4) * u, home = px({x: spot.x, u: spot.u + .05}), gone = useRef("");
  useLayoutEffect(() => {
    const e = el.current; if (!e || gone.current === at) return; gone.current = at;
    const road = from && from !== at && !still() && typeof e.animate === "function" ? between(p, from, at).map(px) : [];
    if (road.length < 2) { onThere(); return; }
    road[road.length - 1] = home; const sheet = e.querySelector<HTMLElement>(".kmoves"); let go: Animation;
    if (sheet) {
      const steps = trip(road, h / 2.06), ms = steps[steps.length - 1].at; e.classList.add("walking");
      sheet.animate(steps.map(q => ({offset: q.at / ms, backgroundPosition: place(q.cell), easing: "step-end"})), ms);
      go = e.animate(steps.map(q => ({offset: q.at / ms, transform: `translate(${q.x - home.x}px, ${q.y - home.y}px)`})), ms);
      const stop = () => e.classList.remove("walking"); go.finished.then(stop, stop);
    } else go = e.animate(road.map((q, i) => ({transform: `translate(${q.x - home.x}px, ${q.y - home.y - (i % 3 === 1 && i < road.length - 1 ? .22 * u : 0)}px)`})), {duration: Math.min(3600, 700 + road.length * 70), easing: "ease-in-out"});
    go.finished.then(onThere, () => {});
  }, [at, u]);
  return <span ref={el} className={"ifig kfig " + fig.kind + (fig.person ? " person" : "") + (fig.moves ? " hops" : "")} aria-hidden="true" style={{left: home.x, top: home.y, zIndex: 100000, ["--fh" as string]: h + "px"} as CSSProperties}>
    {fig.cap && <img className="kcapimg" src="body/hz-cap.webp" alt="" />}<img className="kfigimg" src={fig.src} alt="" />
    {fig.moves && <i className="kmoves" style={{backgroundImage: `url("${fig.moves}")`, backgroundSize: `${COLS * 100}% ${ROWS * 100}%`}} />}</span>;
}

function Sky() {
  return <div className="isky" aria-hidden="true">{[1, 2, 3, 1, 2].map((n, i) => <img key={i} className={"icl k" + i} src={`body/hz-cloud-${n}.webp`} alt="" />)}</div>;
}

/* ---------- inside ---------- */
function Inside({c, out, list, english}: {c: Course; out: () => void; list: () => void; english: () => void}) {
  const [ref, w] = useWidth(), screen = document.documentElement.clientWidth, phone = screen < 640, u = phone ? Math.min(46, w / 11.3) : Math.min(57, w / 15.5);
  const p = useMemo(() => plan(c.terraces, c.goals, phone), [phone, JSON.stringify(c.terraces), c.goals.join()]);
  const at = standing(c), was = useRef(kept().at), [pop, setPop] = useState(""), pad = phone ? 26 : 34;
  const px = (q: Pt) => ({x: w / 2 + q.x * u, y: pad + (p.top - q.u) * u}), H = pad + (p.top - p.low) * u + (phone ? 90 : 40);
  const z = (v: number) => 10 + Math.round((p.top - v) * 20), wide = (phone ? 2.9 : 2.62) * u;
  const nexts = c.subs.map(s => nextIn(c, s)).filter(Boolean), now = at ? c.stops[at] : undefined;
  const box = () => ref.current!.getBoundingClientRect().top + scrollY;
  const look = (v: number, smooth = true) => scrollTo({top: box() + v - innerHeight * .56, behavior: smooth && !still() ? "smooth" : "auto"});
  const toSpot = (k: string, smooth = true) => { const s = p.spots.find(q => q.key === k); if (s) look(px(s).y, smooth); };
  useLayoutEffect(() => {
    if (!w) return;
    const sub = aim?.subject && c.subs.find(s => s.id === aim!.subject), ch = sub && aim?.chapter && sub.chaps.find(x => x.id === aim!.chapter), to = ch ? ch.first : sub ? nextIn(c, sub) || sub.keys[0] : at; aim = null;
    if (to) { toSpot(to, false); const t = setTimeout(() => toSpot(to, false), 60); return () => clearTimeout(t); } /* once more after the page has put itself at the top */
  }, [w > 0]);
  /* a sign moves aside when the figure stands in front of it */
  const me = p.spots.find(s => s.key === at), aside = (t: Plan["signs"][number]) => me && t.u - me.u > .2 && t.u - me.u < 2 && me.x * t.side > .5 ? me.x - t.side * .8 : t.x;
  const there = () => { if (!at) return; if (was.current && was.current !== at) { setPop(at); setTimeout(() => setPop(""), 1500); } was.current = at; keep({at}); };
  return <div className={"isl in" + (phone ? " ph" : "")} style={{["--u" as string]: u + "px", ["--vw" as string]: screen + "px"} as CSSProperties}>
    <Sky />
    <nav className="hzcard hztools isbar" aria-label="Ön">
      <button className="hzchip" id="isout" onClick={out}><Ic n="back" s={15} />Öarna</button>
      {c.subs.map(s => <button key={s.id} className="hzchip isub" data-s={s.id} onClick={() => { const k = nextIn(c, s) || s.keys[0]; if (k) toSpot(k); }}><Ic n={s.icon} s={15} />{s.name}<span className="iscnt">{s.done}/{s.total}</span></button>)}
      <span className="hzsp" />
      <button className="hzchip" id="islist" onClick={list}><Ic n="file" s={15} />Lista</button>
    </nav>
    <div className="isgrid">
      <aside className="ispan hzcard">
        <div className="ispt"><button className="hzchip" id="isout2" onClick={out}><Ic n="back" s={15} />Öarna</button><button className="hzchip" id="islist2" onClick={list}><Ic n="file" s={15} />Lista</button></div>
        {c.subs.map(s => <section key={s.id}><h3><Ic n={s.icon} s={17} />{s.name}<em>{s.done} av {s.total}</em></h3>
          {s.chaps.map(h => <button key={h.id} className={"ischap c-" + h.color} data-c={h.id} onClick={() => toSpot(h.first)}><i />{h.title || "Alla berättelser"}<em>{h.done}/{h.total}</em></button>)}</section>)}
      </aside>
      <div className="iscene" ref={ref} style={{height: w ? H : 600}}>{w > 0 && <>
        {p.ground.map(g => { const q = px({x: g.x, u: g.u}); return <img key={g.z} className="igr" src={g.src} alt="" draggable={false} style={{left: q.x, top: q.y, width: g.w * u, height: g.h * u + .6, zIndex: g.z - 5}} />; })}
        {p.falls.map((f, i) => { const q = px({x: f.x - f.w, u: f.top}); return <i key={i} className="ifall" aria-hidden="true" style={{left: q.x, top: q.y, width: f.w * 2 * u, height: (f.top - f.low) * u, zIndex: 1}} />; })}
        {p.things.map(t => { const q = px(t); return t.name === "booth" ? <button key={t.key} className="ibooth" id="isgram" style={{left: q.x, top: q.y, zIndex: z(t.u)}} aria-label="Engelska: grammatik" onClick={english}><Thing name="booth" x={0} y={0} u={u} size={t.size} z={0} /><span className="iplate">Engelska</span></button>
          : <Thing key={t.key} name={t.name} x={q.x} y={q.y} u={u} size={t.size} z={z(t.u)} edge={w / 2 - (p.edge - .05) * u} cls={/^(tree|bush)/.test(t.name) ? "sway" : t.name === "balloon" ? "bob" : ""} />; })}
        {p.plates.map(t => { const s = c.subs.find(x => x.id === t.terrace)!, q = px(t); return <div key={t.terrace} className="isubp" data-s={s.id} style={{left: q.x, top: q.y, zIndex: z(t.u) + 6}}><b>{s.name}</b><span>{s.done} av {s.total}</span></div>; })}
        {p.signs.map(t => { const h = c.subs.flatMap(s => s.chaps).find(x => x.id === t.chap)!, q = px({x: aside(t), u: t.u}); return <div key={t.chap} className={"isign c-" + h.color + (t.side > 0 ? " r" : "")} style={{left: q.x, top: q.y, zIndex: 40000}}><i>{h.no}</i>{h.title}</div>; })}
        {p.spots.map(s => { const q = px(s), st = c.stops[s.key]; return <Station key={s.key} s={st} x={q.x} y={q.y} u={u} z={z(s.u)} wide={wide} now={s.key === at} next={nexts.includes(s.key)} pop={pop === s.key} />; })}
        {at && <Walker p={p} at={at} px={px} u={u} from={was.current} onThere={there} />}
      </>}</div>
    </div>
    {now && <div className="isnow hzcard"><div><span>{now.kind === "exam" ? "Dags för prov" : now.pct ? "Fortsätt där du var" : "Nästa på vägen"}</span><b>{now.title}</b></div>
      <button className="hzchip" id="isfind" aria-label="Visa var jag är" onClick={() => at && toSpot(at)}><Ic n="target" s={18} /></button>
      <button className="hzbtn sm" id="isgo" onClick={now.open}>{now.pct ? "Fortsätt" : "Starta"}<Ic n="play" s={13} /></button></div>}
  </div>;
}

/* ---------- from outside ---------- */
function Outside({c, enter, list}: {c: Course; enter: () => void; list: () => void}) {
  const fig = useFigure(), [going, setGoing] = useState(false), t = useRef(0); useEffect(() => () => clearTimeout(t.current), []);
  const go = () => { if (going) return; if (still()) { enter(); return; } setGoing(true); t.current = window.setTimeout(enter, 620); };
  return <div className={"isl out" + (going ? " going" : "")}>
    <Sky />
    <div className="isoh"><h1>Årskurs {S.grade}</h1><p>{c.done ? `Du har klarat ${c.done} av ${c.total} lektioner på ön.` : `${c.total} lektioner väntar på ön.`}</p></div>
    <button className="isoi" id="isin" aria-label={`Gå in på ön för årskurs ${S.grade}`} onClick={go}><img className="isle" src="body/isle7/out.webp" alt="" draggable={false} />
      <span className={"ifig kfig " + fig.kind + (fig.person ? " person" : "")}>{fig.cap && <img className="kcapimg" src="body/hz-cap.webp" alt="" />}<img className="kfigimg" src={fig.src} alt="" /></span></button>
    <div className="isob"><button className="hzbtn" id="isenter" onClick={go}>Gå in på ön<Ic n="chevR" s={16} /></button><button className="hzchip" id="islist" onClick={list}><Ic n="file" s={15} />Lista</button></div>
    <div className="isos">{c.subs.map(s => <span key={s.id} className="hzcard"><Ic n={s.icon} s={18} /><b>{s.name}</b><i className="hzprog"><u style={{width: Math.round(100 * s.done / Math.max(1, s.total)) + "%"}} /></i><em>{s.done}/{s.total}</em></span>)}</div>
  </div>;
}

export function Isle({list, english}: {list: () => void; english: () => void}) {
  const [v, setV] = useState<Where>(kept().view === "in" ? "in" : "out"), c = course(S.grade), to = (x: Where) => { keep({view: x}); setV(x); if (x === "out") scrollTo(0, 0); };
  useLayoutEffect(() => { document.body.classList.add("isleon"); return () => document.body.classList.remove("isleon"); }, []);
  const ls = () => { showList(true); list(); };
  return v === "in" ? <Inside c={c} out={() => to("out")} list={ls} english={english} /> : <Outside c={c} enter={() => to("in")} list={ls} />;
}
