/* Föräldraportal: the parents' page in the Horisont look (David's mockup, 2026-12-22).
   One child at a time (switch at the top). Översikt: study time, finished lessons, test results, streak,
   each subject's progress, what needs practice, and the parent's controls. Lektioner: every lesson's status.
   Prov: results, unlocking tests early and the parent's own test (the same controls as the older page).
   Only numbers the app really measures are shown; parts of the mockup with nothing behind them yet
   (teacher messages, subscription, SO, e-mailed reports, screen-time limit) are left out.
   The look: body.hzpar turns on the shared Horisont tokens (horisont.css); the rest is in portal.css. */
import {useLayoutEffect, useState} from "react";
import "../horisont.css";
import "./portal.css";
import {Ic, Logo} from "../icons";
import {showReact} from "../../mount";
import {LittleReport, ProvAdmin} from "../../Progress";
import {SUBJ, chapters, lessonsOf, yearFor, examsOf, examOpen, register, ownExam} from "../../../content/courses";
import type {Lesson as CLesson} from "../../../content/courses";
import {
  S, L, LESSONS, CLOUD, ACC, map, parents, parentHome, who, setPicked, useKid, kidList,
  course4, isDone, daysAgo, revDue, memState, yearNow,
} from "../../../legacy/core.js";
import {streak} from "../../../legacy/fun";

type Lesson = CLesson & {gen?: unknown};
type Prog = {stars?: number; known?: boolean; seen?: boolean; mastered?: string; level?: number; at?: number};
type Day = {sec: number; q: number; ok: number};
type Kid = {id: string; name: string; grade: number};
export type Tab = "over" | "lessons" | "prov";

let tab: Tab = "over";
export const portalOn = () => { try { return localStorage.getItem("horisont-off") !== "1"; } catch { return true; } };

/* ---------- data, all from the child's saved state ---------- */
const P = (id: string): Prog => S.lessons[id] || {};
const byId = (id: string) => LESSONS.find((l: Lesson) => l.id === id) as Lesson | undefined;
const NAMES: Record<string, string> = {math: "Matematik", swedish: "Svenska", bio: "Biologi", fys: "Fysik", kemi: "Kemi", english: "Engelska"};
const ICONS: Record<string, string> = {math: "shapes", swedish: "book", bio: "body", fys: "atom", kemi: "flask", english: "globe"};
const yOf = (s: string): number | null => s === "math" ? yearNow() : yearFor(s);

