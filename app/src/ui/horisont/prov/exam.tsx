/* The exam screen for grades 7-9 (Horisont mockup "Kapitelprov"): one question at a time on the whiteboard,
   a question map to jump between questions, a flag to mark a question for review, a timer, and "Lämna in prov".
   No hints and no right/wrong until it is handed in. Then the score, and every question can be opened again
   with the pupil's answer, the right answer and the worked solution. Results go to S.exams like core.js exam(),
   plus `per` (right/asked per lesson) for the skill analysis. */
import {useEffect, useState} from "react";
import {S, LESSONS, examItems, track, addXP, save, checkBadges, leave, setScreen, map, lesson, toast, today} from "../../../legacy/core.js";
import {register, type Exam} from "../../../content/courses";
import {showReact} from "../../mount";
import {Board, AnswerBox, FocusBar, Ix} from "./parts";
import {judge, rightText, titleOf, minutesFor, type Answer, type Gen} from "./data";
import "./prov.css";

type Item = {id: string; lv: number; g: Gen};
type Res = {ok: boolean; shown: string};
type Run = {e: Exam; items: Item[]; ans: (Answer | undefined)[]; flag: boolean[]; at: number; phase: "intro" | "run" | "done";
  timed: boolean; endAt: number; res: Res[]; pct: number; stars: number; sure: boolean; quit: boolean; late: boolean};
let R: Run | null = null;
let back: () => void = () => map();

const kindName = (e: Exam) => e.kind === "subject" ? "Ämnesprov" : e.kind === "own" ? "Prov" : "Kapitelprov";
const mmss = (s: number) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

export function openExam(e: Exam, onBack?: () => void) {
  if (!S.name || !S.grade) { map(); return; }
  register(e);
  const X = LESSONS.find((l: {id: string}) => l.id === e.id), items: Item[] = X ? examItems(X) : [];
  if (!items.length) { toast("Provet har inga frågor ännu."); return; }
  back = onBack || (() => map());
  R = {e, items, ans: items.map(() => undefined), flag: items.map(() => false), at: 0, phase: "intro", timed: true,
    endAt: 0, res: [], pct: 0, stars: 0, sure: false, quit: false, late: false};
  setScreen(showExam); leave(); showExam();
}
function showExam() { if (R) showReact(<ExamScreen key={R.e.id + R.items.length} />); else map(); }

function hand(late: boolean) {
  const r = R!; if (r.phase !== "run") return;
  r.res = r.items.map((it, i) => judge(it.g, r.ans[i]) || {ok: false, shown: "–"});
  const right = r.res.filter(x => x.ok).length, n = r.items.length, pct = Math.round(100 * right / n), stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 50 ? 1 : 0;
  const per: Record<string, [number, number]> = {};
  r.items.forEach((it, i) => { const p = per[it.id] = per[it.id] || [0, 0]; p[1]++; if (r.res[i].ok) p[0]++; track(it.id, it.lv, r.res[i].ok, false, "exam"); });
  S.exams = S.exams || {}; const old = S.exams[r.e.id] || {};
  S.exams[r.e.id] = {best: Math.max(old.best || 0, pct), last: pct, at: today(), tries: (old.tries || 0) + 1, right, n, per,
    sec: r.timed ? Math.round(minutesFor(n) * 60 - (r.endAt - Date.now()) / 1000) : undefined};
  const p = Object.assign({stars: 0}, S.lessons[r.e.id], {seen: true}); p.stars = Math.max(p.stars || 0, stars); S.lessons[r.e.id] = p;
  addXP(right * 5); save(); checkBadges();
  Object.assign(r, {phase: "done", pct, stars, late, at: r.res.findIndex(x => !x.ok) < 0 ? 0 : r.res.findIndex(x => !x.ok)});
}

