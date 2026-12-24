/* Horisont, the calm glass look for grades 7-9 (David's mockups, 2026-12-22):
   - the top bar (logo, grade, Hem / Lektioner / Prov, points, streak, profile),
   - Hem: continue the last lesson, today's goal, my subjects,
   - Lektioner: one chapter at a time as a list, with a chapter overview beside it,
   - the frame around a lesson: a breadcrumb and a side panel with progress and key words.
   The lessons and the whiteboard are unchanged. Everything is scoped under body.hz (see horisont.css).
   Grades 1-6 keep the current look for now. "Gamla vyn" on Hem turns Horisont off on this device. */
import {useState} from "react";
import {createRoot, type Root} from "react-dom/client";
import {flushSync} from "react-dom";
import "./horisont.css";
import {Ic, Logo} from "./icons";
import {showReact} from "../mount";
import {
  S, L, T, LESSONS, TERMS, BADGES, save, saveLocal, toast, map, lesson, drill, badges, parents, explorer, who, welcome, setPicked, shop,
  ACC, isDone, memState, revDue, years, yearNow, setViewYear, setLang, trOn, placeOf, allCourse, SFX, hud, lessonWords, wordCard,
} from "../../legacy/core.js";
import {SUBJ, subj, chapters, lessonsOf, moreOf, yearsOf, yearFor, pickYear, examsOf, examOpen, examLeft, register, chapterOf} from "../../content/courses";
import type {Chapter, Exam, Lesson as CLesson} from "../../content/courses";
import {quests, QPOOL, questDone, streak, levelOf} from "../../legacy/fun";
import {MINE, myLook} from "../../avatar";
import {Lead, useMine} from "../../avatar/Lead";
import {Studio} from "../../avatar/Studio";
import {Isle, hasIsle, isleGo, isleOn, showList} from "./isle/Isle";

type Lesson = CLesson & {rooms?: unknown[]; recap?: unknown[]; parts?: unknown[]; title: unknown};
type Prog = {stars?: number; known?: boolean; seen?: boolean; at?: number};

/* ---------- on or off ---------- */
const OFF = "horisont-off";
const offHere = () => { try { return localStorage.getItem(OFF) === "1"; } catch { return false; } };
export const hzOn = () => !!S.grade && S.grade >= 7 && !offHere();
export function hzSet(on: boolean) { try { if (on) localStorage.removeItem(OFF); else localStorage.setItem(OFF, "1"); } catch { /* private mode */ } sync(); map(); }

/* which page the bar shows; kept while the app is open */
export type View = "home" | "lessons" | "profile" | "old";
let view: View = "home";
let subjNow = "math", chapNow: Record<string, string> = {}, query = "", repOnly = false;
export const hzView = () => view;
export const setView = (v: View) => { view = v; };
export function go(v: View, opts: {subject?: string; chapter?: string} = {}) {
  view = v; if (opts.subject) subjNow = opts.subject; if (opts.chapter) chapNow[subjNow] = opts.chapter;
  query = ""; repOnly = false; if (v === "lessons" && opts.subject) isleGo(opts.subject, opts.chapter); map();
}

/* ---------- data ---------- */
const P = (id: string): Prog => S.lessons[id] || {};
const byId = (id: string) => LESSONS.find((l: Lesson) => l.id === id) as Lesson | undefined;
const title = (l: Lesson) => String(L(l.title));
const SUBJECTS7 = [
  {id: "math", name: "Matematik", icon: "shapes"},
  {id: "swedish", name: "Svenska", icon: "book"},
  {id: "fys", name: "Fysik", icon: "atom"},
  {id: "bio", name: "Biologi", icon: "body"},
  {id: "kemi", name: "Kemi", icon: "flask"},
  {id: "english", name: "Engelska", icon: "globe"},
];
const sName = (id: string) => (SUBJECTS7.find(s => s.id === id) || {name: subj(id).name}).name;
const sIcon = (id: string) => (SUBJECTS7.find(s => s.id === id) || {icon: "book"}).icon;
/* the year shown for a subject (maths keeps the year picked on the old page too) */
const yearOf = (s: string): number | null => s === "math" ? yearNow() : yearFor(s);
const yearsFor = (s: string): number[] => s === "math" ? years() as number[] : yearsOf(s);
function setYear(s: string, y: number) { if (s === "math") setViewYear(y); else pickYear(s, y); }
const chaptersOf = (s: string) => { const y = yearOf(s); return y ? chapters(s, y) : []; };
const pctOf = (ls: Lesson[]) => ls.length ? Math.round(100 * ls.filter(l => isDone(l.id)).length / ls.length) : 0;
/* how far into a lesson the child got (the step is saved as they go, see watchLesson) */
const stepPct = (l: Lesson) => { const p = P(l.id); return isDone(l.id) ? 100 : p.at ? Math.min(99, Math.round(100 * p.at / Math.max(1, l.steps.length))) : 0; };
const kind = (l: Lesson) => l.subject === "swedish" ? "Berättelse + grammatik" : l.rooms ? "Tavla + labb" : l.gen ? "Tavla + övning" : "Tavla + utmaning";
/* the chapter a child is in: the first with a lesson left, else the last */
const chapterNow = (s: string): Chapter | undefined => { const cs = chaptersOf(s).filter(c => lessonsOf(c).length); return cs.find(c => lessonsOf(c).some(l => !isDone(l.id))) || cs[cs.length - 1]; };
/* the lesson to go on with: the last one opened if not finished, else the next one in the subject */
function lessonNow(): {l: Lesson; s: string} | null {
  const last = S.hzLast && byId(S.hzLast);
  if (last && !isDone(last.id) && (last.year || 0) >= 7) return {l: last, s: subjOf(last)};
  for (const s of ["math", "swedish", "fys", "bio", "kemi"]) { const c = chapterNow(s), l = c && lessonsOf(c).find(x => !isDone(x.id)); if (l) return {l: l as Lesson, s}; }
  return null;
}
const subjOf = (l: Lesson) => { const c = chapterOf(l.id); return c ? c.subject : SUBJ.find(s => s.of(l))?.id || "math"; };
const hasYear = (s: string) => s === "english" || ((yearOf(s) || 0) >= 7 && chaptersOf(s).some(c => lessonsOf(c).length));
/* a year with no chapters written gets one chapter named after the year; show the next lesson instead */
const auto = (c: Chapter) => c.id.endsWith("-all");
const chapLine = (c: Chapter, k: number) => { if (!auto(c)) return `Kapitel ${k}: ${c.title}`; const l = lessonsOf(c).find(x => !isDone(x.id)); return l ? `Nästa: ${title(l as Lesson)}` : "Alla lektioner klara"; };

