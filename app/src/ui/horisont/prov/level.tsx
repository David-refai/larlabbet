/* Nivåtest (Horisont mockup "Låt oss hitta din startnivå"), David's adaptive placement idea (2026-10-14):
   1. the pupil rates themself A-F: A/B start at their own year, C one year back, D/E/F two years back;
   2-4. three parts of four questions. A right answer moves the next question up, a wrong one down
      (a whole year at a time in the first part, a third of a year after that). No right/wrong is shown;
   5. the study plan. The year a question came from is never shown: a pupil in year 7 who needs year-6
      content gets it as "grundsteg" inside their own plan. The real level is kept in S.level.math for the parents.
   Maths only for now, since maths has questions for years 4-9. */
import {useEffect, useState} from "react";
import {S, L, LESSONS, courseOf, years, revFill, save, checkBadges, addXP, track, leave, setScreen, map, lesson, today} from "../../../legacy/core.js";
import {showReact} from "../../mount";
import {Board, AnswerBox, FocusBar, Ix} from "./parts";
import {judge, titleOf, type Answer, type Gen} from "./data";
import "./prov.css";

type Q = {id: string; y: number; lv: number; g: Gen; ok?: boolean; skip?: boolean};
type Run = {step: number; self: string; p: number; qs: Q[]; a?: Answer; quit: boolean; plan?: Plan};
type Plan = {est: number; warm: string[]; start: string | null; good: string[]};
const PER = 4, PARTS = 3, NQ = PER * PARTS;
const RATE: [string, string, string][] = [
  ["A", "Jag kan nästan allt", "Matte känns lätt"],
  ["B", "Jag kan det mesta", "Ibland något svårt"],
  ["C", "Ganska bra", "Vissa delar är svåra"],
  ["D", "Jag behöver hjälp ibland", "En del är svårt"],
  ["E", "Matte känns svårt", "Jag kommer ofta inte vidare"],
  ["F", "Jag vill börja från grunden", "Vi tar det lugnt"],
];
let R: Run | null = null;

const ysOk = () => (years() as number[]).filter(y => y >= 4 && y <= (S.grade || 7) && courseOf(y).some((l: {gen?: unknown}) => l.gen));
const gensOf = (y: number) => courseOf(y).filter((l: {gen?: unknown}) => l.gen).map((l: {id: string}) => l.id) as string[];
const clampP = (p: number) => { const ys = ysOk(); return Math.max(ys[0], Math.min(ys[ys.length - 1] + 2 / 3, p)); };
const at = (p: number) => { const ys = ysOk(); let y = Math.floor(p); if (!ys.includes(y)) y = ys.filter(x => x <= y).pop() || ys[0]; return {y, lv: Math.max(0, Math.min(2, Math.round((p - y) * 3)))}; };

/* the next question: spread over the year's lessons, never the same lesson twice if it can be helped */
function nextQ(r: Run): Q {
  const {y, lv} = at(r.p), ids = gensOf(y), used = new Set(r.qs.map(q => q.id)), k = r.qs.length;
  const order = ids.map((_, i) => ids[(Math.round(k * ids.length / NQ * 2.3) + i * 5) % ids.length]);
  const id = order.find(i => !used.has(i)) || ids[k % ids.length];
  const l = LESSONS.find((x: {id: string}) => x.id === id);
  return {id, y, lv, g: l.gen(lv)};
}
export function openLevelTest() {
  if (!S.name || !S.grade) { map(); return; }
  R = {step: 1, self: "", p: 0, qs: [], quit: false};
  setScreen(showLevel); leave(); showLevel();
}
function showLevel() { if (R) showReact(<Level />); else map(); }