export type SubjRow = {id: string; name: string; year: number; ls: Lesson[]; done: number; avg: number; rep: number; mist: number};
export function subjectRows(): SubjRow[] {
  const mist = Object.keys(S.mist || {}).map(k => k.split(":")[0]);
  return SUBJ.map(s => {
    const y = yOf(s.id); if (!y || y < (S.grade >= 7 ? 7 : S.grade - 2)) return null;
    const ls = chapters(s.id, y).flatMap(lessonsOf) as Lesson[]; if (!ls.length) return null;
    const dn = ls.filter(l => isDone(l.id)), st = dn.map(l => P(l.id).stars || 0).filter(n => n > 0);
    return {id: s.id, name: NAMES[s.id] || s.name, year: y, ls, done: dn.length,
      avg: st.length ? st.reduce((a, b) => a + b, 0) / st.length : 0,
      rep: ls.filter(l => memState(l.id) === "due" || memState(l.id) === "fading").length,
      mist: ls.filter(l => mist.includes(l.id)).length};
  }).filter(Boolean) as SubjRow[];
}
/* seconds, questions and right answers per day, for the 7 days ending `back` days ago */
const week = (back: number): Day[] => [...Array(7)].map((_, j) => (S.days || {})[daysAgo(back + 6 - j)] || {sec: 0, q: 0, ok: 0});
const sum = (d: Day[], k: keyof Day) => d.reduce((a, r) => a + (r[k] || 0), 0);
export const hm = (sec: number) => { const m = Math.round(sec / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} t ${m % 60} min`; };
const nL = (n: number) => n === 1 ? "1 lektion" : `${n} lektioner`;
const pctS = (n: number) => `${Math.round(n)} %`;

function needsList() {
  const rows = subjectRows(), mine = new Set(rows.flatMap(r => r.ls.map(l => l.id)).concat(course4().map((l: Lesson) => l.id)));
  const due: Lesson[] = revDue(), seen = new Set<string>();
  const out: {l: Lesson; why: string; kind: "rep" | "mist" | "low"}[] = [];
  const add = (l: Lesson | undefined, why: string, kind: "rep" | "mist" | "low") => { if (l && mine.has(l.id) && !seen.has(l.id)) { seen.add(l.id); out.push({l, why, kind}); } };
  due.forEach(l => add(l, memState(l.id) === "fading" ? "börjar glömmas" : "dags att repetera", "rep"));
  Object.keys(S.mist || {}).forEach(k => add(byId(k.split(":")[0]), "fel i misstagsboken", "mist"));
  [...mine].forEach(id => { if (P(id).stars === 1) add(byId(id), "bara 1 stjärna", "low"); });
  return out;
}
const subjName = (l: Lesson) => { const s = SUBJ.find(x => x.of(l)) || SUBJ.find(x => x.id === l.subject); return s ? NAMES[s.id] || s.name : ""; };

/* ---------- parts ---------- */
const Bar1 = ({p, tone}: {p: number; tone?: string}) => <i className={"pp-bar" + (tone ? " " + tone : "")}><u style={{width: Math.max(0, Math.min(100, p)) + "%"}} /></i>;

function Stat({icon, label, value, sub, tone, id}: {icon: string; label: string; value: string; sub?: string; tone?: string; id: string}) {
  return <section className="hzcard pp-stat" id={id}>
    <span className="pp-sl"><Ic n={icon} s={19} />{label}</span>
    <b className="pp-sv">{value}</b>
    {sub && <span className={"pp-ss" + (tone ? " " + tone : "")}>{sub}</span>}
  </section>;
}

function WeekChart({d}: {d: Day[]}) {
  const W = 560, H = 190, y0 = H - 30, bw = 46, gap = (W - 40 - 7 * bw) / 6;
  const mins = d.map(r => Math.round(r.sec / 60)), max = Math.max(10, ...mins);
  const wd = (j: number) => { const [y, m, dd] = daysAgo(6 - j).split("-").map(Number); return new Intl.DateTimeFormat("sv-SE", {weekday: "short"}).format(new Date(y, m - 1, dd)); };
  return <svg className="pp-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Minuter per dag, senaste 7 dagarna">
    <defs><linearGradient id="ppg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--pp-c1)" /><stop offset="1" stopColor="var(--pp-c2)" /></linearGradient></defs>
    <path d={`M10,${y0}H${W - 10}`} className="axis" />
    {mins.map((m, j) => {
      const x = 20 + j * (bw + gap), h = m ? Math.max(5, m / max * (y0 - 34)) : 0;
      return <g key={j}><title>{`${wd(j)}: ${m} min, ${d[j].q} frågor`}</title>
        {h > 0 ? <rect x={x} y={y0 - h} width={bw} height={h} rx="8" fill="url(#ppg)" /> : <rect x={x} y={y0 - 3} width={bw} height="3" rx="1.5" className="zero" />}
        {m > 0 && <text x={x + bw / 2} y={y0 - h - 8} textAnchor="middle" className="cv">{m}</text>}
        <text x={x + bw / 2} y={H - 8} textAnchor="middle" className={"cx" + (j === 6 ? " now" : "")}>{j === 6 ? "i dag" : wd(j)}</text></g>;
    })}</svg>;
}

/* the level test (PR 6 writes S.level.math): the real year level is for the parent only, the pupil never sees it */
type Lvl = {est: number; self?: string; at: string; warm?: string[]; start?: string | null; n?: number; right?: number};
function LevelCard() {
  const lv = ((S.level || {}) as Record<string, Lvl>).math, G: number = S.grade;
  const yr = (n: number) => n.toFixed(1).replace(".", ","), title = (id: string) => { const l = byId(id); return l ? String(L(l.title)) : id; };
  return <section className="hzcard pp-level" id="pp-level">
    <div className="pp-h"><h2>Nivåtest i matte</h2>{lv && <span className="pp-mut">{lv.at}</span>}</div>
    {!lv ? <p className="pp-empty">Inget nivåtest gjort än. Barnet hittar det under Övningar &amp; Prov.</p> : <>
      <div className="pp-lv"><b>Åk {yr(lv.est)}</b><span className={"pp-lvd " + (lv.est >= G - .3 ? "ok" : "warn")}>
        {lv.est >= G + .3 ? "över sin årskurs" : lv.est >= G - .3 ? "i nivå med sin årskurs" : "under sin årskurs"} (åk {G})</span></div>
      <p className="pp-mut">{lv.n ? `${lv.right ?? 0} av ${lv.n} rätt` : ""}{lv.self ? ` · egen bedömning: ${lv.self}` : ""}</p>
      {lv.warm && lv.warm.length > 0 && <div className="pp-lvw"><b>Grundsteg att repetera</b><ul>{lv.warm.map(id => <li key={id}>{title(id)}</li>)}</ul></div>}
      {lv.start && <p className="pp-mut">Börjar i årskursen med: <b>{title(lv.start)}</b></p>}
      <p className="pp-note">Barnet ser aldrig årskursen, bara ”grundsteg”.</p>
    </>}
  </section>;
}

/* ---------- Översikt ---------- */
function Over({go}: {go: (t: Tab) => void}) {
  const w = week(0), w0 = week(7), sec = sum(w, "sec"), sec0 = sum(w0, "sec"), q = sum(w, "q"), ok = sum(w, "ok");
  const trend = sec0 >= 300 ? Math.round(100 * (sec - sec0) / sec0) : null;
  const rows = subjectRows(), all = rows.flatMap(r => r.ls), done = all.filter(l => isDone(l.id)).length, sits = all.filter(l => P(l.id).mastered).length;
  const ex = Object.values((S.exams || {}) as Record<string, {last: number}>), exAvg = ex.length ? ex.reduce((a, e) => a + e.last, 0) / ex.length : null;
  const st = streak(), needs = needsList();
  const locked = SUBJ.flatMap(s => { const y = yOf(s.id); return y ? examsOf(s.id, y) : []; }).filter(e => !examOpen(e)).length;
  return <>
    <div className="pp-stats">
      <Stat id="pp-time" icon="sun" label="Studietid i veckan" value={hm(sec)}
        sub={trend === null ? (sec ? "Senaste 7 dagarna" : "Ingen tid än den här veckan") : `${trend >= 0 ? "+" : ""}${trend} % mot veckan innan`} tone={trend === null ? "" : trend >= 0 ? "up" : "down"} />
      <Stat id="pp-done" icon="check" label="Klara lektioner" value={`${done} av ${all.length}`} sub={sits ? `${sits} sitter i minnet` : "I årskursens kapitel"} />
      <Stat id="pp-exam" icon="trophy" label="Snittresultat prov" value={exAvg === null ? "–" : pctS(exAvg)} sub={ex.length ? `Senaste försöket på ${ex.length} ${ex.length === 1 ? "prov" : "prov"}` : "Inga prov gjorda än"} />
      <Stat id="pp-streak" icon="flame" label="Studierutin" value={`${st} ${st === 1 ? "dag" : "dagar"} i rad`} sub={q ? `${Math.round(100 * ok / q)} % rätt svar i veckan` : "Inga svar i veckan än"} />
    </div>

    <div className="pp-grid"><div className="pp-col">
      <section className="hzcard pp-subj" id="pp-subj">
        <div className="pp-h"><h2>Ämnesöversikt &amp; styrkor</h2><span className="hzpill">Årskursens kapitel</span></div>
        {rows.length ? rows.map(r => {
          const p = Math.round(100 * r.done / r.ls.length), weak = r.done >= 2 && r.avg > 0 && r.avg < 2 || r.rep + r.mist >= 3;
          return <div className="pp-sr" key={r.id} data-s={r.id}>
            <div className="pp-srt"><span className="pp-sn"><Ic n={ICONS[r.id] || "book"} s={18} />{r.name}<em>Åk {r.year}</em></span>
              <span className={"pp-sp" + (weak ? " warn" : "")}>{p} % klart{weak ? " · Behöver extra fokus" : ""}</span></div>
            <Bar1 p={p} tone={weak ? "warn" : ""} />
            <div className="pp-sm">
              <span>{r.done} av {nL(r.ls.length)}</span>
              {r.avg > 0 && <span><Ic n="star" s={13} />{r.avg.toFixed(1).replace(".", ",")} stjärnor i snitt</span>}
              {r.rep > 0 && <span className="rep"><Ic n="repeat" s={13} />{r.rep} att repetera</span>}
              {r.mist > 0 && <span className="rep"><Ic n="notebook" s={13} />{r.mist} med fel kvar</span>}
            </div>
          </div>;
        }) : <p className="pp-empty">Inga lektioner i årskursen ännu.</p>}
      </section>

      <section className="hzcard pp-week" id="pp-week">
        <div className="pp-h"><h2>Minuter per dag</h2><span className="pp-mut">{q} {q === 1 ? "fråga" : "frågor"} besvarade i veckan</span></div>
        {sec ? <WeekChart d={w} /> : <p className="pp-empty">Ingen studietid de senaste 7 dagarna. Tiden räknas när barnet arbetar i appen.</p>}
      </section>
    </div><div className="pp-col">

      <section className="hzcard pp-ctl" id="pp-ctl">
        <h2>Föräldrakontroll</h2>
        <button className="pp-cr" id="pp-tests" onClick={() => go("prov")}><span><b>Prov</b><em>{locked ? `${locked} låsta. Du kan låsa upp ett prov i förväg.` : "Alla prov är öppna."}</em></span><Ic n="chevR" s={16} /></button>
        <button className="pp-cr" id="pp-own" onClick={() => go("prov")}><span><b>Eget prov</b><em>{S.ownExam ? `Sparat: ${S.ownExam.n} frågor från ${new Set((S.ownExam.ids as string[]).map(id => subjName(byId(id) || {id} as Lesson))).size} ämnen` : "Sätt ihop ett prov från valda kapitel."}</em></span><Ic n="chevR" s={16} /></button>
        <button className="pp-cr" id="pp-acc" onClick={() => ACC.par ? parentHome() : who()}><span><b>{ACC.par ? "Familjens konton" : "Profiler"}</b><em>{ACC.par ? "Barn, PIN-koder och familjekod." : "Byt barn eller lägg till ett barn."}</em></span><Ic n="chevR" s={16} /></button>
        <p className="pp-save"><Ic n="lock" s={14} />{CLOUD.on ? "Framstegen sparas i ert konto och syns på alla enheter." : "Framstegen sparas bara i den här webbläsaren."}</p>
      </section>

      <LevelCard />

      <section className="hzcard pp-needs" id="pp-needs">
        <div className="pp-h"><h2>Behöver öva</h2>{needs.length > 5 && <button className="hzlink" onClick={() => go("lessons")}>Visa alla</button>}</div>
        {needs.length ? <ul>{needs.slice(0, 5).map(n => <li key={n.l.id}><span className={"pp-dot " + n.kind} /><span><b>{String(L(n.l.title))}</b><em>{subjName(n.l)} · {n.why}</em></span></li>)}</ul>
          : <p className="pp-empty">Inget just nu. Bra jobbat!</p>}
      </section>
    </div></div>
  </>;
}

/* ---------- Lektioner ---------- */
function Lessons() {
  const rows = subjectRows(), [open, setOpen] = useState<string>(rows[0] ? rows[0].id : "");
  const status = (l: Lesson) => { const p = P(l.id); return p.stars ? "done" : p.known ? "known" : p.seen || p.at ? "started" : "none"; };
  const ST: Record<string, string> = {done: "Klar", known: "Kan redan", started: "Påbörjad", none: "Inte börjad"};
  const LV = ["Lätt", "Mellan", "Svår"];
  const MEM: Record<string, string> = {sits: "Sitter", due: "Repetera", fading: "Börjar glömmas"};
  const r = rows.find(x => x.id === open) || rows[0];
  if (!r) return <section className="hzcard"><p className="pp-empty">Inga lektioner i årskursen ännu.</p></section>;
  return <section className="hzcard pp-ltab" id="pp-ltab">
    <div className="pp-seg" role="tablist">{rows.map(x => <button key={x.id} role="tab" data-s={x.id} aria-selected={x.id === r.id} onClick={() => setOpen(x.id)}>{x.name}<em>{x.done}/{x.ls.length}</em></button>)}</div>
    <table className="pp-table"><thead><tr><th>Lektion</th><th>Status</th><th>Stjärnor</th><th>Nivå</th><th>Minne</th></tr></thead>
      <tbody>{r.ls.map(l => { const p = P(l.id), s = status(l), m = memState(l.id);
        return <tr key={l.id} data-l={l.id}><td>{String(L(l.title))}</td><td><span className={"pp-st " + s}>{ST[s]}</span></td>
          <td className="pp-stars">{[0, 1, 2].map(j => <span key={j} className={j < (p.stars || 0) ? "" : "off"}>★</span>)}</td>
          <td>{p.level != null && s !== "none" ? LV[p.level] || "–" : "–"}</td><td>{m ? <span className={"pp-mem " + m}>{MEM[m]}</span> : "–"}</td></tr>; })}</tbody></table>
  </section>;
}

/* ---------- Prov ---------- */
function Prov() {
  const res = Object.entries((S.exams || {}) as Record<string, {best: number; last: number; at: string; tries: number}>);
  return <div className="pp-prov">
    <section className="hzcard" id="pexams">
      <h2>Provresultat</h2>
      {res.length ? <ul className="pp-res">{res.map(([id, e]) => { const l = byId(id);
        return <li key={id}><span><b>{l ? String(L(l.title)) : id}</b><em>{e.at} · {e.tries} {e.tries === 1 ? "försök" : "försök"}</em></span>
          <span className="pp-rv"><Bar1 p={e.last} tone={e.last < 50 ? "warn" : ""} /><b>{e.last} %</b><em>bäst {e.best} %</em></span></li>; })}</ul>
        : <p className="pp-empty">Inga prov gjorda än. Ett kapitelprov öppnas när kapitlets lektioner är klara.</p>}
    </section>
    <div className="pp-old"><ProvAdmin /></div>
  </div>;
}

/* ---------- the page ---------- */
function Portal() {
  const [t, setT] = useState<Tab>(tab), go = (x: Tab) => { tab = x; setT(x); };
  useLayoutEffect(() => { document.body.classList.add("hzpar"); return () => document.body.classList.remove("hzpar"); }, []);
  if (S.grade > 1) { SUBJ.forEach(s => { const y = yOf(s.id); if (y) examsOf(s.id, y).forEach(register); }); const o = ownExam(); if (o) register(o); }
  const kids = kidList() as Kid[], little = S.grade === 1, cur = little ? "over" : t;
  const tabs: [Tab, string, string][] = little ? [["over", "Översikt", "home"]] : [["over", "Översikt", "home"], ["lessons", "Lektioner", "book"], ["prov", "Prov", "trophy"]];
  return <div className="hzpp" id="pportal">
    <header className="hzbar pp-bar0">
      <span className="hzbrand"><Logo /><b>Horisont</b></span>
      <span className="hzpill pp-tag">Föräldraportal</span>
      <nav className="hznav" aria-label="Föräldraportal">{tabs.map(([k, n, i]) =>
        <button key={k} id={"pptab-" + k} aria-current={cur === k ? "page" : undefined} onClick={() => go(k)}><Ic n={i} s={18} /><span>{n}</span></button>)}</nav>
      <div className="hzright">
        {kids.length > 1 && <div className="pp-kids" id="pkids" role="group" aria-label="Välj barn">{kids.map(k =>
          <button key={k.id} data-k={k.id} aria-pressed={k.id === S.id} onClick={() => { setPicked(true); useKid(k.id); parents(); }}>{k.name} <em>(Åk {k.grade})</em></button>)}</div>}
        <button className="hzbtn ghost sm" id="back" onClick={map}><Ic n="back" s={15} />Till appen</button>
      </div>
    </header>

    <div className="pp-who">
      <div><h1>{kids.length > 1 ? S.name : `${S.name || "…"}s framsteg`}</h1>
        <p className="pp-mut">Årskurs {S.grade}{!little && yearNow() !== S.grade ? ` · visar matte för årskurs ${yearNow()}` : ""} · alla siffror kommer från appen</p></div>
      <button className="hzlink" id="pp-oldview" onClick={() => { try { localStorage.setItem("horisont-off", "1"); } catch { /* private mode */ } parents(); }}>Gamla vyn</button>
    </div>

    {little ? <div className="pp-old"><LittleReport mins={week(0).map(r => Math.round(r.sec / 60))} recs={week(0)} days={[...Array(7)].map((_, j) => daysAgo(6 - j))} /></div>
      : cur === "over" ? <Over go={go} /> : cur === "lessons" ? <Lessons /> : <Prov />}
  </div>;
}

export const showPortal = () => showReact(<Portal />);
