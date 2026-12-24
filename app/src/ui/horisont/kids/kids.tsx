/* Horisont, the playful look for grades 2-6 (David's mockups, 2026-12-22): a sky with clouds and balloons, Olle the owl,
   and the same brand as the calm grade 7-9 look (ui/horisont/hz.tsx).
   - the bar: logo, grade, Hem / Lektioner / Övningar & Prov / Föräldrar, points, streak, profile,
   - Hem: welcome with Olle, today's goal, continue, and one card per subject,
   - Lektioner: a chapter as a path of islands; done islands are green with stars, Olle stands on the next one, the chapter test is a trophy,
   - Övningar & Prov: free practice, chapter tests, and what to practise more,
   - the frame around a lesson: a breadcrumb over the board and a summary beside it (progress and key words).
   The lessons and the whiteboard are unchanged. Everything is scoped under body.hzk (kids.css).
   Year 1 keeps Lilla labbet. "Gamla vyn" turns Horisont off on this device (the same switch as for grades 7-9). */
import {useLayoutEffect, useRef, useState} from "react";
import {createRoot, type Root} from "react-dom/client";
import {flushSync} from "react-dom";
import "./kids.css";
import {Ic, Logo} from "../icons";
import {hzSet} from "../hz";
import {Isle, hasIsle, isleGo, isleOn, showList} from "../isle/Isle";
import {showReact} from "../../mount";
import {
  S, L, TERMS, LESSONS, save, saveLocal, toast, map, lesson, drill, badges, parents, explorer, who, welcome, setPicked, shop,
  ACC, isDone, memState, revDue, yearNow, years, setViewYear, setLang, trOn, placeOf, allCourse, SFX, hud, lessonWords, wordCard,
} from "../../../legacy/core.js";
import {subj, chapters, lessonsOf, moreOf, yearsOf, yearFor, pickYear, examsOf, examOpen, examLeft, register, chapterOf} from "../../../content/courses";
import type {Chapter, Exam, Lesson as CLesson} from "../../../content/courses";
import {quests, questDone, streak} from "../../../legacy/fun";
import {Cloud, Balloon, Sparkle, Star, SubjArt, Lock, Trophy, Target, Bulb, Watch, Pad} from "./art";
import {IslandPath, OLLE, type Figure, type Stop} from "./path";

import {MINE, myLook, usesMine} from "../../../avatar";
import {Lead, useMine} from "../../../avatar/Lead";
import {Studio} from "../../../avatar/Studio";

type Lesson = CLesson & {rooms?: unknown[]; parts?: unknown[]};
type Prog = {stars?: number; known?: boolean; seen?: boolean; at?: number};

/* ---------- on or off ---------- */
const OFF = "horisont-off";
const offHere = () => { try { return localStorage.getItem(OFF) === "1"; } catch { return false; } };
export const kidsOn = () => !!S.grade && S.grade >= 2 && S.grade <= 6 && !offHere();

type View = "home" | "lessons" | "practice" | "me" | "old";
let view: View = "home";
let subjNow = "math", chapNow: Record<string, string> = {};
function go(v: View, opts: {subject?: string; chapter?: string} = {}) {
  view = v; if (opts.subject) subjNow = opts.subject; if (opts.chapter) chapNow[subjNow] = opts.chapter;
  if (v === "lessons" && opts.subject) isleGo(opts.subject, opts.chapter);
  map();
}