/* ---------- the pupil's own look: picture, colour and theme (S.hz, saved with the child's progress) ---------- */
type Accent = {id: string; name: string; c: string; d: string; l: string; k: string};
export const ACCENTS: Accent[] = [
  {id: "blue", name: "Blå", c: "#3d6fe6", d: "#2b5bd6", l: "#5288f2", k: "#1f3f99"},
  {id: "violet", name: "Lila", c: "#7457e8", d: "#5b3fd4", l: "#8f76f2", k: "#3f2a99"},
  {id: "teal", name: "Turkos", c: "#12988e", d: "#0d7f77", l: "#2bb3a8", k: "#0b5c56"},
  {id: "green", name: "Grön", c: "#2f9a5e", d: "#237d4b", l: "#44b072", k: "#1a5c37"},
  {id: "coral", name: "Korall", c: "#e0603f", d: "#c84b2c", l: "#ee7a5c", k: "#8f3018"},
  {id: "rose", name: "Rosa", c: "#d6457f", d: "#b9346a", l: "#e3679a", k: "#7f1f48"},
  {id: "gold", name: "Bärnsten", c: "#c98a12", d: "#a8700a", l: "#dea32e", k: "#6b4705"},
  {id: "slate", name: "Grafit", c: "#4b5875", d: "#38435c", l: "#66738f", k: "#232b3d"},
];
type Theme = {id: string; name: string; pics?: string[]; calm?: boolean};
export const THEMES: Theme[] = [
  {id: "sky", name: "Himmel", calm: true}, {id: "ocean", name: "Hav", calm: true}, {id: "forest", name: "Skog", calm: true},
  {id: "sunset", name: "Solnedgång", calm: true}, {id: "lavender", name: "Lavendel", calm: true}, {id: "clean", name: "Ren och enkel", calm: true},
  {id: "olle", name: "Olles värld", pics: ["owl-olle", "nat-cloud"]}, {id: "woods", name: "I skogen", pics: ["nat-fox", "nat-spruce"]},
  {id: "meadow", name: "Ängen", pics: ["nat-butterfly", "nat-bee"]}, {id: "lake", name: "Vid sjön", pics: ["nat-frog", "nat-water-lily"]},
  {id: "night", name: "Månsken", pics: ["moon-night"]},
];
const KIDS = ["amir", "sara", "elsa", "leo", "moa", "noah", "yasmin", "ibrahim", "karin", "tor", "idun", "loke"].map(n => "av-" + n);
const ANIMALS = ["owl-olle", "nat-fox", "nat-squirrel", "nat-hare", "nat-bear", "nat-moose", "nat-woodpecker", "nat-frog", "nat-butterfly", "nat-perch"];
type Look = {accent: string; theme: string; avatar: string};
const look = (): Look => Object.assign({accent: "blue", theme: "sky", avatar: ""}, S.hz || {});
function setLook(p: Partial<Look>) { S.hz = Object.assign(look(), p); save(); applyLook(); }
const pic = (n: string) => `body/${n}.webp`;
/* the accent goes inline on body (so the grade 2-6 look and the parent portal follow it), the theme as data-hzt */
function applyLook() {
  const L0 = look(), a = ACCENTS.find(x => x.id === L0.accent) || ACCENTS[0], b = document.body;
  b.style.setProperty("--hz-blue", a.c); b.style.setProperty("--hz-blue2", a.d); b.style.setProperty("--hz-blue-l", a.l); b.style.setProperty("--hz-blue-d", a.k);
  b.dataset.hzt = L0.theme;
  const th = THEMES.find(t => t.id === L0.theme);
  let art = document.getElementById("hzart");
  if (!th || !th.pics) { if (art) art.remove(); return; }
  if (!art) { art = document.createElement("div"); art.id = "hzart"; art.setAttribute("aria-hidden", "true"); document.body.insertBefore(art, document.body.firstChild); }
  if (art.dataset.t !== th.id) { art.dataset.t = th.id; art.innerHTML = th.pics.map((n, i) => `<img class="a${i}" src="${pic(n)}" alt="">`).join(""); }
}
export function Avatar({s = 38}: {s?: number}) {
  const mine = useMine(hasIsle() ? "high" : ""), a0 = look().avatar, a = a0 === MINE && !mine ? "" : a0, name = String(S.name || "?");
  return <span className={"hzav" + (a ? " pic" : "") + (a === MINE ? " fig" : "")} style={{width: s, height: s, fontSize: s * .42}}>{a ? <img src={a === MINE && mine ? mine.face : pic(a)} alt="" /> : name.slice(0, 1).toUpperCase()}</span>;
}