function ExamScreen() {
  const [, upd] = useState(0), re = () => upd(x => x + 1), r = R!;
  const n = r.items.length, it = r.items[r.at], answered = r.ans.map((a, i) => !!judge(r.items[i].g, a)), nAns = answered.filter(Boolean).length;
  const left = r.timed ? (r.endAt - Date.now()) / 1000 : 0;
  /* the clock: hands the test in when time is up */
  useEffect(() => {
    if (r.phase !== "run" || !r.timed) return;
    const t = setInterval(() => { if (R !== r) return; if (r.endAt - Date.now() <= 0 && r.phase === "run") { hand(true); toast("Tiden är slut. Provet är inlämnat."); } re(); }, 1000);
    return () => clearInterval(t);
  }, [r.phase]);
  const goTo = (i: number) => { r.at = Math.max(0, Math.min(n - 1, i)); r.sure = r.quit = false; re(); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { const tg = e.target as HTMLElement; if (tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA") || e.altKey || e.ctrlKey || e.metaKey) return;
      if (r.phase === "intro") return;
      if (e.key === "ArrowRight") { e.preventDefault(); goTo(r.at + 1); } else if (e.key === "ArrowLeft") { e.preventDefault(); goTo(r.at - 1); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [r.phase]);
  useEffect(() => { window.scrollTo(0, 0); }, [r.phase]);
  const title = `${kindName(r.e)}: ${r.e.title}`, tag = `Åk ${r.e.year || S.grade}`, mins = minutesFor(n);
  const leaveBtn = <button className="pxghost" id="pxleave" onClick={() => { if (r.phase === "run" && !r.quit) { r.quit = true; re(); toast("Tryck igen för att avsluta. Svaren sparas inte."); return; } R = null; back(); }}>
    <Ix n="x" s={17} />{r.phase === "done" ? "Stäng" : "Avsluta"}</button>;

  /* ---------- before it starts ---------- */
  if (r.phase === "intro") return <div className="pxpage">
    <FocusBar title={title} tag={tag} right={leaveBtn} />
    <section className="pxcard pxintro">
      <span className="pxbig"><Ix n="doc" s={40} /></span>
      <h1>{title}</h1>
      <ul className="pxfacts"><li><b>{n}</b> frågor</li><li><b>{r.timed ? mins + " min" : "Ingen"}</b> tidsgräns</li><li><b>{new Set(r.items.map(i => i.id)).size}</b> lektioner</li></ul>
      <ul className="pxrules">
        <li><Ix n="check" s={16} />Inga ledtrådar och inget rätt eller fel förrän du lämnar in.</li>
        <li><Ix n="check" s={16} />Hoppa fritt mellan frågorna med frågekartan och ändra dina svar.</li>
        <li><Ix n="flag" s={16} />Markera en fråga du vill titta på igen innan du lämnar in.</li>
      </ul>
      <label className="pxswitch"><input type="checkbox" id="pxtimed" checked={r.timed} onChange={e => { r.timed = e.target.checked; re(); }} /><span />Med tidsgräns, som på ett riktigt prov</label>
      <button className="pxbtn" id="pxstart" onClick={() => { r.phase = "run"; r.endAt = Date.now() + mins * 60000; re(); }}>Starta prov<Ix n="right" s={17} /></button>
    </section>
  </div>;

  /* ---------- the question map (also used on the results) ---------- */
  const done = r.phase === "done";
  const Map = <aside className="pxcard pxmap" aria-label="Frågekarta">
    <h2>Frågekarta</h2>
    <div className="pxgrid">{r.items.map((_, i) => {
      const st = done ? (r.res[i].ok ? "ok" : "no") : r.flag[i] ? "flag" : answered[i] ? "ok" : "";
      return <button key={i} className={"pxq " + st + (i === r.at ? " now" : "")} data-q={i + 1} aria-current={i === r.at ? "step" : undefined}
        aria-label={`Fråga ${i + 1}${done ? (r.res[i].ok ? ", rätt" : ", fel") : r.flag[i] ? ", markerad" : answered[i] ? ", besvarad" : ""}`} onClick={() => goTo(i)}>
        {i + 1}{st === "ok" ? <Ix n="check" s={11} /> : st === "flag" ? <Ix n="flag" s={11} /> : st === "no" ? <Ix n="x" s={11} /> : null}</button>; })}</div>
    {done ? <div className="pxlegend"><span className="ok">Rätt</span><span className="no">Fel</span></div>
      : <div className="pxlegend"><span className="ok">Besvarad</span><span className="flag">Markerad</span><span>Ej besvarad</span></div>}
    {!done && <div className="pxmprog"><i className="hzprog"><u style={{width: 100 * nAns / n + "%"}} /></i><span>{nAns} av {n} besvarade</span></div>}
  </aside>;

  /* ---------- the results ---------- */
  if (done) {
    const g = it.g, rs = r.res[r.at], right = r.res.filter(x => x.ok).length;
    const weak = [...new Set(r.items.filter((_, i) => !r.res[i].ok).map(x => x.id))];
    const verdict = r.pct >= 90 ? "Mycket bra!" : r.pct >= 70 ? "Bra jobbat!" : r.pct >= 50 ? "Godkänt – öva lite till" : "Det här behöver du öva mer på";
    return <div className="pxpage">
      <FocusBar title={title} tag={tag} right={leaveBtn} />
      <div className="pxres">
        <section className="pxcard pxsum">
          <div className="pxring" style={{["--p" as string]: r.pct}}><b>{r.pct} %</b><span>{right} av {n}</span></div>
          <div className="pxsumt">
            <h1>{verdict}</h1>
            <p className="pxsub">{r.late ? "Tiden tog slut, så provet lämnades in. " : ""}Bästa resultat: {S.exams[r.e.id].best} % · försök {S.exams[r.e.id].tries}</p>
            <span className="pxstars" aria-label={`${r.stars} av 3 stjärnor`}>{[0, 1, 2].map(j => <span key={j} className={j < r.stars ? "" : "off"}>★</span>)}</span>
            {weak.length > 0 && <div className="pxweak"><b>Läs igen:</b>{weak.slice(0, 4).map(id => <button key={id} className="pxchip" onClick={() => { R = null; lesson(id); }}><Ix n="book" s={14} />{titleOf(id)}</button>)}</div>}
            <div className="pxrow"><button className="pxbtn" id="pxagain" onClick={() => openExam(r.e, back)}><Ix n="repeat" s={16} />Gör om provet</button>
              <button className="pxghost" id="pxback" onClick={() => { R = null; back(); }}>Tillbaka</button></div>
          </div>
        </section>
        <div className="pxmain">
          <section className="pxcard pxqcard">
            <div className="pxqh"><b>Fråga {r.at + 1} av {n}</b><span className={"pxverd " + (rs.ok ? "ok" : "no")}><Ix n={rs.ok ? "check" : "x"} s={15} />{rs.ok ? "Rätt" : "Fel"}</span></div>
            <Board q={g.q} extra={g.sol} label={`Fråga ${r.at + 1} med lösning`} />
            <div className="pxreview"><span>Ditt svar: <b className={rs.ok ? "ok" : "no"}>{rs.shown}</b></span>{!rs.ok && <span>Rätt svar: <b className="ok">{rightText(g)}</b></span>}
              <span className="pxfrom">Från lektionen <button className="pxlink" onClick={() => { R = null; lesson(it.id); }}>{titleOf(it.id)}</button></span></div>
            <div className="pxfoot"><button className="pxghost" disabled={r.at === 0} onClick={() => goTo(r.at - 1)}><Ix n="left" s={16} />Föregående</button>
              <button className="pxbtn" disabled={r.at === n - 1} onClick={() => goTo(r.at + 1)}>Nästa fråga<Ix n="right" s={16} /></button></div>
          </section>
          {Map}
        </div>
      </div>
    </div>;
  }

  /* ---------- while it runs ---------- */
  const timer = r.timed ? <span className={"pxtimer" + (left < 60 ? " red" : left < 300 ? " warn" : "")} id="pxtimer" role="timer" aria-live="off"><Ix n="clock" s={20} /><b>{mmss(left)}</b> kvar</span> : null;
  const unans = n - nAns;
  const submit = <button className="pxghost pxsubmit" id="pxsubmit" onClick={() => { if (unans && !r.sure) { r.sure = true; re(); return; } hand(false); re(); }}><Ix n="doc" s={17} />Lämna in prov</button>;
  return <div className="pxpage">
    <FocusBar title={title} tag={tag} mid={timer} right={<>{submit}</>} />
    {r.sure && unans > 0 && <div className="pxconfirm" role="alert"><span>Du har {unans} obesvarade {unans === 1 ? "fråga" : "frågor"}. Vill du lämna in ändå?</span>
      <button className="pxbtn sm" id="pxsure" onClick={() => { hand(false); re(); }}>Lämna in</button><button className="pxghost sm" onClick={() => { r.sure = false; re(); }}>Fortsätt provet</button></div>}
    <div className="pxmain">
      <section className="pxcard pxqcard">
        <div className="pxqh"><b>Fråga {r.at + 1} av {n}</b>
          <button className={"pxghost sm pxflag" + (r.flag[r.at] ? " on" : "")} id="pxflag" aria-pressed={r.flag[r.at]} onClick={() => { r.flag[r.at] = !r.flag[r.at]; re(); }}><Ix n="flag" s={15} />{r.flag[r.at] ? "Markerad" : "Markera för granskning"}</button></div>
        <Board q={it.g.q} label={`Fråga ${r.at + 1}`} />
        <AnswerBox key={r.at} g={it.g} a={r.ans[r.at]} set={a => { r.ans[r.at] = a; r.sure = false; re(); }} onEnter={() => goTo(r.at + 1)} />
        <div className="pxfoot"><button className="pxghost" id="pxprev" disabled={r.at === 0} onClick={() => goTo(r.at - 1)}><Ix n="left" s={16} />Föregående</button>
          {r.at < n - 1 ? <button className="pxbtn" id="pxnext" onClick={() => goTo(r.at + 1)}>Nästa fråga<Ix n="right" s={16} /></button>
            : <button className="pxbtn" id="pxend" onClick={() => { if (unans && !r.sure) { r.sure = true; re(); return; } hand(false); re(); }}>Lämna in<Ix n="doc" s={16} /></button>}</div>
      </section>
      {Map}
    </div>
  </div>;
}