/* ---------- data ---------- */
const P = (id: string): Prog => S.lessons[id] || {};
const byId = (id: string) => LESSONS.find((l: Lesson) => l.id === id) as Lesson | undefined;
const title = (l: Lesson) => String(L(l.title));
/* the subjects in the path: NO is three subjects in the course registry */
const SUBS = [
  {id: "math", name: "Matematik"}, {id: "swedish", name: "Svenska"},
  {id: "bio", name: "Biologi"}, {id: "fys", name: "Fysik"}, {id: "kemi", name: "Kemi"},
];
const NO = ["bio", "fys", "kemi"];
const sName = (id: string) => (SUBS.find(s => s.id === id) || {name: subj(id).name}).name;
const yearOf = (s: string): number | null => s === "math" ? yearNow() : yearFor(s);
const yearsFor = (s: string): number[] => (s === "math" ? years() as number[] : yearsOf(s)).filter(y => y <= 6);
function setYear(s: string, y: number) { if (s === "math") setViewYear(y); else pickYear(s, y); }
const chaptersOf = (s: string) => { const y = yearOf(s); return y && y <= 6 ? chapters(s, y) : []; };
const has = (s: string) => chaptersOf(s).some(c => lessonsOf(c).length);
const pctOf = (ls: Lesson[]) => ls.length ? Math.round(100 * ls.filter(l => isDone(l.id)).length / ls.length) : 0;
const stepPct = (l: Lesson) => { const p = P(l.id); return isDone(l.id) ? 100 : p.at ? Math.min(99, Math.round(100 * p.at / Math.max(1, l.steps.length))) : 0; };
const auto = (c: Chapter) => c.id.endsWith("-all");
const chapterNow = (s: string): Chapter | undefined => { const cs = chaptersOf(s).filter(c => lessonsOf(c).length); return cs.find(c => lessonsOf(c).some(l => !isDone(l.id))) || cs[cs.length - 1]; };
/* a stretch of the path: a chapter, or a part of a year that has no chapters yet (a long path is cut into parts of about five islands) */
type Part = {id: string; label: string; ls: Lesson[]; more: Lesson[]; c: Chapter; last: boolean; about?: string};
function partsOf(s: string): Part[] {
  const out: Part[] = [];
  chaptersOf(s).forEach((c, i) => {
    const ls = lessonsOf(c) as Lesson[], more = moreOf(c) as Lesson[];
    if (!ls.length && !c.about) return;
    if (!auto(c)) { out.push({id: c.id, label: `Kapitel ${i + 1}: ${c.title}`, ls, more, c, last: true, about: c.about}); return; }
    const n = Math.max(1, Math.ceil(ls.length / 5)), size = Math.ceil(ls.length / n);
    for (let k = 0; k < n; k++) out.push({id: `${c.id}#${k}`, label: n > 1 ? `Del ${k + 1}: ${title(ls[k * size])}` : `Årskurs ${c.year}`,
      ls: ls.slice(k * size, (k + 1) * size), more: k === n - 1 ? more : [], c, last: k === n - 1});
  });
  return out;
}
const partNow = (s: string, ps = partsOf(s)): Part | undefined => { const w = ps.filter(p => p.ls.length); return w.find(p => p.ls.some(l => !isDone(l.id))) || w[w.length - 1]; };
const subjOf = (l: Lesson) => { const c = chapterOf(l.id); return c ? c.subject : l.subject === "swedish" ? "swedish" : "math"; };
/* the lesson to go on with: the last one opened if not finished, else the next one in maths, Svenska, then NO */
function lessonNow(): {l: Lesson; s: string} | null {
  const last = S.hzkLast && byId(S.hzkLast);
  if (last && !isDone(last.id) && (last.year || 4) <= 6) return {l: last, s: subjOf(last)};
  for (const s of ["math", "swedish", ...NO]) { const c = chapterNow(s), l = c && lessonsOf(c).find(x => !isDone(x.id)); if (l) return {l: l as Lesson, s}; }
  return null;
}
const openAt = (l: Lesson) => { const p = P(l.id); lesson(l.id, p.at && !isDone(l.id) ? Math.min(p.at, l.steps.length - 1) : 0); };
const chapNo = (c: Chapter) => chapters(c.subject, c.year).findIndex(x => x.id === c.id) + 1;

/* ---------- the bar ---------- */
function Bar() {
  const st = streak(), name = String(S.name || "?"), tr = trOn() || "sv";
  const nav: [View | "par", string, string][] = [["home", "Hem", "home"], ["lessons", "Lektioner", "book"], ["practice", "Övningar & Prov", "trophy"]];
  if (!ACC.kid) nav.push(["par", "Föräldrar", "users"]);
  const mine = useMine(), a = myPic(), face = a === MINE ? mine && mine.face : a && `body/${a}.webp`;
  return <header className="kbar">
    <button className="kbrand" id="hzkhome" onClick={() => go("home")}><Logo s={34} /><b>Horisont</b></button>
    <button className="kgrade" id="hzkgrade" title="Ändra namn eller årskurs" onClick={() => { setPicked(true); welcome(); }}>Åk {S.grade}<Ic n="chevD" s={14} /></button>
    <nav className="knav" aria-label="Meny">{nav.map(([k, t, i]) =>
      <button key={k} data-v={k} aria-current={view === k || (k === "practice" && view === "old") ? "page" : undefined}
        onClick={() => k === "par" ? parents() : go(k as View)}><span className={"kni " + k}><Ic n={i} s={20} /></span><span>{t}</span></button>)}</nav>
    <div className="kright">
      <div className="klang" role="group" aria-label="Översättning">{["sv", "en", "ar"].map(l =>
        <button key={l} data-l={l} aria-pressed={tr === l} onClick={() => setLang(l)}>{l === "sv" ? "SV" : l === "en" ? "EN" : "ع"}</button>)}</div>
      <button className="kpill kicon" id="hzksnd" title="Ljud" aria-pressed={SFX.on} onClick={() => { S.sound = !SFX.on; save(); hud(); if (!S.sound) SFX.level(0); }}><Ic n={SFX.on ? "sound" : "mute"} s={17} /></button>
      <button className="kpill" id="hzkpts" title="Olles butik" onClick={() => shop()}><Star s={19} /><span>{S.xp.toLocaleString("sv-SE")} poäng</span></button>
      <span className={"kpill" + (st ? " fire" : "")} title="Dagar i rad"><span aria-hidden="true">🔥</span><span>{st}<i className="kday"> {st === 1 ? "dag" : "dagar"}</i></span></span>
      <button className={"kme" + (face ? " pic" : "")} id="hzkme" title="Min figur" aria-label="Min figur" aria-current={view === "me" ? "page" : undefined} onClick={() => go("me")}>{face ? <img src={face} alt="" /> : name.slice(0, 1).toUpperCase()}</button>
    </div>
  </header>;
}

