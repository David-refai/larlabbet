/* The island of a grade (David 2026-12-24: cartoon 3D, bottom to top, every grade its own island).
   Out: the island seen from outside, a tap goes in. In: the climb from the gate through one terrace for each subject up to the grade's own building; every lesson and test is a station on the road.
   The ground, the plants and the landmarks are pictures (tools/blender/isle); stations, titles, signs, stars and the pupil's figure are live. plan.ts says where everything lies, course.ts what there is. */
import {Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties} from "react";
import "./isle.css";
import {Ic} from "../icons";
import {S, saveLocal} from "../../../legacy/core.js";
import {readyToWalk, walk} from "../../../avatar";
import {ease} from "../../../avatar/moves/rig";
import {COLS} from "../../../avatar/trip";
import {useFigure} from "../kids/kids";
import {begins, between, drawn, plan, sprite, type Plan, type Pt} from "./plan";
import {settle, type Seen, type Settled} from "./settle";
import {GATES, course, nextIn, standing, type Course, type Stop} from "./course";

/* what Lektioner shows in a grade that has an island: from outside, inside, or the list. Remembered on the device */
type Where = "out" | "in" | "list";
type Kept = {view?: Where; at?: string};
const kept = (): Kept => S.hzLesView || {};
const keep = (k: Kept) => { S.hzLesView = Object.assign({}, kept(), k); saveLocal(); };
export const hasIsle = () => !!GATES[S.grade] && drawn(S.grade);
export const isleOn = () => hasIsle() && kept().view !== "list";
export const showList = (on: boolean) => keep({view: on ? "list" : "in"});
/* Hem and the breadcrumbs lead to a subject or a chapter: straight in, to that place */
let aim: {subject?: string; chapter?: string} | null = null;
export function isleGo(subject?: string, chapter?: string) { if (!hasIsle() || kept().view === "list") return; aim = {subject, chapter}; keep({view: "in"}); }

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function useWidth() {
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return; const f = () => setW(el.clientWidth); /* not its box on the screen, which is smaller while the camera flies in */ f();
    const ro = window.ResizeObserver ? new ResizeObserver(f) : null; ro?.observe(el); return () => ro?.disconnect();
  }, []);
  return [ref, w] as const;
}

/* a picture of a thing, standing with its foot at (x, y). edge: where the island ends on the left, a shadow does not fall further than that */
function Thing({name, x, y, u, size, z, cls = "", edge = -1e9}: {name: string; x: number; y: number; u: number; size: number; z: number; cls?: string; edge?: number}) {
  const pic = sprite(S.grade, name); if (!pic) return null;
  const s = pic.at, left = x - s[0] * size * u, over = edge - left, mask = over > 0 ? `linear-gradient(90deg, transparent ${over}px, #000 ${over + .3 * u}px)` : undefined;
  return <img className={"isp " + cls} src={pic.src} alt="" draggable={false} loading="lazy" style={{left, top: y - s[1] * size * u, width: s[2] * size * u, height: s[3] * size * u, zIndex: z, maskImage: mask, WebkitMaskImage: mask}} />;
}