/* ---------- the top bar ---------- */
function Bar() {
  const st = streak(), tr = trOn() || "sv";
  const nav: [View | "prov", string, string][] = [["home", "Hem", "home"], ["lessons", "Lektioner", "book"], ["prov", "Prov", "trophy"]];
  const on = (k: string) => k === "prov" ? view === "old" && oldMode === "prov" : view === k;
  return <header className="hzbar" id="hzbar-in">
    <button className="hzbrand" id="hzhome" onClick={() => go("home")}><Logo /><b>Horisont</b></button>
    <button className="hzpill hzgrade" id="hzgrade" title="Ändra namn eller årskurs" onClick={() => { setPicked(true); welcome(); }}>Åk {S.grade}<Ic n="chevD" s={14} /></button>
    <nav className="hznav" aria-label="Meny">{nav.map(([k, t, i]) =>
      <button key={k} data-v={k} aria-current={on(k) ? "page" : undefined} onClick={() => k === "prov" ? openOld("prov") : go(k as View)}><Ic n={i} s={18} /><span>{t}</span></button>)}</nav>
    <div className="hzright">
      <div className="hzlang" role="group" aria-label="Översättning">{["sv", "en", "ar"].map(l =>
        <button key={l} data-l={l} aria-pressed={tr === l} onClick={() => setLang(l)}>{l === "sv" ? "SV" : l === "en" ? "EN" : "ع"}</button>)}</div>
      <button className="hzpill hzicon" id="hzsnd" title="Ljud" aria-pressed={SFX.on} onClick={() => { S.sound = !SFX.on; save(); hud(); if (!S.sound) SFX.level(0); }}><Ic n={SFX.on ? "sound" : "mute"} s={17} /></button>
      <button className="hzpill" id="hzpts" title="Olles butik" onClick={() => shop()}><Ic n="star" s={16} className="gold" /><span>{S.xp.toLocaleString("sv-SE")} poäng</span></button>
      <span className={"hzpill" + (st ? " fire" : "")} title="Dagar i rad"><Ic n="flame" s={16} /><span>{st} {st === 1 ? "dag" : "dagar"}</span></span>
      <button className={"hzme" + (view === "profile" ? " on" : "")} id="hzme" title="Min profil" aria-label="Min profil" onClick={() => go("profile")}><Avatar s={38} /></button>
    </div>
  </header>;
}

/* the bar has its own root, above #app, so it stays while screens change */
let barRoot: Root | null = null;
function drawBar() {
  let host = document.getElementById("hzbar");
  if (!hzOn() || !S.name) { if (host) host.hidden = true; return; }
  if (!host) { host = document.createElement("div"); host.id = "hzbar"; const app = document.getElementById("app")!; app.parentNode!.insertBefore(host, app); }
  host.hidden = false;
  if (!barRoot) barRoot = createRoot(host);
  flushSync(() => barRoot!.render(<Bar />));
}
/* body.hz turns the look on; called whenever a screen or the hud changes */
export function sync() {
  const on = hzOn() && !!S.name;
  document.body.classList.toggle("hz", on);
  if (S.name) applyLook();
  drawBar();
}

/* ---------- small parts ---------- */
const Bar1 = ({p}: {p: number}) => <i className="hzprog"><u style={{width: p + "%"}} /></i>;
function Ring({p, label, size = 104}: {p: number; label?: string; size?: number}) {
  const r = 42, c = 2 * Math.PI * r;
  return <div className="hzring" style={{width: size, height: size}}>
    <svg viewBox="0 0 100 100"><defs><linearGradient id="hzrg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7fd6c4" /><stop offset="1" stopColor="#8f7cf6" /></linearGradient></defs>
      <circle cx="50" cy="50" r={r} className="track" /><circle cx="50" cy="50" r={r} className="val" strokeDasharray={`${c * p / 100} ${c}`} transform="rotate(-90 50 50)" /></svg>
    <b>{label ?? p + "%"}</b></div>;
}