let barRoot: Root | null = null;
function drawBar(on: boolean) {
  let host = document.getElementById("hzkbar");
  if (!on) { if (host) host.hidden = true; return; }
  if (!host) { host = document.createElement("div"); host.id = "hzkbar"; const app = document.getElementById("app")!; app.parentNode!.insertBefore(host, app); }
  host.hidden = false;
  if (!barRoot) barRoot = createRoot(host);
  flushSync(() => barRoot!.render(<Bar />));
}
/* the sky behind the pages: clouds, two balloons and a few sparkles (not behind a lesson) */
let artDone = false;
function drawSky() {
  if (artDone) return; artDone = true;
  const host = document.createElement("div"); host.id = "hzkart"; host.setAttribute("aria-hidden", "true"); document.body.prepend(host);
  const im = (n: string, c: string) => <img className={c} src={`body/hz-${n}.webp`} alt="" />;
  createRoot(host).render(<>
    {im("cloud-1", "kc c1")}{im("cloud-2", "kc c2")}{im("cloud-3", "kc c3")}{im("cloud-1", "kc c4")}
    {im("balloon", "kb b1")}{im("balloon", "kb b2")}
    {im("star", "ks s1")}{im("glyph-plus", "ks s2")}{im("glyph-3", "ks s3")}
  </>);
}
/* body.hzk turns the look on; called whenever a screen or the hud changes */
export function sync() {
  const on = kidsOn() && !!S.name;
  document.body.classList.toggle("hzk", on);
  if (on) drawSky();
  drawBar(on);
}

/* ---------- small parts ---------- */
const Prog1 = ({p}: {p: number}) => <i className="kprog"><u style={{width: p + "%"}} /></i>;
const Owl = ({pose = "point", w = 150}: {pose?: "point" | "plain"; w?: number}) =>
  <img className="kowl" src={pose === "point" ? "body/owl-olle-point.webp" : "body/owl-olle.webp"} width={w} alt="" draggable={false} />;