function Station({s, x, y, u, z, now, next, wide, pop, nudge, out}: {s: Stop; x: number; y: number; u: number; z: number; now: boolean; next: boolean; wide: number; pop: boolean; nudge: number; out: number}) {
  const goal = s.kind === "exam", plate = goal ? "goldst" : next ? "ring" : "st-" + s.color;
  const state = s.kind === "exam" ? s.note : s.locked ? "låst" : s.done ? "klar" : now ? "nästa" : s.pct ? `${s.pct} % klar` : "";
  /* the button has no layer of its own (--z is for what lies in it), so that its name lies over the shadows of the things in front of it */
  return <button className={`ist is-${s.kind} c-${s.color}${s.done ? " done" : ""}${now ? " now" : ""}${next ? " next" : ""}${s.locked ? " locked" : ""}${pop ? " pop" : ""}`} data-l={s.key} style={{left: x - wide / 2, top: y, width: wide, ["--z" as string]: z} as CSSProperties}
    aria-label={`${goal ? "" : `Lektion ${s.n}: `}${s.title}${state ? ", " + state : ""}`} onClick={s.open}>
    <i className="iglow" />
    <Thing name={plate} x={0} y={0} u={u} size={1} z={z} cls="ipl" />
    {goal && <Thing name="cup" x={0} y={0} u={u} size={.8} z={z + 1} cls="icup" />}
    {s.kind === "lesson" && (s.done ? <Thing name="star" x={0} y={0} u={u} size={1.12} z={z + 1} cls="istar" /> : <b className="ino">{s.n}</b>)}
    {s.locked && <img className="ilock" src="body/hz-lock.webp" alt="" />}
    <span className="ilb" style={{translate: nudge ? nudge * u + "px 0" : undefined, [out < 0 ? "left" : "right"]: out ? (document.documentElement.clientWidth <= NARROW ? -1.2 : -.7) * u : 0}}><span>{s.title}</span>{s.note && <em className={s.kind === "exam" ? s.locked ? "no" : "yes" : ""}>{s.note}</em>}{!!s.pct && <i className="ipct"><u style={{width: s.pct + "%"}} /></i>}</span>
  </button>;
}

/* a station is a raised button: how high it is, and how far it is from its middle to its edge, for a lesson and for a test (m, as in inside.py). UP = how far up the screen its top lies, seen from 38 degrees above */
const HIGH = .28, WIDE = {lesson: .8, exam: .94}, UP = HIGH * .788;
/* The pupil's figure on its station. After a finished lesson it goes along the road to the next one, from the station `from` (which is `at` when there is nowhere to go): the figure that the pupil designed walks and
   runs, live in 3D in a layer of its own (avatar/walker.ts), the others hop. moved = how much of the walk has gone (0 .. 1) */
function Walker({fig, phone, hold, p, c, at, from, px, u, moved, onThere}: {hold: boolean; fig: ReturnType<typeof useFigure>; phone: boolean; p: Plan; c: Course; at: string; from: string; px: (q: Pt) => {x: number; y: number}; u: number; moved: (part: number) => void; onThere: () => void}) {
  const el = useRef<HTMLSpanElement>(null), layer = useRef<HTMLDivElement>(null), gone = useRef(""), [goes, setGoes] = useState(false), spot = p.spots.find(s => s.key === at)!, h = (fig.person ? phone ? 1.8 : 1.95 : 1.4) * u, metre = h / 2.06;
  /* seen from above, the middle of its feet stands on the middle of the station; in the other pictures the lower edge is where the toes are */
  const above = !!fig.own && !!fig.moves, home = px({x: spot.x, u: spot.u + UP + (above ? 0 : phone ? -.06 : .04)});
  useLayoutEffect(() => {
    const e = el.current; if (!e || gone.current === at) return;
    const {road, spots} = between(p, from, at), way = road.map(q => ({...px(q), up: q.up * u})), to = (q: {x: number; y: number}, up = 0) => { const z = way[way.length - 1]; return `translate(${q.x - z.x}px, ${q.y - z.y - up}px)`; };
    /* while the camera flies in, and until it is ready to go, the figure stands where the road begins */
    e.style.transform = way.length ? to(way[0]) : ""; setGoes(way.length > 0); if (hold) { if (fig.own && way.length) readyToWalk().catch(() => {}); return; }
    const there = () => { if (gone.current !== at) return; e.style.transform = e.style.visibility = ""; setGoes(false); onThere(); };
    gone.current = at; if (!way.length || typeof e.animate !== "function") { there(); return; }
    if (fig.own) walk(layer.current!, {road: way, metre, high: HIGH * u / metre, stops: spots.map(s => ({...px(s), wide: WIDE[c.stops[s.key].kind] * u / metre}))}, {begun: () => { e.style.visibility = "hidden"; }, moved}).then(there, () => {
      /* without 3D it doesn't glide along the road: it fades here and comes back there */
      e.animate({opacity: [1, 0]}, 260).finished.then(() => { there(); e.animate({opacity: [0, 1]}, 260); }, () => {});
    });
    else e.animate(way.map((q, i) => ({transform: to(q, i % 3 === 1 && i < way.length - 1 ? .22 * u : 0)})), {duration: Math.min(3600, 700 + way.length * 70), easing: "ease-in-out"}).finished.then(there, () => {});
  }, [at, from, u, hold]);
  return <><span ref={el} className={"ifig kfig " + fig.kind + (fig.person ? " person" : "") + (above ? " above " + (goes ? "walking" : "hops") : "")} aria-hidden="true" style={{left: home.x, top: home.y, zIndex: 100000, ["--fh" as string]: h + "px"} as CSSProperties}>
    {fig.cap && <img className="kcapimg" src="body/hz-cap.webp" alt="" />}<img className="kfigimg" src={fig.src} alt="" />
    {above && <i className="kmoves" style={{backgroundImage: `url("${fig.moves}")`, backgroundSize: `${COLS * 100}% 100%`}} />}</span><div ref={layer} className="iwalk" aria-hidden="true" /></>;
}