function answer(r: Run, skip: boolean) {
  const q = r.qs[r.qs.length - 1], j = skip ? null : judge(q.g, r.a);
  q.ok = !!(j && j.ok); q.skip = skip || !j;
  track(q.id, q.lv, q.ok, false, "place"); if (q.ok) addXP(5);
  const big = r.qs.length <= PER ? 1 : 1 / 3;
  r.p = clampP(r.p + (q.ok ? big : -big)); r.a = undefined;
  if (r.qs.length >= NQ) { finish(r); return; }
  if (r.qs.length % PER === 0) r.step++;
  r.qs.push(nextQ(r));
}
/* the study plan: what to repeat first (never called an earlier year), where to start in their own year, what they showed they can */
function finish(r: Run) {
  const G = S.grade, hist: number[] = [];
  /* the level: where the staircase sat over the last eight questions */
  let p = clampP(r.p);
  for (let i = r.qs.length - 1; i >= PER; i--) { const q = r.qs[i]; hist.push(q.y + q.lv / 3 + (q.ok ? 1 / 6 : -1 / 6)); }
  p = hist.length ? hist.reduce((a, b) => a + b, 0) / hist.length : p;
  const est = Math.round(p * 10) / 10, own = gensOf(G), proven = new Set(r.qs.filter(q => q.ok && q.y === G).map(q => q.id));
  const wrongLow = r.qs.filter(q => !q.ok && q.y < G).sort((a, b) => a.y - b.y).map(q => q.id);
  const warm: string[] = [];
  if (est < G - .3) {
    wrongLow.forEach(id => { if (!warm.includes(id)) warm.push(id); });
    const wy = Math.max(ysOk()[0], Math.min(G - 1, Math.ceil(est)));
    gensOf(wy).forEach(id => { if (warm.length < 5 && !warm.includes(id) && !r.qs.some(q => q.id === id && q.ok)) warm.push(id); });
  }
  warm.splice(5);
  /* lessons in their own year answered right count as known, like the old placement test */
  const ids = (courseOf(G) as {id: string}[]).map(l => l.id);
  ids.forEach(id => { if (proven.has(id)) { const p2 = Object.assign({stars: 0}, S.lessons[id]); p2.known = true; p2.level = 2; S.lessons[id] = p2; } });
  revFill();
  const start = own.find(id => !proven.has(id) && !(S.lessons[id] || {}).stars) || ids.find(id => !proven.has(id)) || null;
  const good = [...new Set(r.qs.filter(q => q.ok).sort((a, b) => b.y - a.y || b.lv - a.lv).map(q => q.id))].slice(0, 4);
  S.level = Object.assign({}, S.level, {math: {est, self: r.self, at: today(), warm, start, n: r.qs.length, right: r.qs.filter(q => q.ok).length,
    hist: r.qs.map(q => [q.id, q.y, q.lv, q.ok ? 1 : 0])}});
  S.places = Object.assign({}, S.places, {[G]: {at: today(), start, by: "nivatest"}});
  save(); checkBadges();
  r.plan = {est, warm, start, good}; r.step = 5;
}