/* ---------- Hem ---------- */
function Home() {
  const now = lessonNow(), qs = quests(), qd = qs.filter(questDone).length, qp = Math.round(100 * qd / Math.max(1, qs.length));
  const nMist = Object.keys(S.mist || {}).length, canDaily = allCourse().some((l: Lesson) => l.gen && isDone(l.id)), due = revDue().length;
  const anyDone = Object.values(S.lessons as Record<string, Prog>).some(p => p.stars || p.known || p.seen);
  const Y = yearNow(), place = S.grade >= 4 && !placeOf(Y) && !anyDone;
  const l = now && now.l;
  const cards = [
    {id: "math", name: "Matematik", go: () => go("lessons", {subject: "math"})},
    {id: "swedish", name: "Svenska", go: () => go("lessons", {subject: "swedish"})},
    {id: "no", name: "NO", go: () => go("lessons", {subject: NO.find(s => { const c = chapterNow(s); return c && lessonsOf(c).some(x => !isDone(x.id)); }) || "bio"})},
  ];
  return <div className="kpage khome">
    <section className="kcard kwelcome">
      <div className="kwtext">
        <h1>{anyDone ? `Välkommen tillbaka, ${S.name}!` : `Välkommen till Horisont, ${S.name}!`}</h1>
        <p className="ksub">Din roliga lärresa{l ? <> · {anyDone ? "Nästa" : "Börja med"}: <b>{title(l)}</b></> : null}</p>
        <div className="kgoal" id="hzkgoal"><span>Du har klarat <b>{qd} av {qs.length}</b> av dagens mål</span>
          <i className="kprog big"><u style={{width: Math.max(qp, 4) + "%"}} /><em style={{left: Math.max(qp, 8) + "%"}}>{qp}%</em></i></div>
        <div className="kbtns">
          {l && <button className="kbtn" id="hzkgo" onClick={() => openAt(l)}><Ic n="play" s={16} />{P(l.id).at && !isDone(l.id) ? "Fortsätt lära" : "Starta lektion"}</button>}
          <button className="kbtn ghost" id="hzkexplore" onClick={() => go("lessons", {subject: now ? now.s : "math"})}>Utforska lektioner</button>
        </div>
        {place && <div className="kplace"><span>🧭 <b>Hitta din nivå i matte.</b> Ett kort test, cirka 5 minuter.</span>
          <button className="kbtn sm ghost" id="hzkplace" onClick={() => drill("place")}>Starta nivåtest</button>
          <button className="klink" onClick={() => { S.places = Object.assign({}, S.places, {[Y]: {skipped: true}}); save(); map(); }}>Hoppa över</button></div>}
      </div>
      <div className="kwart"><Sparkle className="ksp1" s={26} /><Sparkle className="ksp2" s={16} c="#a98bff" /><Owl w={190} /></div>
    </section>

    <div className="ksubs">
      {cards.map(c => {
        const ids = c.id === "no" ? NO : [c.id], all = ids.flatMap(s => chaptersOf(s).flatMap(lessonsOf)) as Lesson[], p = pctOf(all);
        const s0 = c.id === "no" ? null : c.id, ch = s0 ? chapterNow(s0) : null, nx = ch && lessonsOf(ch).find(x => !isDone(x.id)) as Lesson | undefined;
        const line = !all.length ? "Kommer snart" : ch && !auto(ch) ? `Kapitel ${chapNo(ch)}: ${ch.title}` : c.id === "no" ? "Biologi · Fysik · Kemi" : nx ? `Nästa: ${title(nx)}` : `Årskurs ${yearOf(c.id)}`;
        return <button key={c.id} className="kcard ksubj" data-s={c.id} onClick={c.go}>
          <SubjArt id={c.id} /><b>{c.name}</b><span className="ksub">{line}</span>
          <span className="kpr"><Prog1 p={p} /><em>{p}%</em></span></button>;
      })}
      <button className="kcard ksubj" data-s="english" onClick={() => openOld("gram")}>
        <SubjArt id="english" /><b>Engelska</b><span className="ksub">Grammatik, steg för steg</span><span className="kpr"><span className="ktagk">A1–B2</span></span></button>
    </div>

    <div className="kmore">
      <button className={"kchip" + (canDaily ? "" : " dim")} id="hzkdaily" onClick={() => canDaily ? drill("daily") : toast("Gör klart en lektion först, så får du dagens 5 minuter.")}>☀️ Dagens 5 minuter{due ? <em>{due}</em> : null}</button>
      <button className={"kchip" + (nMist ? "" : " dim")} id="hzknotes" onClick={() => nMist ? drill("notes") : toast("Inga misstag att öva på. Bra jobbat!")}>📒 Mina misstag{nMist ? <em>{nMist}</em> : null}</button>
      <button className="kchip" onClick={() => badges()}>🏅 Märken</button>
      {S.grade >= 4 && <button className="kchip" onClick={() => explorer()}>🔬 Utforska kroppen</button>}
      <span className="ksp" />
      <button className="klink" id="hzkoff" onClick={() => hzSet(false)}>Gamla vyn</button>
    </div>
  </div>;
}

/* ---------- Min figur: who travels along the islands ---------- */
/* the same pictures as on Min profil in ../hz.tsx */
const FIGS: [string, string][] = [["owl-olle", "Olle"], ["nat-fox", "Räven"], ["nat-squirrel", "Ekorren"], ["nat-hare", "Haren"], ["nat-bear", "Björnen"], ["nat-moose", "Älgen"],
  ["nat-woodpecker", "Hackspetten"], ["nat-frog", "Grodan"], ["nat-butterfly", "Fjärilen"], ["nat-perch", "Abborren"],
  ...["Amir", "Sara", "Elsa", "Leo", "Moa", "Noah", "Yasmin", "Ibrahim", "Karin", "Tor", "Idun", "Loke"].map(n => ["av-" + n.toLowerCase(), n] as [string, string])];
function Me() {
  const [, upd] = useState(0), [edit, setEdit] = useState(false), mine = useMine(), now = myPic() || "owl-olle";
  const pick = (id: string) => { S.hz = Object.assign({}, S.hz, {avatar: id}); save(); upd(x => x + 1); drawBar(true); };
  if (edit) return <div className="kpage"><Studio onDone={() => { setEdit(false); drawBar(true); }} /></div>;
  return <div className="kpage">
    <section className="kcard kfigs">
      <h1>Välj din figur</h1>
      <p className="ksub">Figuren reser med dig från ö till ö när du klarar lektioner.</p>
      <Lead open={() => setEdit(true)} />
      <div className="kfiglist">{myLook() && <button data-a={MINE} aria-pressed={now === MINE} onClick={() => pick(MINE)}><img src={mine ? mine.body : "body/fig-start.webp"} alt="" /><span>Min figur</span></button>}{FIGS.map(([id, n]) => <button key={id} data-a={id} aria-pressed={now === id} onClick={() => pick(id)}><img src={`body/${id.replace(/^av-/, "fig-")}.webp`} alt="" /><span>{n}</span></button>)}</div>
      <div className="kfigend"><button className="kbtn" id="hzkgoisl" onClick={() => go("lessons")}>Till öarna</button><button className="klink" id="hzkwho" onClick={() => who()}>Byt profil</button></div>
    </section>
  </div>;
}