/* the clouds: some full and white, some thin and pale (tools/blender/isle/clouds.py). They drift, each at its own pace */
function Sky({near}: {near: boolean}) {
  return <div className={"isky" + (near ? " near" : "")} aria-hidden="true">{[..."adbecdae"].map((n, i) => <img key={i} className={"icl k" + i + (/[cde]/.test(n) ? " thin" : "")} src={`body/isle/cloud-${n}.webp`} alt="" />)}</div>;
}
/* the clouds the camera flies through on its way in or out: where each one passes it (parts of the screen from the middle) and how big it is */
const PASS = [["a", -44, -20, 62], ["b", 46, 18, 66], ["c", 40, -32, 70], ["a", -36, 34, 70], ["c", 4, 44, 78], ["d", -10, -40, 80]] as const;
function Mist({out}: {out: boolean}) {
  return <div className={"imist" + (out ? " back" : "")} aria-hidden="true">{PASS.map(([n, x, y, w], i) => <img key={i} src={`body/isle/cloud-${n}.webp`} alt="" style={{["--x" as string]: x + "vw", ["--y" as string]: y + "vh", ["--w" as string]: w + "vmax", animationDelay: i * 25 + "ms"} as CSSProperties} />)}</div>;
}
type Fly = "" | "in" | "out";