/* ---------- Hem ---------- */
function Home() {
  const now = lessonNow(), qs = quests(), qd = qs.filter(questDone).length, nMist = Object.keys(S.mist || {}).length;
  const canDaily = allCourse().some((l: Lesson) => l.gen && isDone(l.id)), due = revDue().length;
  const anyDone = Object.values(S.lessons as Record<string, Prog>).some(p => p.stars || p.known || p.seen);
  const Y = yearNow(), place = !placeOf(Y) && !anyDone;
  const subs = SUBJECTS7.filter(s => hasYear(s.id));
  const l = now && now.l, c = l && chapterOf(l.id), ci = c ? chapters(c.subject, c.year).findIndex(x => x.id === c.id) + 1 : 0;
  return <div className="hzpage hzhomep">
    <div className="hzgrid2">
      <section className="hzcard hzwelcome">
        <div className="hzwtop"><div>
          <h1>{anyDone ? "Välkommen tillbaka" : "Välkommen"}, {S.name}</h1>
          {l ? <p className="hzsub">{anyDone ? "Fortsätt där du slutade" : "Börja här"} · {sName(now!.s)}{c && !auto(c) ? ` — Kapitel ${ci}: ${c.title}` : ""}</p> : <p className="hzsub">Allt i din årskurs är klart. Bra jobbat!</p>}
          {l && <p className="hznow">{title(l)}</p>}
        </div><span className="hzdeco"><Ic n={sIcon(now ? now.s : "math")} s={54} /></span></div>
        {l && <div className="hzwfoot">
          <div className="hzwprog"><div className="row1"><Bar1 p={stepPct(l)} /><b>{stepPct(l)}%</b></div>
            <span className="hzmeta">{l.steps.length} steg · {kind(l)}</span></div>
          <button className="hzbtn" id="hzgo" onClick={() => lesson(l.id, P(l.id).at && !isDone(l.id) ? Math.min(P(l.id).at!, l.steps.length - 1) : 0)}>{P(l.id).at ? "Fortsätt lektion" : "Starta lektion"}<Ic n="play" s={16} /></button>
        </div>}
        {place && <div className="hzplace"><Ic n="compass" s={20} /><span><b>Hitta din startnivå.</b> Ett kort test, cirka 5 minuter, så vet vi var du ska börja i matten.</span>
          <button className="hzbtn ghost" id="hzplace" onClick={() => drill("place")}>Starta nivåtest</button>
          <button className="hzlink" onClick={() => { S.places = Object.assign({}, S.places, {[Y]: {skipped: true}}); save(); map(); }}>Hoppa över</button></div>}
      </section>
      <section className="hzcard hzgoal" id="hzgoal">
        <div className="hzgtop"><h2>Dagens mål</h2><Ring p={Math.round(100 * qd / Math.max(1, qs.length))} label={`${qd} / ${qs.length}`} size={88} /></div>
        <ul>{qs.map((q, i) => { const d = QPOOL[q.k], ok = questDone(q);
          return <li key={i} className={ok ? "ok" : ""}><span className="hzdot">{ok ? <Ic n="check" s={13} /> : null}</span><span>{d.text(d.goal)}</span><em>{Math.min(q.n, d.goal)}/{d.goal}</em></li>; })}</ul>
        <div className="hzchips">
          <button className={"hzchip" + (canDaily ? "" : " dim")} id="hzdaily" onClick={() => canDaily ? drill("daily") : toast(T("dailyNeed"))}><Ic n="sun" s={15} />Dagens 5 minuter{due ? <em>{due}</em> : null}</button>
          <button className={"hzchip" + (nMist ? "" : " dim")} id="hznotes" onClick={() => nMist ? drill("notes") : toast(T("notesS")(0))}><Ic n="notebook" s={15} />Mina misstag{nMist ? <em>{nMist}</em> : null}</button>
        </div>
      </section>
    </div>

    <h2 className="hzh2">Mina ämnen</h2>
    <div className="hzsubs">{subs.map(s => {
      if (s.id === "english") return <button key={s.id} className="hzcard hzsubj" data-s={s.id} onClick={() => openOld("gram")}>
        <Ic n={s.icon} s={34} /><b>{s.name}</b><span className="hzsub">Grammatik A1–B2</span><span className="hzmeta">16 områden</span></button>;
      const c = chapterNow(s.id), all = chaptersOf(s.id).flatMap(lessonsOf) as Lesson[], p = pctOf(all), k = c ? chaptersOf(s.id).findIndex(x => x.id === c.id) + 1 : 0;
      return <button key={s.id} className="hzcard hzsubj" data-s={s.id} onClick={() => go("lessons", {subject: s.id})}>
        <Ic n={s.icon} s={34} /><b>{s.name}</b><span className="hzsub">{c ? chapLine(c, k) : "Kommer snart"}</span><Bar1 p={p} /><span className="hzmeta">{p}% klar · Åk {yearOf(s.id)}</span></button>;
    })}</div>

    <div className="hzmore">
      <button className="hzchip" onClick={() => openOld("quick")}><Ic n="bolt" s={15} />Snabbmatte</button>
      <button className="hzchip" onClick={() => badges()}><Ic n="medal" s={15} />Märken</button>
      <button className="hzchip" onClick={() => explorer()}><Ic n="body" s={15} />Utforska kroppen</button>
      {!ACC.kid && <button className="hzchip" id="hzpar" onClick={() => parents()}><Ic n="users" s={15} />Föräldrasida</button>}
      <span className="hzsp" />
      <button className="hzlink" id="hzoff" onClick={() => hzSet(false)}>Gamla vyn</button>
    </div>
  </div>;
}