/* ---------- Lektioner: the island path ---------- */
type Node = {kind: "lesson"; l: Lesson; n: number} | {kind: "exam"; e: Exam};
/* the figure on the island path: the picture the pupil chose (Min figur here, Min profil in grades 7-9), Olle if none.
   The figure the pupil designed (app/src/avatar) comes first; the story characters and the animals are whole pictures too. */
const myPic = () => String((S.hz && S.hz.avatar) || "");
/* climbs: for a climbing island (isle/Isle.tsx), where it is seen from higher up */
export function useFigure(climbs = false): Figure {
  const mine = useMine(climbs ? "high" : "moves"), a = myPic();
  if (usesMine() && mine) return {src: mine.body, kind: "full", person: true, own: true, moves: climbs ? mine.high : mine.moves?.src};
  if (!a || a === "owl-olle" || a === MINE) return OLLE;
  return a.startsWith("av-") ? {src: `body/fig-${a.slice(3)}.webp`, kind: "full", person: true} : {src: `body/${a}.webp`, kind: "full"};
}
/* where the figure stood last time on this path (keyed by the path's first stop), so it can walk on after a lesson */
const figAt = (stops: Stop[]) => stops.length ? (S.hzkFig || {})[stops[0].key] : undefined;
function figSet(stops: Stop[], k: string) { if (!stops.length) return; S.hzkFig = Object.assign({}, S.hzkFig, {[stops[0].key]: k}); saveLocal(); }