/* ---------- inside ---------- */
function Inside({c, fly, out, list, english}: {c: Course; fly: Fly; out: () => void; list: () => void; english: () => void}) {
  const [ref, w] = useWidth(), screen = document.documentElement.clientWidth, phone = screen < 640, u = phone ? Math.min(46, w / 11.3) : Math.min(57, w / 15.5);
  const p = useMemo(() => plan(c.terraces, c.goals, phone, S.grade), [phone, S.grade, JSON.stringify(c.terraces), c.goals.join()]);
  const flown = useRef(fly === "in"), fig = useFigure(true), at = standing(c), was = useRef(kept().at), from = at && (still() ? at : begins(p, was.current, at)), [pop, setPop] = useState(""), pad = phone ? 26 : 34;
  const px = (q: Pt) => ({x: w / 2 + q.x * u, y: pad + (p.top - q.u) * u}), H = pad + (p.top - p.low) * u + (phone ? 90 : 40);
  const z = (v: number) => 10 + Math.round((p.top - v) * 20), wide = (phone ? 2.9 : 2.62) * u;
  const nexts = c.subs.map(s => nextIn(c, s)).filter(Boolean), now = at ? c.stops[at] : undefined;
  const box = () => ref.current!.parentElement!.getBoundingClientRect().top + scrollY; /* the frame round the scene, which stands still while the camera flies */
  const look = (v: number, smooth = true) => scrollTo({top: box() + v - innerHeight * .56, behavior: smooth && !still() ? "smooth" : "auto"});
  /* where the page was when it last went along with the figure; null: it doesn't */
  const seen = useRef<number | null>(null);
  const toSpot = (k: string, smooth = true) => { const s = p.spots.find(q => q.key === k); if (s) look(px(s).y, smooth); };
  useLayoutEffect(() => {
    if (!w) return;
    const sub = aim?.subject && c.subs.find(s => s.of.includes(aim!.subject!)), ch = sub && aim?.chapter && sub.chaps.find(x => x.id === aim!.chapter), to = ch ? ch.first : sub ? nextIn(c, sub) || sub.keys[0] : fig.own ? from : at; aim = null;
    if (to) { const go = () => { toSpot(to, false); centre(to); seen.current = to === from ? scrollY : null; }; go(); const t = setTimeout(go, 60); return () => clearTimeout(t); } /* once more after the page has put itself at the top */
  }, [w > 0]);
  /* the point the camera flies to and from: the pupil's station, or what is in the middle of the screen */
  const centre = (k?: string) => { const e = ref.current!, s = p.spots.find(q => q.key === k); e.style.transformOrigin = `${s ? px(s).x : w / 2}px ${scrollY + innerHeight * .56 - box()}px`; };
  useLayoutEffect(() => { if (fly === "out" && w) centre(); }, [fly]);
  const me = p.spots.find(s => s.key === at);
  /* once the names stand on the page: what would lie over something else moves to where there is room (settle.ts) */
  const [fit, setFit] = useState<{for: string; at: Settled} | null>(null), cups = p.spots.filter(s => c.stops[s.key].kind === "exam").map(s => s.key), what = [S.grade, u, w, at, fig.person, JSON.stringify(c.terraces)].join();
  useLayoutEffect(() => {
    const el = ref.current; if (!w || !el) return;
    const measure = () => {
      const names: Seen["names"] = {}, signs: Seen["signs"] = {};
      p.spots.forEach(s => { const st = el.querySelector<HTMLElement>(`.ist[data-l="${s.key}"]`), lb = st?.querySelector<HTMLElement>(".ilb"); if (!st || !lb) return; const by = under(s);
        names[s.key] = [...lb.children].map(k => { const e = k as HTMLElement, x = s.x - wide / 2 / u + (lb.offsetLeft + e.offsetLeft) / u + by, t = s.u - (lb.offsetTop + e.offsetTop) / u; return {l: x, r: x + e.offsetWidth / u, t, b: t - e.offsetHeight / u}; }); });
      el.querySelectorAll<HTMLElement>(".isign").forEach(e => { signs[e.dataset.c!] = {w: e.offsetWidth / u + .06, h: e.offsetHeight / u + .03}; });
      setFit({for: what, at: settle(p, S.grade, {names, signs, cups, next: nexts as string[], me: at ? {key: at, h: (fig.person ? 1.95 : 1.4) + UP, w: fig.person ? .8 : 1.2} : undefined})});
    };
    measure(); let live = true; document.fonts?.ready.then(() => live && measure()); return () => { live = false; };
  }, [what]);
  const set = fit?.for === what ? fit.at : null;
  /* on a phone the figure's head reaches the name of the station above it: that name moves aside, if it is an outer one */
  const under = (s: Plan["spots"][number]) => phone && me && s.u - me.u > 2 && s.u - me.u < 4 && Math.abs(s.x - me.x) < 1.6 && Math.abs(s.x) > 1 ? Math.sign(s.x) * .95 : 0;
  /* while the figure walks the page goes along, softly, from the station where it begins to the one where it ends, until the pupil moves the page */
  const alone = () => seen.current === null || Math.abs(scrollY - seen.current) > 2;
  const goAlong = (part: number) => { if (!from || !at || alone()) { seen.current = null; return; } const y = (k: string) => px(p.spots.find(s => s.key === k)!).y; look(y(from) + (y(at) - y(from)) * ease(part), false); seen.current = scrollY; };
  const there = () => { if (!at) return; if (!alone()) toSpot(at); seen.current = null; if (was.current && was.current !== at) { setPop(at); setTimeout(() => setPop(""), 1500); } was.current = at; keep({at}); };
  return <div className={"isl in" + (phone ? " ph" : "") + (flown.current ? " flown" : "") + (fly === "in" ? " coming" : fly ? " going" : "")} style={{["--u" as string]: u + "px", ["--vw" as string]: screen + "px"} as CSSProperties}>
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
        {(set ? set.things : p.things).map(t => { const q = px(t); return t.name === "booth" ? <button key={t.key} className="ibooth" id="isgram" style={{left: q.x, top: q.y, zIndex: z(t.u)}} aria-label="Engelska: grammatik" onClick={english}><Thing name="booth" x={0} y={0} u={u} size={t.size} z={0} /><span className="iplate">Engelska</span></button>
          : <Thing key={t.key} name={t.name} x={q.x} y={q.y} u={u} size={t.size} z={z(t.u)} edge={w / 2 - (p.edge - .05) * u} cls={/^(tree|bush)/.test(t.name) ? "sway" : t.name === "balloon" ? "bob" : ""} />; })}
        {p.plates.map(t => { const s = c.subs.find(x => x.id === t.terrace)!, q = px(t); return <div key={t.terrace} className="isubp" data-s={s.id} style={{left: q.x, top: q.y, zIndex: z(t.u) + 6}}><b>{s.name}</b><span>{s.done} av {s.total}</span></div>; })}
        {p.signs.map(t => { const h = c.subs.flatMap(s => s.chaps).find(x => x.id === t.chap)!, q = px(set?.signs[t.chap] || t); return <div key={t.chap} data-c={t.chap} className={"isign c-" + h.color} style={{left: q.x, top: q.y, zIndex: 40000}}><i>{h.no}</i><span>{inLines(h.title, long(screen))}</span></div>; })}
        {p.spots.map(s => { const q = px(s), st = c.stops[s.key]; return <Station key={s.key} s={st} x={q.x} y={q.y} u={u} z={z(s.u)} wide={wide} now={s.key === at} next={nexts.includes(s.key)} pop={pop === s.key} nudge={under(s)} out={c.stops[s.key].title.length > 24 ? s.out : 0} />; })}
        {at && from && <Walker fig={fig} phone={phone} hold={fly === "in"} p={p} c={c} at={at} from={from} px={px} u={u} moved={goAlong} onThere={there} />}
      </>}</div>
    </div>
    {now && <div className="isnow hzcard"><div><span>{now.kind === "exam" ? "Dags för prov" : now.pct ? "Fortsätt där du var" : "Nästa på vägen"}</span><b>{now.title}</b></div>
      <button className="hzchip" id="isfind" aria-label="Visa var jag är" onClick={() => at && toSpot(at)}><Ic n="target" s={18} /></button>
      <button className="hzbtn sm" id="isgo" onClick={now.open}>{now.pct ? "Fortsätt" : "Starta"}<Ic n="play" s={13} /></button></div>}
  </div>;
}