/* ---------- Lektioner ---------- */
function Row({l, here, onlyRep}: {l: Lesson; here: boolean; onlyRep?: boolean}) {
  const p = P(l.id), done = isDone(l.id), mem = memState(l.id), sp = stepPct(l), going = !done && !!p.at;
  const status = done ? <span className="hztag ok"><Ic n="check" s={14} />{p.known && !p.stars ? "Kan redan" : "Klar"}</span>
    : going ? <><span className="hzrowprog"><Bar1 p={sp} /><b>{sp}%</b></span><span className="hzbtn sm">Fortsätt<Ic n="play" s={13} /></span></>
    : here ? <span className="hzbtn sm">Starta<Ic n="play" s={13} /></span> : null;
  return <button className={"hzrow" + (going || here ? " now" : "") + (done ? " done" : "")} data-l={l.id}
    onClick={() => lesson(l.id, going ? Math.min(p.at!, l.steps.length - 1) : 0)}>
    <span className="hzri"><Ic n={going || here ? "play" : done ? "check" : "file"} s={18} /></span>
    <span className="hzrt"><b>{title(l)}</b><span className="hzmeta">{l.steps.length} steg · {kind(l)}{done && p.stars ? " · " + "★".repeat(p.stars) : ""}</span></span>
    {(mem === "due" || mem === "fading" || onlyRep) && !going ? <span className="hztag rep"><Ic n="repeat" s={13} />Repetera</span> : mem === "sits" ? <span className="hztag sits">Sitter</span> : null}
    {status}
  </button>;
}
function ExamRow({e}: {e: Exam}) {
  const open = examOpen(e), left = examLeft(e), r = S.exams && S.exams[e.id];
  return <button className={"hzrow exam" + (open ? "" : " locked")} data-e={e.id}
    onClick={() => { if (!open) { toast("Gör klart lektionerna i kapitlet först. En förälder kan låsa upp provet på föräldrasidan."); return; } register(e); lesson(e.id); }}>
    <span className="hzri"><Ic n={open ? "trophy" : "lock"} s={18} /></span>
    <span className="hzrt"><b>{e.kind === "subject" ? "Ämnesprov" : "Kapitelprov"}: {e.title}</b><span className="hzmeta">{e.n} frågor{r ? ` · Bäst ${r.best} %` : open ? "" : ` · ${left === 1 ? "1 lektion kvar" : left + " lektioner kvar"}`}</span></span>
    {open ? <span className="hzbtn sm ghost">Starta prov</span> : <span className="hztag"><Ic n="lock" s={13} />Låst</span>}
  </button>;
}
function Lessons() {
  const [, upd] = useState(0), re = () => upd(x => x + 1);
  const s = subjNow, Y = yearOf(s), ys = yearsFor(s), cs = chaptersOf(s);
  const withL = cs.filter(c => lessonsOf(c).length || (c.about));
  const cur = withL.find(c => c.id === chapNow[s]) || chapterNow(s) || withL[0];
  const exs = Y ? examsOf(s, Y) : [];
  const allL = cs.flatMap(c => [...lessonsOf(c), ...moreOf(c)]) as Lesson[];
  const repIds = new Set([...revDue().map((l: Lesson) => l.id), ...Object.keys(S.mist || {}).map(k => k.split(":")[0])]);
  const q = query.trim().toLowerCase();
  const found = q ? allL.filter(l => title(l).toLowerCase().includes(q)) : repOnly ? allL.filter(l => repIds.has(l.id) || memState(l.id) === "due" || memState(l.id) === "fading") : null;
  const ls = cur ? lessonsOf(cur) as Lesson[] : [], mo = cur ? moreOf(cur) as Lesson[] : [];
  const next = ls.find(l => !isDone(l.id) && !P(l.id).at), going = ls.some(l => !isDone(l.id) && P(l.id).at);
  const ex = cur ? exs.find(e => e.kind === "chapter" && (e.id === "prov-" + cur.id || e.id === cur.exam)) : undefined;
  const subjEx = exs.find(e => e.kind === "subject");
  const cp = pctOf(ls), stars = ls.reduce((a, l) => a + (P(l.id).stars || 0), 0), k = cur ? cs.findIndex(c => c.id === cur.id) + 1 : 0;
  const subs = SUBJECTS7.filter(x => x.id !== "english" && (x.id === s || hasYear(x.id) || yearsFor(x.id).length));
  return <div className="hzpage hzlessons">
    <div className="hzcard hztools">
      <label className="hzsel"><Ic n={sIcon(s)} s={17} /><select id="hzsubj" value={s} onChange={e => { subjNow = e.target.value; query = ""; repOnly = false; re(); }}>
        {subs.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select><Ic n="chevD" s={14} /></label>
      {ys.length > 0 && Y && <label className="hzsel"><select id="hzyear" value={Y} onChange={e => { setYear(s, +e.target.value); delete chapNow[s]; re(); }}>
        {ys.map(y => <option key={y} value={y}>Årskurs {y}</option>)}</select><Ic n="chevD" s={14} /></label>}
      <label className="hzsearch"><Ic n="search" s={17} /><input id="hzq" placeholder="Sök lektion eller moment…" defaultValue={query} onChange={e => { query = e.target.value; repOnly = false; re(); }} /></label>
      <span className="hzsp" />
      {hasIsle() && <button className="hzchip" id="hzisle" onClick={() => { showList(false); map(); }}><Ic n="compass" s={16} />Ön</button>}
      <button className={"hzwarn" + (repOnly ? " on" : "")} id="hzrep" aria-pressed={repOnly} onClick={() => { repOnly = !repOnly; query = ""; const i = document.getElementById("hzq") as HTMLInputElement | null; if (i) i.value = ""; re(); }}><Ic n="repeat" s={16} />Behöver repetition</button>
    </div>

    <div className="hzgrid2">
      <section className="hzcard hzlist">
        {found ? <>
          <div className="hzlh"><h2>{q ? `Sökresultat för ”${query.trim()}”` : "Behöver repetition"}</h2><span className="hzpill">Åk {Y}</span></div>
          {found.length ? found.map(l => <Row key={l.id} l={l} here={false} onlyRep={!q} />)
            : <p className="hzempty">{q ? "Ingen lektion matchar." : "Inget att repetera just nu. Bra jobbat!"}</p>}
        </> : !cur ? <p className="hzempty">{sName(s)} finns inte för årskurs {S.grade} ännu.</p> : <>
          <div className="hzlh"><h2>{auto(cur) ? `${sName(s)} · årskurs ${Y}` : `Kapitel ${k}: ${cur.title}`}</h2><span className="hzpill">Åk {Y}</span></div>
          {ls.length ? ls.map(l => <Row key={l.id} l={l} here={!going && !!next && next.id === l.id} />)
            : <p className="hzempty"><b>Kommer snart.</b> {cur.about}</p>}
          {mo.length > 0 && <><div className="hzmorehead"><b>Lär mer</b><span className="hzmeta">Svårare lektioner för dig som vill gå djupare.</span></div>
            {mo.map(l => <Row key={l.id} l={l} here={false} />)}</>}
          {ex && <ExamRow e={ex} />}
        </>}
      </section>

      <aside className="hzside2">
        {cur && !found && <section className="hzcard hzover" id="hzover">
          <h2>Kapitelöversikt</h2>
          <Ring p={cp} />
          <div className="hzstats"><span><Ic n="check" s={15} />{ls.filter(l => isDone(l.id)).length} av {ls.length} klara</span><span><Ic n="star" s={15} className="gold" />{stars} stjärnor</span></div>
          {subjEx && <button className="hzbtn ghost wide" onClick={() => { if (!examOpen(subjEx)) { toast("Ämnesprovet öppnas när alla lektioner i årskursen är klara."); return; } register(subjEx); lesson(subjEx.id); }}><Ic n="trophy" s={16} />Ämnesprov för hela årskursen</button>}
        </section>}
        <section className="hzcard hzchaps">
          <h2>Kapitel i årskurs {Y}</h2>
          {withL.map((c, i) => { const cl = lessonsOf(c) as Lesson[], cpp = pctOf(cl);
            return <button key={c.id} className={"hzchap" + (cur && c.id === cur.id && !found ? " on" : "")} data-c={c.id} onClick={() => { chapNow[s] = c.id; query = ""; repOnly = false; re(); }}>
              <span className="hzci">{cpp === 100 ? <Ic n="check" s={14} /> : i + 1}</span><span className="hzct">{auto(c) ? "Alla lektioner" : c.title}</span><em>{cl.length ? cpp + "%" : "snart"}</em></button>; })}
        </section>
      </aside>
    </div>
  </div>;
}

/* ---------- Min profil: the pupil's page, with their picture, colour and theme ---------- */
function Profile() {
  const [, upd] = useState(0), re = () => { upd(x => x + 1); drawBar(); };
  const lk = look(), lv = levelOf(S.xp), st = streak();
  const done = Object.keys(S.lessons as Record<string, Prog>).filter(isDone).length, nB = Object.keys(S.badges || {}).length;
  const pick = (p: Partial<Look>) => { setLook(p); re(); };
  const mine = useMine(""), [edit, setEdit] = useState(false);
  const Pic = ({id, label, src}: {id: string; label: string; src?: string}) => <button className={"hzpick" + (lk.avatar === id ? " on" : "")} data-a={id || "init"} aria-pressed={lk.avatar === id} title={label} onClick={() => pick({avatar: id})}>
    {id ? <img src={src || pic(id)} alt={label} /> : <b>{String(S.name || "?").slice(0, 1).toUpperCase()}</b>}</button>;
  if (edit) return <div className="hzpage"><Studio older onDone={() => { setEdit(false); re(); }} /></div>;
  return <div className="hzpage hzprof">
    <section className="hzcard hzme-card">
      <div className="hzme-big"><Avatar s={112} /></div>
      <div className="hzme-txt">
        <h1>{S.name}</h1>
        <p className="hzsub">Årskurs {S.grade} · Nivå {lv.lv}</p>
        <div className="hzlvl"><Bar1 p={Math.round(100 * lv.into / lv.need)} /><span className="hzmeta">{lv.need - lv.into} poäng till nivå {lv.lv + 1}</span></div>
      </div>
      <div className="hzme-stats">
        <span><b>{S.xp.toLocaleString("sv-SE")}</b>poäng</span><span><b>★ {S.coins}</b>stjärnor</span>
        <span><b>{st}</b>{st === 1 ? "dag i rad" : "dagar i rad"}</span><span><b>{done}</b>lektioner klara</span><span><b>{nB} / {BADGES.length}</b>märken</span>
      </div>
      <div className="hzme-btns">
        <button className="hzchip" onClick={() => shop()}><Ic n="star" s={15} />Olles butik</button>
        <button className="hzchip" onClick={() => badges()}><Ic n="medal" s={15} />Märken</button>
        <button className="hzchip" id="hzedit" onClick={() => { setPicked(true); welcome(); }}><Ic n="file" s={15} />Ändra namn eller årskurs</button>
        <button className="hzchip" id="hzwho" onClick={() => who()}><Ic n="users" s={15} />Byt profil</button>
      </div>
    </section>

    <section className="hzcard">
      <h2>Din bild</h2>
      <p className="hzsub">Den syns uppe i hörnet och på din profil.</p>
      <Lead open={() => setEdit(true)} />
      <div className="hzpicks">{myLook() && <Pic id={MINE} label="Min figur" src={mine ? mine.face : "body/fig-start.webp"} />}<Pic id="" label="Din bokstav" />{KIDS.map(k => <Pic key={k} id={k} label={k.slice(3)} />)}</div>
      <div className="hzpicks">{ANIMALS.map(k => <Pic key={k} id={k} label={k} />)}</div>
    </section>

    <div className="hzgrid2 hzlookgrid">
      <section className="hzcard">
        <h2>Tema</h2>
        <p className="hzsub">Bakgrunden på dina sidor. Lektionerna och tavlan ser alltid likadana ut.</p>
        <h3 className="hzh3">Lugna</h3>
        <div className="hzthemes">{THEMES.filter(t => t.calm).map(t => <button key={t.id} data-t={t.id} className={"hztheme" + (lk.theme === t.id ? " on" : "")} aria-pressed={lk.theme === t.id} onClick={() => pick({theme: t.id})}>
          <span className={"hzsw hzt-" + t.id} /><b>{t.name}</b></button>)}</div>
        <h3 className="hzh3">Med bilder</h3>
        <div className="hzthemes">{THEMES.filter(t => t.pics).map(t => <button key={t.id} data-t={t.id} className={"hztheme" + (lk.theme === t.id ? " on" : "")} aria-pressed={lk.theme === t.id} onClick={() => pick({theme: t.id})}>
          <span className={"hzsw hzt-" + t.id}><img src={pic(t.pics![0])} alt="" /></span><b>{t.name}</b></button>)}</div>
      </section>
      <section className="hzcard">
        <h2>Färg</h2>
        <p className="hzsub">Knappar, menyn och dina framsteg.</p>
        <div className="hzaccents">{ACCENTS.map(a => <button key={a.id} data-c={a.id} className={"hzacc" + (lk.accent === a.id ? " on" : "")} aria-pressed={lk.accent === a.id} onClick={() => pick({accent: a.id})}>
          <span style={{background: `linear-gradient(135deg, ${a.l}, ${a.d})`}}>{lk.accent === a.id && <Ic n="check" s={16} />}</span><b>{a.name}</b></button>)}</div>
        <div className="hzpreview"><span className="hzbtn sm">Fortsätt<Ic n="play" s={13} /></span><Bar1 p={64} /></div>
      </section>
    </div>
  </div>;
}

/* the older pages (Prov, Snabbmatte, Grammatik) keep their own content; the bar stays on top */
let oldMode = "";
let openOldImpl: (m: string) => void = () => {};
export function setOldOpener(f: (m: string) => void) { openOldImpl = f; }
function openOld(m: string) { oldMode = m; view = "old"; openOldImpl(m); }

export function showHz() {
  sync();
  if (view === "lessons") showReact(isleOn() ? <Isle list={map} english={() => openOld("gram")} /> : <Lessons />);
  else if (view === "profile") showReact(<Profile />);
  else showReact(<Home />);
}

/* ---------- the frame around a lesson ---------- */
function crumbs(l: Lesson) {
  const c = chapterOf(l.id), s = c ? c.subject : subjOf(l), k = c ? chapters(c.subject, c.year).findIndex(x => x.id === c.id) + 1 : 0;
  return {s, c, k};
}
let watching: MutationObserver | null = null;
function frame(el: HTMLElement) {
  const id = el.dataset.id || "", l = byId(id);
  if (!l || el.dataset.hz) return; el.dataset.hz = "1";
  if (l.year && l.year >= (S.grade || 7)) { S.hzLast = id; saveLocal(); }
  const warm = !!(l.year && S.grade && l.year < S.grade); // grundsteg from an earlier year: never say so
  if (document.body.classList.contains("immersive") || l.exam) return;
  const {s, c, k} = crumbs(l);
  const lh = el.querySelector(".lhead"), h2 = lh && lh.querySelector("h2"), back = el.querySelector("#back") as HTMLButtonElement | null;
  if (lh && h2) {
    const nav = document.createElement("nav"); nav.className = "hzcrumbs"; nav.setAttribute("aria-label", "Var du är");
    const a = (t: string, f?: () => void) => { const b = document.createElement(f ? "button" : "span"); b.textContent = t; if (f) (b as HTMLButtonElement).onclick = f; return b; };
    const sep = () => { const i = document.createElement("i"); i.textContent = "›"; return i; };
    nav.append(a(sName(s), () => go("lessons", {subject: s})));
    if (c && !auto(c) && !warm) { nav.append(sep(), a(`Kapitel ${k}: ${c.title}`, () => go("lessons", {subject: s, chapter: c.id}))); }
    nav.append(sep()); lh.insertBefore(nav, h2); nav.appendChild(h2);
    const yr = document.createElement("span"); yr.className = "hzpill hzyr"; yr.textContent = `Åk ${S.grade || l.year}`; lh.appendChild(yr);
    if (back) back.title = "Tillbaka till lektionerna";
  }
  /* the side panel under Olle: progress through the lesson, and the lesson's key words */
  const tc = el.querySelector(".teacher");
  if (tc) {
    const side = document.createElement("div"); side.className = "hzlside";
    const ws = (lessonWords(l) as string[]).slice(0, 6);
    side.innerHTML = `<div class="hzlp"><span>Lektionsframsteg: <b id="hzlpct">0%</b></span><i class="hzprog"><u id="hzlbar"></u></i></div>` +
      (ws.length ? `<div class="hzkw"><b>Viktiga begrepp</b><ul>${ws.map(w => `<li><button data-w="${w}">${String((TERMS[w] || {}).sv || w)}</button></li>`).join("")}</ul></div>` : "");
    tc.appendChild(side);
    side.querySelectorAll<HTMLButtonElement>("[data-w]").forEach(b => b.onclick = () => wordCard([b.dataset.w], "Viktiga begrepp"));
  }
  /* keep the step: the bar above, and "Fortsätt" on Hem and in the list */
  const pr = el.querySelector("#prog");
  if (pr) {
    const upd = () => {
      const all = pr.querySelectorAll("i"), n = all.length, at = [...all].findIndex(i => i.classList.contains("now"));
      if (at < 0 || !n) return;
      const pct = Math.round(100 * at / Math.max(1, n - 1)), t = document.getElementById("hzlpct"), b = document.getElementById("hzlbar");
      if (t) t.textContent = pct + "%"; if (b) b.style.width = pct + "%";
      if (!l.parts && at < l.steps.length) { const p = S.lessons[id] = Object.assign({stars: 0}, S.lessons[id]); if (p.at !== at) { p.at = at; saveLocal(); } }
    };
    new MutationObserver(upd).observe(pr, {childList: true, subtree: true, attributes: true}); upd();
  }
}
/* watches #app and the hud: the bar follows the hud (points, streak), the frame goes on each new lesson */
export function watch() {
  if (watching) return;
  const app = document.getElementById("app"), hudEl = document.getElementById("hud");
  watching = new MutationObserver(() => {
    sync();
    if (!document.body.classList.contains("hz")) return;
    const el = app && app.querySelector<HTMLElement>(".lesson[data-id]");
    if (el) frame(el);
  });
  if (app) watching.observe(app, {childList: true});
  if (hudEl) new MutationObserver(() => sync()).observe(hudEl, {childList: true});
  sync();
}
export type {Lesson};