function Lessons() {
  const fig = useFigure(), [, upd] = useState(0), re = () => upd(x => x + 1);
  const s = subjNow, Y = yearOf(s), ys = yearsFor(s), cs = partsOf(s);
  const cur = cs.find(c => c.id === chapNow[s]) || cs.find(c => c.c.id === chapNow[s]) || partNow(s, cs) || cs[0];
  const ls = cur ? cur.ls : [], mo = cur ? cur.more : [];
  const ex = cur && cur.last && Y ? examsOf(s, Y).find(e => e.kind === "chapter" && (e.id === "prov-" + cur.c.id || e.id === cur.c.exam)) : undefined;
  const going = ls.find(l => !isDone(l.id) && P(l.id).at), next = going || ls.find(l => !isDone(l.id));
  const nodes: Node[] = [...ls.map((l, i) => ({kind: "lesson" as const, l, n: i + 1})), ...(ex ? [{kind: "exam" as const, e: ex}] : [])];
  const stops: Stop[] = nodes.map(nd => {
    if (nd.kind === "exam") {
      const e = nd.e, open = examOpen(e), r = S.exams && S.exams[e.id];
      return {key: e.id, kind: "exam", head: /^Årskurs/.test(e.title) ? "Årsprov" : "Kapitelprov", locked: !open,
        title: r ? `Bäst ${r.best} %` : open ? "Redo!" : examLeft(e) === 1 ? "1 lektion kvar" : `${examLeft(e)} lektioner kvar`,
        onOpen: () => { if (!open) { toast("Gör klart lektionerna i kapitlet först. En förälder kan låsa upp provet på föräldrasidan."); return; } register(e); lesson(e.id); }};
    }
    const l = nd.l, p = P(l.id), done = isDone(l.id), here = !!next && next.id === l.id, going = !done && !!p.at, mem = memState(l.id);
    return {key: l.id, kind: done ? "done" : here ? "now" : "todo", head: `Lektion ${nd.n}:`, title: title(l),
      stars: done ? (p.stars || (p.known ? 3 : 0)) : undefined, action: here ? (going ? "Fortsätt" : "Starta lektion") : undefined, actionId: here ? "hzkstart" : undefined,
      note: going ? <em className="kgoing">{stepPct(l)}% klar</em> : done && (mem === "due" || mem === "fading") ? <em className="krep">Repetera</em> : null,
      onOpen: () => openAt(l)};
  });
  const done = ls.filter(l => isDone(l.id)).length, cp = pctOf(ls), stars = ls.reduce((a, l) => a + (P(l.id).stars || 0), 0);
  const rep = ls.filter(l => { const m = memState(l.id); return m === "due" || m === "fading" || (S.mist && Object.keys(S.mist).some(k => k.split(":")[0] === l.id)); });
  const k = cur ? cs.findIndex(c => c.id === cur.id) : -1, avail = SUBS.filter(x => x.id === s || has(x.id));
  const pick = (c: Part) => { chapNow[s] = c.id; re(); };
  return <div className="kpage klessons">
    <div className="kcard kcrumb">
      <div className="ksubtabs" role="tablist" aria-label="Ämne">{avail.map(x =>
        <button key={x.id} role="tab" aria-selected={x.id === s} data-s={x.id} onClick={() => { subjNow = x.id; re(); }}>{x.name}</button>)}</div>
      {hasIsle() && <button className="kchip" id="hzisle" onClick={() => { showList(false); map(); }}><Ic n="compass" s={16} />Ön</button>}
      <span className="ksp" />
      {cs.length > 1 && <button className="kround" aria-label="Förra kapitlet" disabled={k <= 0} onClick={() => pick(cs[k - 1])}><Ic n="back" s={16} /></button>}
      {cs.length > 1 && <label className="ksel"><span className="ksr">Kapitel</span><select id="hzkchap" value={cur ? cur.id : ""} onChange={e => { const c = cs.find(x => x.id === e.target.value); if (c) pick(c); }}>
        {cs.map(c => <option key={c.id} value={c.id}>{auto(c.c) ? `${sName(s)} åk ${c.c.year} · ${c.label}` : c.label}</option>)}</select><Ic n="chevD" s={14} /></label>}
      {cs.length > 1 && <button className="kround" aria-label="Nästa kapitel" disabled={k >= cs.length - 1} onClick={() => pick(cs[k + 1])}><Ic n="chevR" s={16} /></button>}
      {cs.length === 1 && cur && <span className="ktagk">{cur.label}</span>}
      {ys.length > 1 && Y ? <label className="ksel yr"><select id="hzkyear" value={Y} onChange={e => { setYear(s, +e.target.value); delete chapNow[s]; re(); }}>
        {ys.map(y => <option key={y} value={y}>Åk {y}</option>)}</select><Ic n="chevD" s={14} /></label> : Y ? <span className="ktagk">Åk {Y}</span> : null}
    </div>

    <div className="kpathgrid">
      <section className="kpathbox">
        {!cur ? <p className="kempty">{sName(s)} finns inte för din årskurs ännu.</p>
          : <IslandPath stops={stops} figure={fig} from={figAt(stops)} onArrive={k => figSet(stops, k)} empty={<p className="kempty"><b>Kommer snart.</b> {cur.about}</p>} />}
      </section>

      {cur && ls.length > 0 && <aside className="kside">
        <section className="kcard kover" id="hzkover">
          <h2>Kapitelframsteg: {cp}%</h2>
          <Prog1 p={cp} />
          <div className="kstats"><div><b>{done} av {ls.length}</b><span>klara lektioner</span></div><div><b>{stars}</b><span>stjärnor</span></div></div>
          <button className={"krepb" + (rep.length ? "" : " dim")} id="hzkrep" onClick={() => rep.length ? openAt(rep[0]) : toast("Inget att repetera i kapitlet just nu. Bra jobbat!")}>
            <span aria-hidden="true">{rep.length ? "⚠️" : "✅"}</span>{rep.length ? `Lektioner att repetera: ${rep.length}` : "Inget att repetera"}</button>
          <h2 className="kh3">Kapitelbelöningar</h2>
          <div className="kmedals">
            <img title="Första lektionen klar" className={done >= 1 ? "" : "off"} src="body/hz-medal-bronze.webp" alt="Bronsmedalj" />
            <img title="Halva kapitlet klart" className={ls.length > 0 && done >= Math.ceil(ls.length / 2) ? "" : "off"} src="body/hz-medal-silver.webp" alt="Silvermedalj" />
            <img title="Hela kapitlet klart" className={ls.length > 0 && done === ls.length ? "" : "off"} src="body/hz-medal-gold.webp" alt="Guldmedalj" />
          </div>
        </section>
        {mo.length > 0 && <section className="kcard kmorel"><h2 className="kh3">Lär mer</h2><p className="ksub">Svårare lektioner för dig som vill gå djupare.</p>
          {mo.map(l => <button key={l.id} className="kmrow" data-l={l.id} onClick={() => openAt(l)}>{isDone(l.id) ? <Star s={18} /> : <Sparkle s={16} c="#a98bff" />}<span>{title(l)}</span></button>)}</section>}
      </aside>}
    </div>
  </div>;
}