/* ---------- from outside ---------- */
function Outside({c, fly, enter, list}: {c: Course; fly: Fly; enter: () => void; list: () => void}) {
  const fig = useFigure(true), GATE = GATES[S.grade], isle = useRef<HTMLButtonElement>(null), screen = document.documentElement.clientWidth;
  /* the way from the gate, where the figure stands, to the place on the screen where it stands inside */
  const aimed = () => { const e = isle.current!, r = e.getBoundingClientRect(); e.style.setProperty("--dx", screen / 2 + (screen < 1180 ? 0 : 146) - r.left - r.width * GATE[0] + "px"); e.style.setProperty("--dy", innerHeight * .56 - r.top - r.height * GATE[1] + "px"); };
  useLayoutEffect(aimed, []);
  /* the ground inside is fetched while the pupil looks at the island, so that it is there when the camera arrives, and the figure gets ready if it will walk */
  useEffect(() => {
    const t = setTimeout(() => {
      new Set(plan(c.terraces, c.goals, screen < 640, S.grade).ground.map(g => g.src)).forEach(x => { new Image().src = x; }); const last = kept().at, at = standing(c); if (fig.own && !still() && last && at && last !== at) readyToWalk().catch(() => {});
    }, 700); return () => clearTimeout(t);
  }, []);
  const go = () => { aimed(); enter(); };
  return <div className={"isl out" + (fly === "in" ? " going" : fly ? " coming" : "")} style={{["--vw" as string]: screen + "px", ["--gx" as string]: GATE[0] * 100 + "%", ["--gy" as string]: GATE[1] * 100 + "%"} as CSSProperties}>
    <div className="isoh"><h1>Årskurs {S.grade}</h1><p>{c.done ? `Du har klarat ${c.done} av ${c.total} lektioner på ön.` : `${c.total} lektioner väntar på ön.`}</p></div>
    <button className="isoi" id="isin" ref={isle} aria-label={`Gå in på ön för årskurs ${S.grade}`} onClick={go}><img className="isle" src={`body/isle${S.grade}/out.webp`} alt="" draggable={false} />
      <span className={"ifig kfig " + fig.kind + (fig.person ? " person" : "")}>{fig.cap && <img className="kcapimg" src="body/hz-cap.webp" alt="" />}<img className="kfigimg" src={fig.src} alt="" /></span></button>
    <div className="isob"><button className="hzbtn" id="isenter" onClick={go}>Gå in på ön<Ic n="chevR" s={16} /></button><button className="hzchip" id="islist" onClick={list}><Ic n="file" s={15} />Lista</button></div>
    <div className="isos">{c.subs.map(s => <span key={s.id} className="hzcard"><Ic n={s.icon} s={18} /><b>{s.name}</b><i className="hzprog"><u style={{width: Math.round(100 * s.done / Math.max(1, s.total)) + "%"}} /></i><em>{s.done}/{s.total}</em></span>)}</div>
  </div>;
}