function Level() {
  const [, upd] = useState(0), re = () => upd(x => x + 1), r = R!;
  useEffect(() => { window.scrollTo(0, 0); }, [r.step]);
  const qn = r.qs.length, q = r.qs[qn - 1], inPart = qn ? (qn - 1) % PER + 1 : 0;
  const minsLeft = r.step === 1 ? 6 : r.step === 5 ? 0 : Math.max(1, Math.ceil((NQ - qn + 1) * .45));
  const steps = <ol className="pxsteps" aria-label="Steg">{[1, 2, 3, 4, 5].map(k =>
    <li key={k} className={k < r.step ? "done" : k === r.step ? "now" : ""} aria-current={k === r.step ? "step" : undefined}>
      <i>{k < r.step ? <Ix n="check" s={13} /> : k === r.step ? "" : k}</i>{k === r.step && <span>Steg {k} av 5</span>}</li>)}</ol>;
  const quit = <button className="pxghost" id="pxleave" onClick={() => { if (r.step < 5 && r.step > 1 && !r.quit) { r.quit = true; re(); return; } R = null; map(); }}>
    <Ix n="x" s={17} />{r.step === 5 ? "Stäng" : r.quit ? "Tryck igen" : "Avsluta"}</button>;
  const checks: [string, string][] = [["Identifierar dina styrkor", "Hitta dina starka områden"], ["Föreslår korta repetitionsmoment", "Fyll i eventuella luckor snabbt"], ["Anpassar svårighetsgraden automatiskt", "Rätt utmaning för dig"]];
  const side = <aside className="pxcard pxplan">
    <h2>Din personliga studieplan</h2>
    <span className="pxcomp"><Ix n="compass" s={64} /></span>
    <ul>{checks.map(([b, s], i) => <li key={i} className={r.step - 2 > i ? "ok" : ""}><span className="pxdot"><Ix n="check" s={14} /></span><span><b>{b}</b><em>{s}</em></span></li>)}</ul>
    <div className="pxeta"><Ix n="clock" s={22} /><span><b>{r.step === 5 ? "Klart!" : `Beräknad tid kvar: ~${minsLeft} min`}</b><i className="hzprog"><u style={{width: (r.step === 5 ? 100 : 100 * (r.step === 1 ? 0 : qn - 1) / NQ) + "%"}} /></i></span></div>
  </aside>;

  let body;
  if (r.step === 1) body = <>
    <h1>Låt oss hitta din startnivå</h1>
    <p className="pxsub">Inga betyg och ingen tidspress – vi anpassar din studieplan efter svaren.</p>
    <div className="pxinner">
      <h2 className="pxask">Hur säker känner du dig i matte just nu?</h2>
      <div className="pxrate" role="radiogroup" aria-label="Hur säker är du">{RATE.map(([k, a, b]) =>
        <button key={k} role="radio" aria-checked={r.self === k} className={"pxrt" + (r.self === k ? " on" : "")} data-r={k} onClick={() => { r.self = k; re(); }}>
          <span className="pxl">{k}</span><span><b>{a}</b><em>{b}</em></span></button>)}</div>
    </div>
    <div className="pxfoot"><span className="pxsub">Det finns inget fel svar här.</span>
      <button className="pxbtn" id="pxnext" disabled={!r.self} onClick={() => {
        const back = {A: 0, B: 0, C: 1, D: 2, E: 2, F: 2}[r.self] || 0, up = {A: 2, B: 1, C: 1, D: 1, E: 0, F: 0}[r.self] || 0;
        r.p = clampP(S.grade - back + up / 3); r.step = 2; r.qs = [nextQ(r)]; re(); }}>Nästa steg<Ix n="right" s={16} /></button></div>
  </>;
  else if (r.step < 5) body = <>
    <div className="pxqh"><b>Del {r.step - 1} av {PARTS} · fråga {inPart} av {PER}</b><span className="pxsub">Svara så gott du kan. Hoppa över om du inte vet.</span></div>
    <Board q={q.g.q} label={`Fråga ${qn}`} />
    <AnswerBox key={qn} g={q.g} a={r.a} set={a => { r.a = a; re(); }} onEnter={() => { if (judge(q.g, r.a)) { answer(r, false); re(); } }} />
    <div className="pxfoot"><button className="pxghost" id="pxskip" onClick={() => { answer(r, true); re(); }}>Jag är osäker – hoppa över</button>
      <button className="pxbtn" id="pxnext" disabled={!judge(q.g, r.a)} onClick={() => { answer(r, false); re(); }}>{inPart === PER ? (qn >= NQ ? "Se min plan" : "Nästa steg") : "Nästa fråga"}<Ix n="right" s={16} /></button></div>
  </>;
  else { const P = r.plan!, first = P.warm[0] || P.start;
    body = <>
      <h1>Din studieplan är klar</h1>
      <p className="pxsub">Bra kämpat, {S.name}! Planen anpassas hela tiden efter hur det går.</p>
      <div className="pxplanout">
        {P.good.length > 0 && <div><h3><Ix n="target" s={17} />Det här kan du redan</h3><ul className="pxlist ok">{P.good.map(id => <li key={id}><Ix n="check" s={14} />{titleOf(id)}</li>)}</ul></div>}
        {P.warm.length > 0 && <div><h3><Ix n="repeat" s={17} />Först några grundsteg</h3><p className="pxsub">Korta repetitioner som gör resten lättare.</p>
          <ul className="pxlist">{P.warm.map((id, i) => <li key={id}><button className="pxlink" onClick={() => { R = null; lesson(id); }}>{i + 1}. {titleOf(id)}</button></li>)}</ul></div>}
        {P.start && <div><h3><Ix n="play" s={15} />{P.warm.length ? "Sedan fortsätter du med" : "Du börjar med"}</h3><ul className="pxlist"><li><button className="pxlink" onClick={() => { R = null; lesson(P.start!); }}>{titleOf(P.start)}</button></li></ul></div>}
      </div>
      <div className="pxfoot"><button className="pxghost" onClick={() => { R = null; map(); }}>Till startsidan</button>
        {first && <button className="pxbtn" id="pxgo" onClick={() => { R = null; lesson(first); }}>Börja nu<Ix n="play" s={15} /></button>}</div>
    </>; }

  return <div className="pxpage">
    <FocusBar title="Nivåtest · Matematik" tag={`Åk ${S.grade}`} mid={steps} right={quit} />
    <div className="pxmain">
      <section className={"pxcard pxqcard pxlevel s" + r.step}>{body}</section>
      {side}
    </div>
  </div>;
}
export const levelOf = () => (S.level || {}).math as {est: number; warm: string[]; start: string | null; at: string} | undefined;
export const levelTitle = (id: string) => String(L((LESSONS.find((l: {id: string}) => l.id === id) || {title: id}).title));