/* ---------- Övningar & Prov ---------- */
function Practice() {
  const nMist = Object.keys(S.mist || {}).length, canDaily = allCourse().some((l: Lesson) => l.gen && isDone(l.id)), due = revDue().length;
  const groups = ["math", "swedish", ...NO].map(s => { const y = yearOf(s); return {s, y, ex: y && y <= 6 ? examsOf(s, y).filter(e => e.kind === "chapter") : []}; }).filter(g => g.ex.length);
  const c = partNow("math"), ls = c ? c.ls : [];
  const mistOf = (id: string) => Object.keys(S.mist || {}).some(k => k.split(":")[0] === id);
  const list = useRef<HTMLDivElement>(null);
  return <div className="kpage kpractice">
    <div className="kgrid2">
      <section className="kcard kpcard">
        <h2>Fri övning</h2><p className="ksub">Träna i din egen takt, utan tidspress</p>
        <div className="kpics"><Target /><Bulb /><Pad /></div>
        <div className="kpills"><span>☀️ Dagens 5 minuter{due ? ` · ${due} att repetera` : ""}</span><span>📒 Mina misstag: {nMist}</span><span>🚫⏱ Ingen tid</span></div>
        <div className="kbtns c">
          <button className="kbtn" id="hzkpdaily" onClick={() => canDaily ? drill("daily") : toast("Gör klart en lektion först, så får du dagens 5 minuter.")}><Ic n="play" s={15} />Starta övning</button>
          <button className="kbtn ghost" onClick={() => openOld("quick")}>⚡ Snabbmatte</button>
        </div>
      </section>
      <section className="kcard kpcard">
        <h2>Prov</h2><p className="ksub">Testa dig själv som på ett riktigt prov</p>
        <div className="kpics"><Trophy s={76} /><Watch /><Pad /></div>
        <div className="kpills"><span>📝 Ett prov per kapitel</span><span>🙈 Inga ledtrådar</span><span>✅ Svaren visas efteråt</span></div>
        <div className="kbtns c"><button className="kbtn violet" id="hzkpexam" onClick={() => list.current && list.current.scrollIntoView({behavior: "smooth", block: "start"})}><Ic n="play" s={15} />Välj ett prov</button></div>
      </section>
    </div>

    {ls.length > 0 && c && <section className="kcard kanal">
      <div className="kowlside"><Owl pose="plain" w={150} /></div>
      <div className="kanalt">
        <h2>Vad kan du redan?</h2><p className="ksub">Matematik · {auto(c.c) ? `Åk ${c.c.year} · ${c.label.replace(/^Del (\d+):.*/, "del $1")}` : c.label}. Fler stjärnor betyder att du kan det bättre.</p>
        <ul>{ls.map(l => { const st = P(l.id).stars || (P(l.id).known ? 3 : 0), need = mistOf(l.id) || memState(l.id) === "due" || memState(l.id) === "fading", p = Math.round(100 * st / 3);
          return <li key={l.id} className={need ? "need" : st ? "ok" : ""}><span className="kat">{title(l)}</span>
            <i className="kprog"><u style={{width: Math.max(p, 3) + "%"}} /></i><em>{need ? "Behöver träning" : st ? "★".repeat(st) : "Inte gjord"}</em></li>; })}</ul>
      </div>
      <button className={"kbtn mint" + (nMist ? "" : " dim")} id="hzkfix" onClick={() => nMist ? drill("notes") : toast("Inga misstag att öva på. Bra jobbat!")}>Öva på mina fel ✨</button>
    </section>}

    <div ref={list} className="kexams">
      <h2 className="kh2">Prov i din årskurs</h2>
      {groups.length ? groups.map(g => <section key={g.s} className="kcard kexg" data-s={g.s}><h3>{sName(g.s)} · Åk {g.y}</h3>
        <div className="kexrows">{g.ex.map(e => { const open = examOpen(e), left = examLeft(e), r = S.exams && S.exams[e.id];
          return <button key={e.id} className={"kexrow" + (open ? "" : " locked")} data-e={e.id}
            onClick={() => { if (!open) { toast("Gör klart lektionerna i kapitlet först. En förälder kan låsa upp provet på föräldrasidan."); return; } register(e); lesson(e.id); }}>
            <span className="kexi">{open ? <Trophy s={34} /> : <Lock s={30} />}</span><span className="kext"><b>{/^Årskurs/.test(e.title) ? "Hela årskursen" : e.title}</b>
              <span className="ksub">{e.n} frågor{r ? ` · Bäst ${r.best} %` : open ? " · Redo!" : ` · ${left === 1 ? "1 lektion kvar" : left + " lektioner kvar"}`}</span></span>
            {open && <span className="kbtn sm">Starta prov</span>}</button>; })}</div></section>)
        : <p className="kempty">Inga prov för din årskurs ännu.</p>}
    </div>
  </div>;
}

/* Snabbmatte and Grammatik keep their own pages (LessonMap); the bar stays on top */
let openOldImpl: (m: string) => void = () => {};
export function setKidsOld(f: (m: string) => void) { openOldImpl = f; }
let oldMode = "";
function openOld(m: string) { oldMode = m; view = "old"; openOldImpl(m); }
export const kidsOld = () => view === "old" ? oldMode : "";