/* In: the camera flies towards the gate, through clouds, and comes down at the pupil's station. Out: the same way back. The page changes in the middle of the clouds (ms) */
const HALF = 700, WHOLE = 1650;
/* a long name on a chapter's sign goes on two lines of about the same length, so that the sign finds room between the stations; on the narrowest phones sooner */
const NARROW = 372, long = (screen: number) => screen <= NARROW ? 17 : 28;
function inLines(name: string, most: number) {
  const all: string[][] = [[]], each = name.length > most ? name.length / 2 : most;
  name.split(" ").forEach(word => { const now = all[all.length - 1], len = now.join(" ").length; if (len && len + word.length / 2 > each) all.push([word]); else now.push(word); });
  return all.map((words, i) => <Fragment key={i}>{i > 0 && <br/>}{words.join(" ")}</Fragment>);
}
export function Isle({list, english}: {list: () => void; english: () => void}) {
  const [v, setV] = useState<Where>(kept().view === "in" ? "in" : "out"), [fly, setFly] = useState<Fly>(""), t = useRef<number[]>([]), c = course(S.grade);
  const to = (x: "in" | "out") => {
    if (fly) return; const there = () => { keep({view: x}); setV(x); if (x === "out") scrollTo(0, 0); }; if (still()) { there(); return; }
    setFly(x); t.current = [window.setTimeout(there, HALF), window.setTimeout(() => setFly(""), WHOLE)];
  };
  useLayoutEffect(() => { const own = ["isleon", "isle-" + S.grade]; document.body.classList.add(...own); return () => { document.body.classList.remove(...own); t.current.forEach(clearTimeout); }; }, [S.grade]);
  const ls = () => { showList(true); list(); };
  return <><Sky near={fly === "in" || v === "in" && !fly} />
    {v === "in" ? <Inside c={c} fly={fly} out={() => to("out")} list={ls} english={english} /> : <Outside c={c} fly={fly} enter={() => to("in")} list={ls} />}
    {fly && <Mist out={fly === "out"} />}</>;
}