export function showKids() {
  sync();
  if (view === "old") { openOldImpl(oldMode); return; }
  if (view === "lessons") showReact(isleOn() ? <Isle list={map} english={() => openOld("gram")} /> : <Lessons />);
  else if (view === "practice") showReact(<Practice />);
  else if (view === "me") showReact(<Me />);
  else showReact(<Home />);
  window.scrollTo(0, 0);
}

/* ---------- the frame around a lesson ---------- */
function frame(el: HTMLElement) {
  const id = el.dataset.id || "", l = byId(id);
  if (!l || el.dataset.hzk) return; el.dataset.hzk = "1";
  if ((l.year || 4) <= 6 && !l.exam) { S.hzkLast = id; saveLocal(); }
  if (document.body.classList.contains("immersive") || l.exam) return;
  const c = chapterOf(l.id), s = c ? c.subject : subjOf(l);
  const lh = el.querySelector(".lhead"), h2 = lh && lh.querySelector("h2");
  if (lh && h2) {
    const nav = document.createElement("nav"); nav.className = "kcrumbs"; nav.setAttribute("aria-label", "Var du är");
    const a = (t: string, f: () => void) => { const b = document.createElement("button"); b.textContent = t; b.onclick = f; return b; };
    const sep = () => { const i = document.createElement("i"); i.textContent = "›"; return i; };
    nav.append(a(sName(s), () => go("lessons", {subject: s})));
    if (c && !auto(c)) nav.append(sep(), a(`Kapitel ${chapNo(c)}: ${c.title}`, () => go("lessons", {subject: s, chapter: c.id})));
    nav.append(sep()); lh.insertBefore(nav, h2); nav.appendChild(h2);
    const yr = document.createElement("span"); yr.className = "ktagk kyr"; yr.textContent = `Åk ${l.year || S.grade}`; lh.appendChild(yr);
  }
  /* the summary beside the lesson: where you are, and the lesson's key words (wide screens) */
  const ws = (lessonWords(l) as string[]).slice(0, 8);
  const side = document.createElement("aside"); side.className = "klside";
  side.innerHTML = `<div class="kltabs"><b>Sammanfattning</b></div>
    <div class="klsum"><span class="klsi">✨</span><div><span>${sName(s)}</span><b>${escH(title(l))}</b></div></div>
    <div class="klprog"><span>Lektionsframsteg: <b id="hzklpct">0%</b></span><i class="kprog"><u id="hzklbar"></u></i><span class="klstep" id="hzklstep"></span></div>` +
    (ws.length ? `<div class="klkw"><b>Viktiga ord i lektionen</b><ul>${ws.map(w => `<li><button data-w="${escH(w)}">${escH(String((TERMS[w] || {}).sv || w))}</button></li>`).join("")}</ul></div>` : "") +
    `<button class="kbtn ghost wide" id="hzkback">🗺️ Tillbaka till stigen</button>`;
  el.appendChild(side); el.classList.add("kframed");
  side.querySelectorAll<HTMLButtonElement>("[data-w]").forEach(b => b.onclick = () => wordCard([b.dataset.w], "Viktiga ord"));
  (side.querySelector("#hzkback") as HTMLButtonElement).onclick = () => { const pt = partsOf(s).find(x => x.ls.some(y => y.id === l.id)); go("lessons", {subject: s, ...(pt ? {chapter: pt.id} : {})}); };
  const pr = el.querySelector("#prog");
  if (pr) {
    const upd = () => {
      const all = pr.querySelectorAll("i"), n = all.length, at = [...all].findIndex(i => i.classList.contains("now"));
      if (at < 0 || !n) return;
      const pct = Math.round(100 * at / Math.max(1, n - 1)), t = document.getElementById("hzklpct"), b = document.getElementById("hzklbar"), st = document.getElementById("hzklstep");
      if (t) t.textContent = pct + "%"; if (b) b.style.width = pct + "%"; if (st) st.textContent = `Steg ${at + 1} av ${n}`;
      if (!l.parts && at < l.steps.length) { const p = S.lessons[id] = Object.assign({stars: 0}, S.lessons[id]); if (p.at !== at) { p.at = at; saveLocal(); } }
    };
    new MutationObserver(upd).observe(pr, {childList: true, subtree: true, attributes: true}); upd();
  }
}
const escH = (t: string) => t.replace(/[&<>"]/g, ch => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"})[ch]!);

let watching: MutationObserver | null = null;
export function watch() {
  if (watching) return;
  const app = document.getElementById("app"), hudEl = document.getElementById("hud");
  watching = new MutationObserver(() => {
    sync();
    if (!document.body.classList.contains("hzk")) return;
    const el = app && app.querySelector<HTMLElement>(".lesson[data-id]");
    if (el) frame(el);
  });
  if (app) watching.observe(app, {childList: true});
  if (hudEl) new MutationObserver(() => sync()).observe(hudEl, {childList: true});
  sync();
}
